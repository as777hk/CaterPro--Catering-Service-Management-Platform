import { Router } from "express";
import { randomUUID } from "node:crypto";
import { appDb } from "../config/database.js";
import { authenticate, allowRoles } from "../middleware/authenticate.js";

export const reviewsRouter = Router();

reviewsRouter.get("/public", async (req, res) => {
  const filter: any = { isApproved: true };
  if (req.query.packageId) filter.packageId = String(req.query.packageId);
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 12));
  const items = await appDb.collection("reviews").find(filter).sort({ createdAt: -1 }).limit(limit).toArray();
  res.json({ items });
});

reviewsRouter.get("/package/:packageId", async (req, res) => {
  const items = await appDb.collection("reviews").find({
    packageId: req.params.packageId,
    isApproved: true,
  }).sort({ createdAt: -1 }).limit(30).toArray();
  res.json({ items });
});

reviewsRouter.post("/", authenticate, allowRoles("customer"), async (req, res) => {
  const bookingId = String(req.body.bookingId || "");
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();
  if (!bookingId || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 10 || comment.length > 1200) {
    return res.status(400).json({ message: "Provide a booking, a 1–5 star rating, and a review between 10 and 1,200 characters." });
  }

  const booking = await appDb.collection("bookings").findOne({
    _id: bookingId,
    customerId: req.user!.id,
    bookingStatus: "completed",
    paymentStatus: "paid",
  });
  if (!booking) return res.status(409).json({ message: "Only customers with a completed and paid booking can review an event." });
  const existing = await appDb.collection("reviews").findOne({ bookingId });
  if (existing) return res.status(409).json({ message: "A review has already been submitted for this booking." });

  const review = {
    _id: randomUUID(),
    bookingId,
    packageId: booking.packageId,
    packageName: booking.packageName,
    customerId: req.user!.id,
    customerName: req.user!.name,
    customerImage: req.user!.image || "",
    eventType: booking.eventType,
    rating,
    comment,
    isApproved: true,
    createdAt: new Date(),
  };
  await appDb.collection("reviews").insertOne(review);
  res.status(201).json({ review });
});
