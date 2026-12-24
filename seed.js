import "dotenv/config";
import { ObjectId } from "mongodb";
import { connectDB } from "./config/db.js";
import { initAuth } from "./config/auth.js";
import { buildUserIdFilter, generateTransactionId, slugify } from "./utils/helpers.js";

async function createOrGetUser(auth, db, { name, email, password, role, phone, address, image, businessProfile }) {
  let existing = await db.collection("user").findOne({ email });
  if (!existing) {
    await auth.api.signUpEmail({
      body: { name, email, password, image },
    });
    existing = await db.collection("user").findOne({ email });
  }

  const updates = { role, phone, address, image, isActive: true, updatedAt: new Date() };
  if (businessProfile) updates.businessProfile = businessProfile;
  await db.collection("user").updateOne({ email }, { $set: updates });

  const updated = await db.collection("user").findOne({ email });
  return { ...updated, id: updated.id || String(updated._id) };
}

async function seed() {
  const { client, db } = await connectDB();
  const auth = initAuth(db, client);

  console.log("Seeding CaterPro database...");

  // 1. Users (Admin, 2 Managers, 2 Customers)
  const admin = await createOrGetUser(auth, db, {
    name: "CaterPro Admin",
    email: "admin@caterpro.com",
    password: "Password@123",
    role: "admin",
    phone: "+880 1711-000001",
    address: "Gulshan-2, Dhaka, Bangladesh",
    image: "/images/avatars/admin.svg",
  });

  const manager1 = await createOrGetUser(auth, db, {
    name: "Rafiqul Islam",
    email: "manager1@caterpro.com",
    password: "Password@123",
    role: "manager",
    phone: "+880 1711-112233",
    address: "Dhanmondi 27, Dhaka",
    image: "/images/avatars/manager1.svg",
    businessProfile: {
      businessName: "Royal Dawat Catering Co.",
      description: "Heritage Bangladeshi & Mughlai banquet specialists serving grand weddings and corporate galas across Dhaka since 2016.",
      contactNumber: "+880 1711-112233",
      address: "House 14, Road 27, Dhanmondi, Dhaka",
      businessImage: "/images/hero-banquet.jpg",
    },
  });

  const manager2 = await createOrGetUser(auth, db, {
    name: "Nusrat Jahan",
    email: "manager2@caterpro.com",
    password: "Password@123",
    role: "manager",
    phone: "+880 1811-445566",
    address: "Banani Road 11, Dhaka",
    image: "/images/avatars/manager2.svg",
    businessProfile: {
      businessName: "Saffron & Sage Events",
      description: "Contemporary fusion menus, artisan grazing tables, and outdoor garden catering crafted with fresh local ingredients.",
      contactNumber: "+880 1811-445566",
      address: "Level 4, Road 11, Banani, Dhaka",
      businessImage: "/images/hero-feast-card.jpg",
    },
  });

  const customer1 = await createOrGetUser(auth, db, {
    name: "Tanvir Ahmed",
    email: "customer@caterpro.com",
    password: "Password@123",
    role: "customer",
    phone: "+880 1911-778899",
    address: "Banasree, Dhaka",
    image: "/images/avatars/customer1.svg",
  });

  // 2. Categories
  const categorySeeds = [
    {
      name: "Wedding Catering",
      description: "Grand banquet spreads, live kacchi stations, and ceremonial feasts tailored for weddings & holud nights.",
      iconOrImage: "/images/pkg-wedding-kacchi.jpg",
    },
    {
      name: "Corporate Catering",
      description: "Executive lunch boxes, boardroom buffets, and conference refreshment setups with punctual service.",
      iconOrImage: "/images/pkg-corporate-buffet.jpg",
    },
    {
      name: "Birthday Party Catering",
      description: "Crowd-pleasing appetizers, festive main courses, and dessert bars designed for birthdays of all ages.",
      iconOrImage: "/images/pkg-birthday-feast.jpg",
    },
    {
      name: "Outdoor Event Catering",
      description: "Live BBQ grills, garden buffet counters, and weather-ready setups for picnics and rooftop soirées.",
      iconOrImage: "/images/pkg-outdoor-bbq.jpg",
    },
    {
      name: "Family Gathering Catering",
      description: "Warm home-style festive meals and traditional platters ideal for anniversaries, dawats, and reunions.",
      iconOrImage: "/images/pkg-family-dawat.jpg",
    },
  ];

  const categoriesByName = {};
  for (const cat of categorySeeds) {
    const slug = slugify(cat.name);
    await db.collection("categories").updateOne(
      { name: cat.name },
      { $setOnInsert: { ...cat, slug, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true }
    );
    categoriesByName[cat.name] = await db.collection("categories").findOne({ name: cat.name });
  }

  // 3. Packages with embedded Menu Items
  const existingPkgs = await db.collection("packages").countDocuments();
  let insertedPackages = [];

  if (existingPkgs === 0) {
    const pkgSeeds = [
      {
        managerId: manager1.id,
        categoryId: categoriesByName["Wedding Catering"]._id,
        name: "Shahi Mughlai Wedding Banquet",
        description: "Our signature royal wedding feast featuring slow-cooked Basmati Mutton Kacchi, tender Chicken Roast, and chilled Borhani.",
        images: [
          "/images/pkg-wedding-kacchi.jpg",
          "/images/pkg-wedding-kacchi.jpg",
        ],
        pricePerPerson: 950,
        minGuests: 150,
        additionalInfo: "Includes uniformed waitstaff, chafing dishes, porcelain crockery, and 4 hours of full banquet service.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Old Dhaka Basmati Mutton Kacchi", foodCategory: "Main Course", shortDescription: "Aromatic aged basmati layered with marinated mutton, saffron, and aloo bukhara.", image: "/images/pkg-wedding-kacchi.jpg" },
          { _id: new ObjectId(), name: "Shahi Biye Bari Chicken Roast", foodCategory: "Main Course", shortDescription: "Rich, mildly spiced ghee-braised chicken roast garnished with fried shallots.", image: "/images/pkg-wedding-kacchi.jpg" },
          { _id: new ObjectId(), name: "Beef Jali Kabab", foodCategory: "Appetizer", shortDescription: "Crisp spiced minced beef patties dipped in airy egg lace.", image: "/images/menu-appetizers-platter.jpg" },
          { _id: new ObjectId(), name: "Pistachio Shahi Jorda", foodCategory: "Dessert", shortDescription: "Fragrant sweet saffron rice topped with mawa, raisins, and mini chamcham.", image: "/images/menu-desserts-drinks.jpg" },
          { _id: new ObjectId(), name: "Mint & Cumin Borhani", foodCategory: "Beverage", shortDescription: "Traditional spiced yogurt digestive drink served chilled.", image: "/images/menu-desserts-drinks.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        managerId: manager2.id,
        categoryId: categoriesByName["Corporate Catering"]._id,
        name: "Executive Summit Buffet",
        description: "Balanced continental and Asian fusion buffet tailored for conferences, board meetings, and annual corporate summits.",
        images: [
          "/images/pkg-corporate-buffet.jpg",
        ],
        pricePerPerson: 650,
        minGuests: 40,
        additionalInfo: "Includes sleek minimalist buffet setup, biodegradable eco-ware or ceramic plates, and dedicated coffee/tea corner.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Herb-Crusted Grilled Chicken & Rice Pilaf", foodCategory: "Main Course", shortDescription: "Juicy rosemary chicken breast served over buttered garlic herb rice.", image: "/images/pkg-corporate-buffet.jpg" },
          { _id: new ObjectId(), name: "Crispy Prawn Tempura Bites", foodCategory: "Appetizer", shortDescription: "Light golden battered prawns served with sweet chili dip.", image: "/images/menu-appetizers-platter.jpg" },
          { _id: new ObjectId(), name: "Mini Belgian Chocolate Tartlets", foodCategory: "Dessert", shortDescription: "Dark chocolate ganache in buttery shortcrust shells.", image: "/images/menu-desserts-drinks.jpg" },
          { _id: new ObjectId(), name: "Freshly Brewed Arabica Coffee & Iced Lemon Tea", foodCategory: "Beverage", shortDescription: "Unlimited beverage service throughout the event.", image: "/images/pkg-corporate-buffet.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        managerId: manager2.id,
        categoryId: categoriesByName["Birthday Party Catering"]._id,
        name: "Joyful Birthday Feast Package",
        description: "Vibrant, crowd-friendly menu designed for birthday celebrations with sliders, creamy pasta, crispy starters, and cupcakes.",
        images: [
          "/images/pkg-birthday-feast.jpg",
        ],
        pricePerPerson: 480,
        minGuests: 30,
        additionalInfo: "Customizable spice levels for kids and adults. Setup completed 90 minutes before party start.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Smoky Alfredo Chicken Pasta", foodCategory: "Main Course", shortDescription: "Penne tossed in creamy parmesan sauce with char-grilled chicken.", image: "/images/pkg-birthday-feast.jpg" },
          { _id: new ObjectId(), name: "Mini Gourmet Beef Sliders", foodCategory: "Main Course", shortDescription: "Brioche buns filled with seared beef patties and cheddar melt.", image: "/images/pkg-birthday-feast.jpg" },
          { _id: new ObjectId(), name: "Honey Glazed Chicken Wings", foodCategory: "Appetizer", shortDescription: "Crispy oven-baked wings glazed in sticky garlic honey sauce.", image: "/images/menu-appetizers-platter.jpg" },
          { _id: new ObjectId(), name: "Assorted Frosting Cupcakes", foodCategory: "Dessert", shortDescription: "Red velvet, vanilla bean, and chocolate fudge mini cupcakes.", image: "/images/menu-desserts-drinks.jpg" },
          { _id: new ObjectId(), name: "Strawberry Mint Mocktail", foodCategory: "Beverage", shortDescription: "Refreshing sparkling berry punch served in glass dispensers.", image: "/images/menu-desserts-drinks.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        managerId: manager1.id,
        categoryId: categoriesByName["Outdoor Event Catering"]._id,
        name: "Live Charcoal BBQ & Garden Grill",
        description: "Sizzling live charcoal grill stations with smoky kebabs, butter naan, and refreshing garden salads for outdoor parties.",
        images: [
          "/images/pkg-outdoor-bbq.jpg",
        ],
        pricePerPerson: 720,
        minGuests: 50,
        additionalInfo: "Includes 2 live charcoal grill chefs, canopy tent for food counter, and outdoor lighting for buffet table.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Tandoori Chicken & Beef Seekh Platter", foodCategory: "Main Course", shortDescription: "Charcoal-smoked marinated chicken quarters and juicy spiced seekh kebabs.", image: "/images/pkg-outdoor-bbq.jpg" },
          { _id: new ObjectId(), name: "Garlic Butter Naan & Paratha", foodCategory: "Main Course", shortDescription: "Freshly slapped tandoor naans brushed with herb butter.", image: "/images/pkg-outdoor-bbq.jpg" },
          { _id: new ObjectId(), name: "Smoky Paneer & Veggie Skewers", foodCategory: "Appetizer", shortDescription: "Bell peppers, onions, and cottage cheese grilled with tikka spices.", image: "/images/menu-appetizers-platter.jpg" },
          { _id: new ObjectId(), name: "Warm Gulab Jamun with Vanilla Ice Cream", foodCategory: "Dessert", shortDescription: "Soft cardamom-syrup dumplings paired with creamy ice cream.", image: "/images/menu-desserts-drinks.jpg" },
          { _id: new ObjectId(), name: "Fresh Lime Mint Cooler", foodCategory: "Beverage", shortDescription: "Zesty crushed mint lemonade served over ice.", image: "/images/menu-desserts-drinks.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        managerId: manager1.id,
        categoryId: categoriesByName["Family Gathering Catering"]._id,
        name: "Classic Bangladeshi Dawat Platter",
        description: "Comforting, authentic home-style feast with Chinigura Morog Polao, Beef Rezala, and creamy Firni for family reunions.",
        images: [
          "/images/pkg-family-dawat.jpg",
        ],
        pricePerPerson: 520,
        minGuests: 25,
        additionalInfo: "Delivered hot in insulated thermal ware with optional serving staff.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Chinigura Morog Polao", foodCategory: "Main Course", shortDescription: "Fragrant aromatic rice slow-cooked in spiced chicken stock and ghee.", image: "/images/pkg-wedding-kacchi.jpg" },
          { _id: new ObjectId(), name: "Royal Beef Rezala", foodCategory: "Main Course", shortDescription: "Tender beef cubes simmered in yogurt, cashew paste, and whole spices.", image: "/images/pkg-family-dawat.jpg" },
          { _id: new ObjectId(), name: "Egg Korma & Shammi Kabab", foodCategory: "Appetizer", shortDescription: "Traditional festive starters served with crispy salad.", image: "/images/menu-appetizers-platter.jpg" },
          { _id: new ObjectId(), name: "Clay-Pot Saffron Firni", foodCategory: "Dessert", shortDescription: "Slow-simmered ground rice pudding topped with slivered almonds.", image: "/images/menu-desserts-drinks.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        managerId: manager2.id,
        categoryId: categoriesByName["Wedding Catering"]._id,
        name: "Artisan Holud & Mehndi Tasting Table",
        description: "Festive street-food fusion, live fuchka & chotpoti bar, and vibrant sweet stations built for colorful Holud nights.",
        images: [
          "/images/pkg-holud-tasting.jpg",
        ],
        pricePerPerson: 600,
        minGuests: 80,
        additionalInfo: "Includes floral live-station decor, 3 specialty food carts, and serving team.",
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDeleted: false,
        menuItems: [
          { _id: new ObjectId(), name: "Live Fuchka & Doi Chotpoti Station", foodCategory: "Appetizer", shortDescription: "Crisp shells stuffed on-the-spot with spiced chickpeas and tamarind water.", image: "/images/pkg-holud-tasting.jpg" },
          { _id: new ObjectId(), name: "Beef Tehari in Mustard Oil", foodCategory: "Main Course", shortDescription: "Old Dhaka style tender beef tehari bursting with green chili aroma.", image: "/images/pkg-wedding-kacchi.jpg" },
          { _id: new ObjectId(), name: "Hot Jilapi & Malai Chai Counter", foodCategory: "Dessert", shortDescription: "Freshly fried crispy jilapi paired with thick cardamom clay-cup tea.", image: "/images/menu-desserts-drinks.jpg" },
          { _id: new ObjectId(), name: "Kesar Badam Milk", foodCategory: "Beverage", shortDescription: "Chilled saffron and crushed almond festive drink.", image: "/images/menu-desserts-drinks.jpg" },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const res = await db.collection("packages").insertMany(pkgSeeds);
    insertedPackages = pkgSeeds.map((p, idx) => ({ ...p, _id: res.insertedIds[idx] }));
  } else {
    insertedPackages = await db.collection("packages").find({}).toArray();
  }

  // 4. Sample Bookings, Transactions & Reviews (for rich analytics & testimonials)
  const existingBookings = await db.collection("bookings").countDocuments();
  if (existingBookings === 0 && insertedPackages.length >= 3) {
    const pkg0 = insertedPackages[0];
    const pkg1 = insertedPackages[1];
    const pkg2 = insertedPackages[2];

    const paidBookingId = new ObjectId();
    const awaitingBookingId = new ObjectId();
    const confirmedBookingId = new ObjectId();
    const pendingBookingId = new ObjectId();

    const paidTxId = generateTransactionId();
    const pastDate1 = new Date();
    pastDate1.setDate(pastDate1.getDate() - 15);
    const pastDate2 = new Date();
    pastDate2.setDate(pastDate2.getDate() - 3);
    const futureDate1 = new Date();
    futureDate1.setDate(futureDate1.getDate() + 10);
    const futureDate2 = new Date();
    futureDate2.setDate(futureDate2.getDate() + 24);

    await db.collection("bookings").insertMany([
      {
        _id: paidBookingId,
        customerId: customer1.id,
        customerName: customer1.name,
        customerEmail: customer1.email,
        customerPhone: customer1.phone,
        managerId: pkg0.managerId,
        managerName: "Royal Dawat Catering Co.",
        packageId: pkg0._id,
        packageSnapshot: {
          name: pkg0.name,
          categoryName: "Wedding Catering",
          pricePerPerson: pkg0.pricePerPerson,
          minGuests: pkg0.minGuests,
          image: pkg0.images[0],
          menuItems: pkg0.menuItems,
        },
        eventType: "Wedding Reception",
        eventDate: pastDate1,
        location: "ICCB Hall 2, Bashundhara, Dhaka",
        guestCount: 200,
        specialInstructions: "Please include a separate vegetarian table for 15 guests.",
        totalAmount: pkg0.pricePerPerson * 200,
        bookingStatus: "completed",
        paymentStatus: "paid",
        transactionId: paidTxId,
        paidAt: pastDate1,
        isReported: false,
        adminNote: "",
        statusHistory: [
          { status: "pending", updatedAt: pastDate1, note: "Booking submitted." },
          { status: "confirmed", updatedAt: pastDate1, note: "Confirmed by manager." },
          { status: "completed", updatedAt: pastDate1, note: "Event completed successfully." },
          { status: "paid", updatedAt: pastDate1, note: `Paid via Stripe (${paidTxId}).` },
        ],
        createdAt: pastDate1,
        updatedAt: pastDate1,
      },
      {
        _id: awaitingBookingId,
        customerId: customer1.id,
        customerName: customer1.name,
        customerEmail: customer1.email,
        customerPhone: customer1.phone,
        managerId: pkg2.managerId,
        managerName: "Saffron & Sage Events",
        packageId: pkg2._id,
        packageSnapshot: {
          name: pkg2.name,
          categoryName: "Birthday Party Catering",
          pricePerPerson: pkg2.pricePerPerson,
          minGuests: pkg2.minGuests,
          image: pkg2.images[0],
          menuItems: pkg2.menuItems,
        },
        eventType: "Birthday Celebration",
        eventDate: pastDate2,
        location: "Banasree Block C Community Hall, Dhaka",
        guestCount: 60,
        specialInstructions: "Mild spice level on pasta for kids.",
        totalAmount: pkg2.pricePerPerson * 60,
        bookingStatus: "completed",
        paymentStatus: "awaiting_payment",
        isReported: false,
        adminNote: "",
        statusHistory: [
          { status: "pending", updatedAt: pastDate2, note: "Booking submitted." },
          { status: "confirmed", updatedAt: pastDate2, note: "Confirmed by manager." },
          { status: "completed", updatedAt: pastDate2, note: "Event completed. Ready for payment." },
        ],
        createdAt: pastDate2,
        updatedAt: pastDate2,
      },
      {
        _id: confirmedBookingId,
        customerId: customer1.id,
        customerName: customer1.name,
        customerEmail: customer1.email,
        customerPhone: customer1.phone,
        managerId: pkg1.managerId,
        managerName: "Saffron & Sage Events",
        packageId: pkg1._id,
        packageSnapshot: {
          name: pkg1.name,
          categoryName: "Corporate Catering",
          pricePerPerson: pkg1.pricePerPerson,
          minGuests: pkg1.minGuests,
          image: pkg1.images[0],
          menuItems: pkg1.menuItems,
        },
        eventType: "Annual Tech Summit",
        eventDate: futureDate1,
        location: "Banani Corporate Tower, Level 8",
        guestCount: 75,
        specialInstructions: "Setup buffet by 12:30 PM sharp.",
        totalAmount: pkg1.pricePerPerson * 75,
        bookingStatus: "preparation",
        paymentStatus: "unpaid",
        isReported: false,
        adminNote: "",
        statusHistory: [
          { status: "pending", updatedAt: new Date(), note: "Booking submitted." },
          { status: "confirmed", updatedAt: new Date(), note: "Confirmed by manager." },
          { status: "preparation", updatedAt: new Date(), note: "Ingredient sourcing started." },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        _id: pendingBookingId,
        customerId: customer1.id,
        customerName: customer1.name,
        customerEmail: customer1.email,
        customerPhone: customer1.phone,
        managerId: pkg0.managerId,
        managerName: "Royal Dawat Catering Co.",
        packageId: pkg0._id,
        packageSnapshot: {
          name: pkg0.name,
          categoryName: "Wedding Catering",
          pricePerPerson: pkg0.pricePerPerson,
          minGuests: pkg0.minGuests,
          image: pkg0.images[0],
          menuItems: pkg0.menuItems,
        },
        eventType: "Engagement Dinner",
        eventDate: futureDate2,
        location: "Uttara Sector 7 Convention Center",
        guestCount: 160,
        specialInstructions: "Need extra borhani counter.",
        totalAmount: pkg0.pricePerPerson * 160,
        bookingStatus: "pending",
        paymentStatus: "unpaid",
        isReported: false,
        adminNote: "",
        statusHistory: [{ status: "pending", updatedAt: new Date(), note: "Booking submitted." }],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    await db.collection("transactions").insertOne({
      transactionId: paidTxId,
      bookingId: paidBookingId,
      packageName: pkg0.name,
      customerId: customer1.id,
      customerName: customer1.name,
      customerEmail: customer1.email,
      managerId: pkg0.managerId,
      managerName: "Royal Dawat Catering Co.",
      amount: pkg0.pricePerPerson * 200,
      currency: "BDT",
      paymentMethod: "Stripe",
      gatewaySessionId: "cs_test_seeded_session_001",
      status: "paid",
      paidAt: pastDate1,
      createdAt: pastDate1,
      updatedAt: pastDate1,
    });

    await db.collection("reviews").insertMany([
      {
        bookingId: paidBookingId,
        packageId: pkg0._id,
        packageName: pkg0.name,
        customerId: customer1.id,
        customerName: customer1.name,
        customerImage: customer1.image,
        eventType: "Wedding Reception",
        rating: 5,
        comment: "The Mutton Kacchi and Borhani were unforgettable! Zero upfront stress—paying only after the event completed gave our family total peace of mind.",
        createdAt: pastDate1,
      },
      {
        bookingId: new ObjectId(),
        packageId: pkg1._id,
        packageName: pkg1.name,
        customerId: "seeded-cust-2",
        customerName: "Farhana Rahman",
        customerImage: "/images/avatars/customer2.svg",
        eventType: "Corporate Summit",
        rating: 5,
        comment: "Saffron & Sage set up our 120-person corporate summit buffet 45 minutes early. Transparent pricing per person and spotless presentation.",
        createdAt: pastDate2,
      },
      {
        bookingId: new ObjectId(),
        packageId: pkg2._id,
        packageName: pkg2.name,
        customerId: "seeded-cust-3",
        customerName: "Mahmudul Hasan",
        customerImage: "/images/avatars/customer3.svg",
        eventType: "Birthday Celebration",
        rating: 5,
        comment: "Used CaterPro Assistant to match our 40,000 BDT budget for 80 guests—found the exact birthday package we needed in seconds!",
        createdAt: pastDate2,
      },
    ]);
  }

  // 5. Sample Wishlist & Email Notification Logs (Optional Features Demo Data)
  const existingWishlist = await db.collection("wishlists").countDocuments();
  if (existingWishlist === 0 && insertedPackages.length >= 4) {
    await db.collection("wishlists").insertMany([
      { customerId: customer1.id, packageId: insertedPackages[0]._id, createdAt: new Date() },
      { customerId: customer1.id, packageId: insertedPackages[3]._id, createdAt: new Date() },
    ]);
  }

  const existingEmails = await db.collection("email_logs").countDocuments();
  if (existingEmails === 0 && insertedPackages.length >= 3) {
    await db.collection("email_logs").insertMany([
      {
        recipientEmail: customer1.email,
        recipientUserId: customer1.id,
        recipientRole: "customer",
        subject: `Payment Receipt Confirmed — ${insertedPackages[0].name}`,
        eventTag: "PAYMENT_COMPLETED",
        bodyText: `Hi ${customer1.name}, we verified your full Stripe payment for "${insertedPackages[0].name}". Thank you for celebrating with CaterPro!`,
        deliveryStatus: "sent",
        createdAt: new Date(Date.now() - 86400000 * 5),
      },
      {
        recipientEmail: customer1.email,
        recipientUserId: customer1.id,
        recipientRole: "customer",
        subject: `Event Completed — Payment Unlocked for ${insertedPackages[2].name}`,
        eventTag: "EVENT_COMPLETED",
        bodyText: `Hi ${customer1.name}, your Birthday Celebration event has been marked Completed. You can now pay securely via Stripe from your Customer Dashboard.`,
        deliveryStatus: "sent",
        createdAt: new Date(Date.now() - 86400000 * 2),
      },
      {
        recipientEmail: manager1.email,
        recipientUserId: manager1.id,
        recipientRole: "manager",
        subject: `New Catering Request from ${customer1.name}`,
        eventTag: "NEW_BOOKING_REQUEST",
        bodyText: `Hello Royal Dawat Catering Co., you have a new Engagement Dinner booking request for 160 guests. Log into your Manager Dashboard to accept or reject.`,
        deliveryStatus: "sent",
        createdAt: new Date(Date.now() - 3600000 * 6),
      },
    ]);
  }

  console.log("Seed complete!");
  console.log("Demo Accounts (all use Password@123):");
  console.log("  Admin:    admin@caterpro.com");
  console.log("  Manager:  manager1@caterpro.com / manager2@caterpro.com");
  console.log("  Customer: customer@caterpro.com");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
