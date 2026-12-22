import { Router } from "express";
import { appDb } from "../config/database.js";
import { authenticate, allowRoles } from "../middleware/authenticate.js";
import { newId } from "../lib/ids.js";

export const managerRouter = Router();
managerRouter.use(authenticate, allowRoles("manager"));

const foodCategories = ["Main Course", "Appetizer", "Dessert", "Beverage"] as const;
function normalizeMenuItems(items: any[]) {
  return items.slice(0, 40).map((item) => ({
    name: String(item?.name || "").trim().slice(0, 80),
    description: String(item?.description || "").trim().slice(0, 300),
    image: String(item?.image || "").trim().slice(0, 1000),
    foodCategory: foodCategories.includes(item?.foodCategory) ? item.foodCategory : "Main Course",
  })).filter((item) => item.name.length > 0);
}

managerRouter.get("/packages", async (req, res) => {
  const items = await appDb.collection("packages").find({ managerId: req.user!.id, isDeleted: { $ne: true } }).sort({ createdAt: -1 }).toArray();
  res.json({ items });
});

managerRouter.post("/packages", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  const categoryId = String(req.body.categoryId || "");
  const image = String(req.body.image || "").trim();
  const images = Array.isArray(req.body.images) ? req.body.images.map((value: any) => String(value).trim()).filter(Boolean).slice(0, 8) : (image ? [image] : []);
  const additionalInfo = req.body.additionalInfo && typeof req.body.additionalInfo === "object" ? req.body.additionalInfo : {};
  const pricePerPerson = Number(req.body.pricePerPerson);
  const minGuests = Number(req.body.minGuests);

  if (name.length < 3 || description.length < 10 || !categoryId ||
      !Number.isFinite(pricePerPerson) || pricePerPerson <= 0 ||
      !Number.isInteger(minGuests) || minGuests < 1) {
    return res.status(400).json({ message: "Enter a valid package name, description, category, price and minimum guest count." });
  }

  if (!Array.isArray(req.body.menuItems)) {
    return res.status(400).json({ message: "Add at least one menu item to your package." });
  }
  const menuItems = normalizeMenuItems(req.body.menuItems);
  if (!menuItems.length) return res.status(400).json({ message: "Each package must include at least one named menu item." });

  const category = await appDb.collection("categories").findOne({ _id: categoryId, isActive: { $ne: false } });
  if (!category) return res.status(400).json({ message: "Select an active catering category." });

  const item = {
    _id: newId(), managerId: req.user!.id, managerName: req.user!.name,
    name, description, categoryId, categoryName: category.name, image, images, additionalInfo,
    pricePerPerson, minGuests, menuItems,
    status: "published", isAvailable: true, isVisible: true, isFeatured: false, isDeleted: false,
    createdAt: new Date(), updatedAt: new Date(),
  };
  await appDb.collection("packages").insertOne(item);
  res.status(201).json({ item });
});

managerRouter.patch("/packages/:id", async (req, res) => {
  const current = await appDb.collection("packages").findOne({ _id: req.params.id, managerId: req.user!.id });
  if (!current) return res.status(404).json({ message: "Package not found." });

  const update: any = { updatedAt: new Date() };
  if (req.body.name !== undefined) {
    const value = String(req.body.name).trim();
    if (value.length < 3) return res.status(400).json({ message: "Package name must contain at least 3 characters." });
    update.name = value;
  }
  if (req.body.description !== undefined) {
    const value = String(req.body.description).trim();
    if (value.length < 10) return res.status(400).json({ message: "Package description must contain at least 10 characters." });
    update.description = value;
  }
  if (req.body.image !== undefined) update.image = String(req.body.image).trim().slice(0, 1000);
  if (req.body.images !== undefined) { if (!Array.isArray(req.body.images)) return res.status(400).json({ message: "Package images must be an array." }); update.images = req.body.images.map((value: any) => String(value).trim()).filter(Boolean).slice(0, 8); }
  if (req.body.additionalInfo !== undefined) { if (!req.body.additionalInfo || typeof req.body.additionalInfo !== "object" || Array.isArray(req.body.additionalInfo)) return res.status(400).json({ message: "Additional information must be an object." }); update.additionalInfo = req.body.additionalInfo; }
  if (req.body.isVisible !== undefined) { if (typeof req.body.isVisible !== "boolean") return res.status(400).json({ message: "Visibility must be true or false." }); update.isVisible = req.body.isVisible; }
  if (req.body.status !== undefined) {
    if (!["published", "hidden"].includes(req.body.status)) return res.status(400).json({ message: "Package status must be published or hidden." });
    update.status = req.body.status;
  }
  if (req.body.isAvailable !== undefined) {
    if (typeof req.body.isAvailable !== "boolean") return res.status(400).json({ message: "Availability must be true or false." });
    update.isAvailable = req.body.isAvailable;
  }
  if (req.body.pricePerPerson !== undefined) {
    const value = Number(req.body.pricePerPerson);
    if (!Number.isFinite(value) || value <= 0) return res.status(400).json({ message: "Price must be greater than zero." });
    update.pricePerPerson = value;
  }
  if (req.body.minGuests !== undefined) {
    const value = Number(req.body.minGuests);
    if (!Number.isInteger(value) || value < 1) return res.status(400).json({ message: "Minimum guests must be a positive whole number." });
    update.minGuests = value;
  }
  if (req.body.menuItems !== undefined) {
    if (!Array.isArray(req.body.menuItems)) return res.status(400).json({ message: "Menu items must be an array." });
    const menuItems = normalizeMenuItems(req.body.menuItems);
    if (!menuItems.length) return res.status(400).json({ message: "Keep at least one named menu item in the package." });
    update.menuItems = menuItems;
  }
  if (req.body.categoryId !== undefined) {
    const category = await appDb.collection("categories").findOne({ _id: String(req.body.categoryId), isActive: { $ne: false } });
    if (!category) return res.status(400).json({ message: "Select an active catering category." });
    update.categoryId = category._id;
    update.categoryName = category.name;
  }

  await appDb.collection("packages").updateOne({ _id: current._id, managerId: req.user!.id }, { $set: update });
  res.json({ success: true });
});

