import "dotenv/config";
import { randomUUID } from "node:crypto";
import { auth } from "../src/lib/auth.js";
import { appDb, db, ensureIndexes } from "../src/config/database.js";

const image = (photoId: string, width: number) => `https://images.unsplash.com/${photoId}?w=${width}&q=80`;
const demoEnabled = process.env.ENABLE_DEMO_SEED === "true" && process.env.NODE_ENV !== "production";
const demoPassword = process.env.DEMO_SEED_PASSWORD || (demoEnabled ? "Password@1234" : "");

type CategorySeed = { name: string; slug: string; description: string; image: string };
const categories: CategorySeed[] = [
  { name: "Wedding Catering", slug: "wedding-catering", description: "Curated menus for wedding ceremonies, receptions and holud celebrations.", image: image("photo-1519225421980-715cb0215aed", 600) },
  { name: "Corporate Catering", slug: "corporate-catering", description: "Professional catering for meetings, launches and executive gatherings.", image: image("photo-1511795409834-ef04bbd61622", 600) },
  { name: "Birthday Party Catering", slug: "birthday-catering", description: "Joyful menus and treats for birthdays and milestone celebrations.", image: image("photo-1530103862676-de8c9debad1d", 600) },
  { name: "Outdoor Event Catering", slug: "outdoor-catering", description: "Live grill, garden buffet and open-air event menus.", image: image("photo-1529543544282-ea669407fca3", 600) },
  { name: "Family Gathering Catering", slug: "family-gathering", description: "Comforting Bangladeshi favourites for dawat and family occasions.", image: image("photo-1504674900247-0877df9cc836", 600) },
];

const menu = (name: string, foodCategory: "Main Course" | "Appetizer" | "Dessert" | "Beverage", photo: string, description: string) => ({
  _id: randomUUID(),
  name,
  foodCategory,
  image: photo,
  shortDescription: description,
  description,
});

async function ensureDemoUser(input: {
  email: string; name: string; image: string; role: "admin" | "manager" | "customer";
  businessName?: string; businessImage?: string;
}) {
  let user = await db.collection("user").findOne({ email: input.email });
  if (!user) {
    const signUpEmail = (auth.api as any).signUpEmail;
    if (typeof signUpEmail !== "function") throw new Error("Better Auth signUpEmail API is unavailable.");
    try {
      await signUpEmail({ body: { email: input.email, name: input.name, password: demoPassword, image: input.image } });
    } catch {
      // A concurrent or earlier seed may have created the same demo account.
    }
    user = await db.collection("user").findOne({ email: input.email });
  }
  if (!user) throw new Error(`Could not create demo user ${input.email}.`);
  const businessProfile = input.businessName ? {
    businessName: input.businessName,
    description: `${input.businessName} — professional catering for events and celebrations.`,
    contactNumber: "",
    address: "Dhaka, Bangladesh",
    businessImage: input.businessImage || "",
  } : undefined;
  await db.collection("user").updateOne(
    { _id: user._id },
    { $set: {
      role: input.role,
      isActive: true,
      image: input.image,
      ...(input.businessName ? { businessName: input.businessName, businessProfile } : {}),
      updatedAt: new Date(),
    } },
  );
  return String(user.id || user._id);
}

