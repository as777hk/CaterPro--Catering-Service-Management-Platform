import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getDB } from "../config/db.js";

const router = express.Router();

// POST /api/ai/chat - Grounded CaterPro Assistant
router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: "Please provide a message." });
    }

    const db = getDB();
    // Fetch live packages from MongoDB so the AI NEVER invents prices or availability
    const livePackages = await db
      .collection("packages")
      .aggregate([
        { $match: { isDeleted: { $ne: true }, isVisible: { $ne: false }, isAvailable: { $ne: false } } },
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            id: { $toString: "$_id" },
            name: 1,
            category: "$category.name",
            pricePerPerson: 1,
            minGuests: 1,
            description: 1,
            menuItems: {
              $map: {
                input: { $ifNull: ["$menuItems", []] },
                as: "m",
                in: { name: "$$m.name", foodCategory: "$$m.foodCategory" },
              },
            },
          },
        },
      ])
      .toArray();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Graceful deterministic fallback if API key is not configured yet
      const fallback = buildLocalRecommendation(message, livePackages);
      return res.json({ success: true, reply: fallback, groundedPackagesCount: livePackages.length });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    });

    const systemPrompt = `You are "CaterPro Assistant", the helpful AI catering advisor for the CaterPro Catering Service Management Platform.

STRICT RULES:
1. ONLY recommend packages from the LIVE PLATFORM PACKAGES JSON provided below. NEVER invent package names, prices, or menu items.
2. Always calculate exact estimated costs clearly: pricePerPerson * guestCount (in BDT).
3. Respect each package's minGuests requirement. If a user's guest count is below minGuests, mention that clearly.
4. Explain CaterPro's Pay-After-Service-Completion model accurately when asked:
   - Browse packages -> Submit booking request (no upfront payment) -> Catering Manager accepts -> Manager delivers event & marks Completed -> Customer pays full amount online via Stripe -> Customer can leave a review.
   - No advance payments, quotations, or price negotiations.
5. Keep answers warm, concise, structured with bullet points, and mention the package link path (/packages/<id>) when recommending a package.

LIVE PLATFORM PACKAGES (JSON):
${JSON.stringify(livePackages, null, 2)}`;

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h) => `${h.role === "user" ? "Customer" : "CaterPro Assistant"}: ${h.content}`)
          .join("\n")
      : "";

    const prompt = `${systemPrompt}

Conversation so far:
${recentHistory}

Customer: ${String(message).trim()}
CaterPro Assistant:`;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    res.json({
      success: true,
      reply,
      groundedPackagesCount: livePackages.length,
    });
  } catch (err) {
    console.error("AI Assistant Error:", err.message);
    res.status(500).json({
      success: false,
      message: "CaterPro Assistant is momentarily busy. Please try again in a few seconds.",
    });
  }
});

function buildLocalRecommendation(message, packages) {
  const lower = String(message).toLowerCase();
  const numMatches = lower.match(/\d+/g)?.map(Number) || [];
  const budget = numMatches.find((n) => n >= 5000);
  const guests = numMatches.find((n) => n >= 10 && n < 5000);

  if (packages.length === 0) {
    return "Currently there are no active catering packages published on CaterPro. Please check back soon!";
  }

  let matches = packages;
  if (guests && budget) {
    const maxPerPerson = budget / guests;
    matches = packages.filter((p) => p.pricePerPerson <= maxPerPerson && guests >= p.minGuests);
  }
  if (matches.length === 0) matches = packages.slice(0, 3);

  const lines = matches.slice(0, 3).map((p) => {
    const est = guests ? ` (Est. ${(p.pricePerPerson * guests).toLocaleString()} BDT for ${guests} guests)` : "";
    return `• **${p.name}** (${p.category || "Catering"}) — ${p.pricePerPerson} BDT/person, Min ${p.minGuests} guests${est} [/packages/${p.id}]`;
  });

  return `Here are the best matching CaterPro packages based on our live catalog:

${lines.join("\n")}

Reminder: CaterPro follows a **Pay-After-Service-Completion** model—you pay only after your event is completed!`;
}

export default router;