managerRouter.delete("/packages/:id", async (req, res) => {
  const used = await appDb.collection("bookings").countDocuments({ packageId: req.params.id });
  if (used) return res.status(409).json({ message: "This package has historical bookings. Hide it instead of deleting it." });
  const result = await appDb.collection("packages").deleteOne({ _id: req.params.id, managerId: req.user!.id });
  if (!result.deletedCount) return res.status(404).json({ message: "Package not found." });
  res.json({ success: true });
});

managerRouter.get("/bookings", async (req, res) => {
  const items = await appDb.collection("bookings").find({ managerId: req.user!.id }).sort({ eventDate: 1 }).toArray();
  res.json({ items });
});

managerRouter.patch("/bookings/:id/decision", async (req, res) => {
  const booking = await appDb.collection("bookings").findOne({
    _id: req.params.id, managerId: req.user!.id, bookingStatus: "pending",
  });
  if (!booking) return res.status(404).json({ message: "Pending booking request not found." });
  if (!["accepted", "rejected"].includes(req.body.decision)) {
    return res.status(400).json({ message: "Decision must be accepted or rejected." });
  }
  const next = req.body.decision === "accepted" ? "confirmed" : "rejected";
  await appDb.collection("bookings").updateOne(
    { _id: booking._id, managerId: req.user!.id, bookingStatus: "pending" },
    { $set: { bookingStatus: next, eventStatus: next === "confirmed" ? "confirmed" : null, updatedAt: new Date() }, $push: { statusHistory: { status: next, changedBy: req.user!.id, changedAt: new Date() } } },
  );
  res.json({ success: true, bookingStatus: next });
});

managerRouter.get("/events", async (req, res) => {
  const items = await appDb.collection("bookings").find({
    managerId: req.user!.id,
    bookingStatus: { $in: ["confirmed", "preparation", "in_progress", "completed"] },
  }).sort({ eventDate: 1 }).toArray();
  res.json({ items });
});

managerRouter.patch("/events/:id/status", async (req, res) => {
  const booking = await appDb.collection("bookings").findOne({
    _id: req.params.id,
    managerId: req.user!.id,
    bookingStatus: { $in: ["confirmed", "preparation", "in_progress"] },
  });
  if (!booking) return res.status(404).json({ message: "Active event not found." });
  const flow = ["confirmed", "preparation", "in_progress", "completed"];
  const current = String(booking.bookingStatus);
  const next = String(req.body.status);
  if (flow.indexOf(next) !== flow.indexOf(current) + 1) {
    return res.status(409).json({ message: `Event progress must move from ${current} to the next stage.` });
  }
  await appDb.collection("bookings").updateOne(
    { _id: booking._id, managerId: req.user!.id, bookingStatus: current },
    {
      $set: {
        bookingStatus: next,
        eventStatus: next,
        updatedAt: new Date(),
        ...(next === "completed" ? { completedAt: new Date() } : {}),
      },
      $push: { statusHistory: { status: next, changedBy: req.user!.id, changedAt: new Date() } },
    },
  );
  res.json({ success: true, bookingStatus: next, eventStatus: next, paymentEnabled: next === "completed" });
});

managerRouter.get("/payments", async (req, res) => {
  const [items, awaitingPayment] = await Promise.all([
    appDb.collection("transactions").find({ managerId: req.user!.id }).sort({ createdAt: -1 }).toArray(),
    appDb.collection("bookings").find({
      managerId: req.user!.id, bookingStatus: "completed", paymentStatus: { $ne: "paid" },
    }).sort({ eventDate: -1 }).toArray(),
  ]);
  res.json({ items, awaitingPayment });
});

managerRouter.patch("/profile", async (req, res) => {
  const user = await appDb.collection("user").findOne({ $or: [{ id: req.user!.id }, { _id: req.user!.id }] });
  if (!user) return res.status(404).json({ message: "Manager account not found." });
  const update: any = { updatedAt: new Date() };
  for (const key of ["name", "phone", "address", "image", "businessName"]) {
    if (req.body[key] !== undefined) update[key] = String(req.body[key]).trim().slice(0, 300);
  }
  if (update.name !== undefined && update.name.length < 2) {
    return res.status(400).json({ message: "Name must contain at least 2 characters." });
  }
  const currentProfile = user.businessProfile && typeof user.businessProfile === "object" ? user.businessProfile : {};
  const profile = { ...currentProfile };
  for (const key of ["businessName", "description", "contactNumber", "address", "businessImage"]) {
    if (req.body.businessProfile?.[key] !== undefined) {
      profile[key] = String(req.body.businessProfile[key]).trim().slice(0, 1000);
    }
  }
  if (update.businessName !== undefined) profile.businessName = update.businessName;
  if (update.address !== undefined) profile.address = update.address;
  if (update.phone !== undefined) profile.contactNumber = update.phone;
  if (req.body.businessProfile !== undefined || update.businessName !== undefined || update.address !== undefined || update.phone !== undefined) {
    update.businessProfile = profile;
  }
  await appDb.collection("user").updateOne(
    { $or: [{ id: req.user!.id }, { _id: req.user!.id }] },
    { $set: update },
  );
  res.json({ success: true, businessProfile: update.businessProfile || user.businessProfile || null });
});