async function main() {
  await ensureIndexes();

  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const id = randomUUID();
    await appDb.collection("categories").updateOne(
      { slug: category.slug },
      {
        $set: { name: category.name, description: category.description, image: category.image, isActive: true, updatedAt: new Date() },
        $setOnInsert: { _id: id, slug: category.slug, iconOrImage: category.image, createdAt: new Date() },
      },
      { upsert: true },
    );
    const stored = await appDb.collection("categories").findOne({ slug: category.slug });
    if (stored) categoryIds.set(category.slug, String(stored._id));
  }

  let managerIds: { royal: string; saffron: string } | null = null;
  if (demoEnabled) {
    if (!demoPassword) throw new Error("Set DEMO_SEED_PASSWORD before enabling demo accounts.");
    const adminId = await ensureDemoUser({
      email: "admin@caterpro.com", name: "CaterPro Admin",
      image: image("photo-1560250097-0b93528c311a", 200), role: "admin",
    });
    const royalId = await ensureDemoUser({
      email: "manager1@caterpro.com", name: "Rafiqul Islam",
      image: image("photo-1583394293214-28ded15ee548", 200), role: "manager",
      businessName: "Royal Dawat Catering Co.",
      businessImage: image("photo-1555244162-803834f70033", 800),
    });
    const saffronId = await ensureDemoUser({
      email: "manager2@caterpro.com", name: "Nusrat Jahan",
      image: image("photo-1573496359142-b8d87734a5a2", 200), role: "manager",
      businessName: "Saffron & Sage Events",
      businessImage: image("photo-1414235077428-338989a2e8c0", 800),
    });
    await ensureDemoUser({
      email: "customer@caterpro.com", name: "Tanvir Ahmed",
      image: image("photo-1507003211169-0a1dd7228f2d", 200), role: "customer",
    });
    await ensureDemoUser({
      email: "farhana@example.com", name: "Farhana Rahman",
      image: image("photo-1494790108377-be9c29b29330", 200), role: "customer",
    });
    await ensureDemoUser({
      email: "mahmudul@example.com", name: "Mahmudul Hasan",
      image: image("photo-1500648767791-00dcc994a43e", 200), role: "customer",
    });
    managerIds = { royal: royalId, saffron: saffronId };
    console.log(`Demo users created/verified. Initial Admin ID: ${adminId}`);
  } else {
    const [royal, saffron] = await Promise.all([
      db.collection("user").findOne({ email: "manager1@caterpro.com", role: "manager" }),
      db.collection("user").findOne({ email: "manager2@caterpro.com", role: "manager" }),
    ]);
    if (royal && saffron) managerIds = {
      royal: String(royal.id || royal._id),
      saffron: String(saffron.id || saffron._id),
    };
  }

  if (!managerIds) {
    console.log("Categories seeded. Six demo packages were skipped because manager accounts do not exist. Set ENABLE_DEMO_SEED=true and DEMO_SEED_PASSWORD for local/demo accounts.");
    return;
  }

  const wedding = categoryIds.get("wedding-catering")!;
  const corporate = categoryIds.get("corporate-catering")!;
  const birthday = categoryIds.get("birthday-catering")!;
  const outdoor = categoryIds.get("outdoor-catering")!;
  const family = categoryIds.get("family-gathering")!;

  const packages = [
    {
      seedKey: "shahi-mughlai-wedding-banquet", managerId: managerIds.royal, categoryId: wedding,
      name: "Shahi Mughlai Wedding Banquet", description: "A generous wedding spread featuring rich Mughlai mains, traditional starters, classic sweets and cooling drinks.",
      pricePerPerson: 950, minGuests: 150, image: image("photo-1555244162-803834f70033", 1000),
      images: [image("photo-1555244162-803834f70033", 1000), image("photo-1563379091339-03b21ab4a4f8", 1000)],
      menuItems: [
        menu("Old Dhaka Basmati Mutton Kacchi", "Main Course", image("photo-1563379091339-03b21ab4a4f8", 400), "Fragrant basmati rice layered with tender mutton and aromatic spices."),
        menu("Shahi Biye Bari Chicken Roast", "Main Course", image("photo-1603894584373-5ac82b2ae398", 400), "Traditional celebratory chicken roast with a rich gravy."),
        menu("Beef Jali Kabab & Shammi Kabab", "Appetizer", image("photo-1599487488170-d11ec9c172f0", 400), "A selection of tender, spiced kababs."),
        menu("Pistachio Shahi Jorda & Firni", "Dessert", image("photo-1551024601-bec78aea704b", 400), "Traditional sweets finished with nuts and fragrant syrup."),
        menu("Mint & Cumin Borhani", "Beverage", image("photo-1513558161293-cdaf765ed2fd", 400), "A chilled yoghurt drink with mint and roasted cumin."),
      ],
    },
    {
      seedKey: "executive-summit-buffet", managerId: managerIds.saffron, categoryId: corporate,
      name: "Executive Summit Buffet", description: "A polished business-event buffet with balanced mains, crisp starters, elegant desserts and refreshments.",
      pricePerPerson: 650, minGuests: 40, image: image("photo-1511795409834-ef04bbd61622", 1000),
      images: [image("photo-1511795409834-ef04bbd61622", 1000)],
      menuItems: [
        menu("Herb-Crusted Grilled Chicken & Rice Pilaf", "Main Course", image("photo-1532550907401-a500c9a57435", 400), "Herb-marinated chicken served with fragrant pilaf."),
        menu("Crispy Prawn Tempura Bites", "Appetizer", image("photo-1559742811-822873691df8", 400), "Light, crisp prawn bites with a delicate dipping sauce."),
        menu("Mini Belgian Chocolate Tartlets", "Dessert", image("photo-1578985545062-69928b1d9587", 400), "Individual chocolate tartlets for a refined finish."),
        menu("Arabica Coffee & Iced Lemon Tea", "Beverage", image("photo-1495474472287-4d71bcdd2085", 400), "Freshly brewed coffee and chilled lemon tea."),
      ],
    },
    {
      seedKey: "joyful-birthday-feast", managerId: managerIds.saffron, categoryId: birthday,
      name: "Joyful Birthday Feast Package", description: "A fun and generous birthday menu with comforting crowd-pleasers, shareable starters, cupcakes and refreshing drinks.",
      pricePerPerson: 480, minGuests: 30, image: image("photo-1530103862676-de8c9debad1d", 1000),
      images: [image("photo-1530103862676-de8c9debad1d", 1000)],
      menuItems: [
        menu("Smoky Alfredo Chicken Pasta", "Main Course", image("photo-1621996346565-e3dbc646d9a9", 400), "Creamy chicken pasta with a smoky finish."),
        menu("Mini Gourmet Beef Sliders", "Main Course", image("photo-1550547660-d9450f859349", 400), "Juicy mini beef burgers made for sharing."),
        menu("Honey Glazed Chicken Wings", "Appetizer", image("photo-1567620832903-9fc6debc209f", 400), "Sticky honey-glazed wings with a savoury kick."),
        menu("Assorted Frosting Cupcakes", "Dessert", image("photo-1587668178277-295251f900ce", 400), "Colourful cupcakes with assorted frosting."),
      ],
    },
    {
      seedKey: "live-charcoal-bbq-garden-grill", managerId: managerIds.royal, categoryId: outdoor,
      name: "Live Charcoal BBQ & Garden Grill", description: "An outdoor grill experience featuring smoky kebabs, grilled vegetables, fresh sides and a lively garden setup.",
      pricePerPerson: 720, minGuests: 50, image: image("photo-1529543544282-ea669407fca3", 1000),
      images: [image("photo-1529543544282-ea669407fca3", 1000)],
      menuItems: [
        menu("Tandoori Chicken & Beef Seekh Platter", "Main Course", image("photo-1544025162-d76694265947", 400), "Charcoal-grilled tandoori chicken and beef seekh."),
        menu("Garlic Butter Naan & Paratha", "Main Course", image("photo-1565557623262-b51c2513a641", 400), "Fresh flatbreads finished with garlic butter."),
        menu("Smoky Paneer & Veggie Skewers", "Appetizer", image("photo-1555939594-58d7cb561ad1", 400), "Grilled paneer and seasonal vegetable skewers."),
        menu("Mint & Cumin Cooler", "Beverage", image("photo-1513558161293-cdaf765ed2fd", 400), "A chilled mint and cumin cooler."),
      ],
    },
    {
      seedKey: "classic-bangladeshi-dawat-platter", managerId: managerIds.royal, categoryId: family,
      name: "Classic Bangladeshi Dawat Platter", description: "A homestyle dawat spread with familiar Bangladeshi favourites, hearty sides and traditional treats.",
      pricePerPerson: 520, minGuests: 25, image: image("photo-1504674900247-0877df9cc836", 1000),
      images: [image("photo-1504674900247-0877df9cc836", 1000)],
      menuItems: [
        menu("Old Dhaka Basmati Tehari", "Main Course", image("photo-1563379091339-03b21ab4a4f8", 400), "Aromatic rice cooked with tender meat and spices."),
        menu("Royal Beef Rezala", "Main Course", image("photo-1545247181-516773cae754", 400), "Slow-cooked beef in a fragrant, delicate gravy."),
        menu("Live Fuchka & Doi Chotpoti Station", "Appetizer", image("photo-1601050690597-df0568f70950", 400), "A live station serving fresh fuchka and chotpoti."),
        menu("Pistachio Firni & Jilapi", "Dessert", image("photo-1551024601-bec78aea704b", 400), "A classic sweet finish for a family dawat."),
      ],
    },
    {
      seedKey: "artisan-holud-mehndi-tasting-table", managerId: managerIds.saffron, categoryId: wedding,
      name: "Artisan Holud & Mehndi Tasting Table", description: "A colourful, contemporary tasting table designed for holud and mehndi celebrations with shareable bites and classic favourites.",
      pricePerPerson: 600, minGuests: 80, image: image("photo-1519225421980-715cb0215aed", 1000),
      images: [image("photo-1519225421980-715cb0215aed", 1000)],
      menuItems: [
        menu("Tandoori Chicken & Beef Seekh Platter", "Main Course", image("photo-1544025162-d76694265947", 400), "An assortment of charcoal-kissed chicken and beef kebabs."),
        menu("Garlic Butter Naan & Paratha", "Main Course", image("photo-1565557623262-b51c2513a641", 400), "Warm breads to complement the tasting table."),
        menu("Beef Jali Kabab", "Appetizer", image("photo-1599487488170-d11ec9c172f0", 400), "Traditional kababs served in bite-sized portions."),
        menu("Pistachio Shahi Jorda", "Dessert", image("photo-1551024601-bec78aea704b", 400), "A celebratory rice dessert with nuts and aromatic syrup."),
      ],
    },
  ];

  for (const seed of packages) {
    await appDb.collection("packages").updateOne(
      { seedKey: seed.seedKey },
      {
        $setOnInsert: {
          _id: randomUUID(),
          ...seed,
          managerName: seed.managerId === managerIds.royal ? "Rafiqul Islam" : "Nusrat Jahan",
          status: "published",
          isAvailable: true,
          isVisible: true,
          isDeleted: false,
          isFeatured: ["shahi-mughlai-wedding-banquet", "executive-summit-buffet", "live-charcoal-bbq-garden-grill"].includes(seed.seedKey),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );
  }

  await appDb.collection("packages").createIndex({ seedKey: 1 }, { unique: true, sparse: true });
  await ensureIndexes();
  console.log("CaterPro seed complete: 5 categories and 6 embedded-menu catering packages.");
  if (demoEnabled) {
    console.log("Demo accounts are enabled for this non-production database only.");
    console.log("Admin: admin@caterpro.com | password supplied through DEMO_SEED_PASSWORD");
    console.log("Manager 1: manager1@caterpro.com | Manager 2: manager2@caterpro.com");
  }
}

main().catch((error) => {
  console.error("CaterPro seed failed:", error);
  process.exitCode = 1;
});
