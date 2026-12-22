import { Router } from "express";
import { appDb } from "../config/database.js";
import { env } from "../config/env.js";

export const aiRouter = Router();

type EventIntent = {
  eventType?: string;
  guestCount?: number;
  maxTotalBudget?: number;
  preferredFoods?: string[];
  dietaryNeeds?: string[];
};

function parseNumber(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const value = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(value) && value > 0) return value;
    }
  }
  return undefined;
}

async function extractIntent(message: string): Promise<EventIntent> {
  const fallback: EventIntent = {
    guestCount: parseNumber(message, [
      /(\d[\d,]*)\s*(?:guests?|people|persons?|pax)\b/i,
      /(?:for|around|about)\s+(\d[\d,]*)\s*(?:people|guests?|persons?)?/i,
    ]),
    maxTotalBudget: parseNumber(message, [
      /(?:total\s+)?budget\s*(?:of|is|:)?\s*(?:bdt|tk|৳)?\s*(\d[\d,]*)/i,
      /(?:under|within|below)\s*(?:bdt|tk|৳)?\s*(\d[\d,]*)/i,
      /(?:bdt|tk|৳)\s*(\d[\d,]*)/i,
    ]),
    preferredFoods: [],
    dietaryNeeds: [],
  };

  if (!env.GEMINI_API_KEY) return fallback;

  try {
    const prompt = [
      "Extract catering event preferences from the customer message.",
      "Return only JSON with this schema: {eventType:string|null, guestCount:number|null, maxTotalBudget:number|null, preferredFoods:string[], dietaryNeeds:string[]}.",
      "Do not recommend packages. Do not output package names, prices, businesses, or availability.",
      "Budget is the maximum total BDT budget for the whole event, not per-person.",
      "Use null when a value is not explicitly stated. Never guess a guest count or budget.",
      "CUSTOMER MESSAGE:",
      message,
    ].join("\n");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 250, responseMimeType: "application/json" },
        }),
      },
    );
    if (!response.ok) return fallback;
    const data: any = await response.json();
    const raw = data.candidates?.[0]?.content?.parts?.map((part: any) => part.text || "").join("").trim();
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    const guests = Number(parsed.guestCount);
    const budget = Number(parsed.maxTotalBudget);
    return {
      eventType: typeof parsed.eventType === "string" ? parsed.eventType.slice(0, 80) : undefined,
      guestCount: Number.isInteger(guests) && guests > 0 && guests <= 100000 ? guests : fallback.guestCount,
      maxTotalBudget: Number.isFinite(budget) && budget > 0 ? budget : fallback.maxTotalBudget,
      preferredFoods: Array.isArray(parsed.preferredFoods) ? parsed.preferredFoods.filter((x: any) => typeof x === "string").slice(0, 8) : [],
      dietaryNeeds: Array.isArray(parsed.dietaryNeeds) ? parsed.dietaryNeeds.filter((x: any) => typeof x === "string").slice(0, 8) : [],
    };
  } catch {
    return fallback;
  }
}

aiRouter.post("/chat", async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (message.length < 3 || message.length > 1500) {
    return res.status(400).json({ message: "Please enter an event description between 3 and 1,500 characters." });
  }

  const intent = await extractIntent(message);
  const published = await appDb.collection("packages").find({
    status: "published",
    isAvailable: true,
    isDeleted: { $ne: true },
    isVisible: { $ne: false },
  }).sort({ createdAt: -1 }).limit(100).toArray();

  const managerIds = [...new Set(published.map((item) => String(item.managerId)).filter(Boolean))];
  const managers = await appDb.collection("user").find({
    $or: [{ id: { $in: managerIds } }, { _id: { $in: managerIds } }],
    role: "manager",
    isActive: { $ne: false },
  }).toArray();
  const activeManagerIds = new Set(managers.map((user) => String(user.id || user._id)));

  let candidates = published.filter((item) => activeManagerIds.has(String(item.managerId)));
  if (intent.guestCount) {
    candidates = candidates.filter((item) => Number(item.minGuests || 0) <= intent.guestCount!);
  }
  if (intent.maxTotalBudget && intent.guestCount) {
    candidates = candidates.filter((item) => Number(item.pricePerPerson || 0) * intent.guestCount! <= intent.maxTotalBudget!);
  }
  if (intent.preferredFoods?.length) {
    const foodTerms = intent.preferredFoods.map((x) => x.toLowerCase());
    candidates = candidates.filter((item) => {
      const haystack = [item.name, item.description, ...(item.menuItems || []).map((menu: any) => menu.name)].join(" ").toLowerCase();
      return foodTerms.some((term) => haystack.includes(term));
    });
  }

  candidates.sort((a, b) => {
    if (intent.guestCount) {
      const totalA = Number(a.pricePerPerson) * intent.guestCount!;
      const totalB = Number(b.pricePerPerson) * intent.guestCount!;
      return totalA - totalB;
    }
    return Number(a.pricePerPerson) - Number(b.pricePerPerson);
  });

  const matches = candidates.slice(0, 5).map((item) => {
    const manager = managers.find((user) => String(user.id || user._id) === String(item.managerId));
    return {
      packageId: item._id,
      name: item.name,
      description: item.description,
      categoryId: item.categoryId,
      categoryName: item.categoryName || "Catering",
      pricePerPerson: Number(item.pricePerPerson),
      minGuests: Number(item.minGuests),
      totalAtRequestedGuests: intent.guestCount ? Number(item.pricePerPerson) * intent.guestCount : null,
      image: item.image,
      menuItems: (item.menuItems || []).map((menu: any) => ({
        name: menu.name,
        foodCategory: menu.foodCategory,
        shortDescription: menu.shortDescription || menu.description || "",
        image: menu.image || "",
      })),
      managerName: manager?.businessProfile?.businessName || manager?.businessName || manager?.name || "Catering partner",
    };
  });

  let answer = "";
  if (!matches.length) {
    answer = published.length
      ? "I couldn’t find a published package that matches those requirements. You can adjust your guest count, budget, or food preferences and I’ll check the live catalogue again."
      : "There are no published catering packages available right now. Please check back after a catering partner publishes a package.";
  } else {
    const intro = intent.guestCount
      ? `I found ${matches.length} live package option(s) that accept ${intent.guestCount} guests.`
      : `I found ${matches.length} live package option(s) in the CaterPro catalogue.`;
    const lines = matches.map((item, index) => {
      const total = item.totalAtRequestedGuests !== null
        ? `; estimated total for ${intent.guestCount} guests: BDT ${item.totalAtRequestedGuests.toLocaleString("en-BD")}`
        : "";
      return `${index + 1}. ${item.name} — BDT ${item.pricePerPerson.toLocaleString("en-BD")} per person; minimum ${item.minGuests} guests${total}.`;
    });
    answer = [intro, ...lines, "These prices and menus are taken from active CaterPro packages. Open a package to review its complete menu and submit an event request."].join("\n");
  }

  return res.json({
    answer,
    source: "live-mongodb-catalogue",
    intent,
    packages: matches,
  });
});
