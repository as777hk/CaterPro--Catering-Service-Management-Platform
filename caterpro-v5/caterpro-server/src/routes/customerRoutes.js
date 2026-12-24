import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";
import { toObjectId, isFutureDate, buildUserIdFilter } from "../utils/helpers.js";
import { sendNotificationEmail } from "../utils/mailer.js";

const router = express.Router();

// POST /api/bookings - Customer submits booking request (server-side price calculation)
router.post("/bookings", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const { packageId, eventType, eventDate, location, guestCount, specialInstructions = "" } = req.body;

    const pkgOid = toObjectId(packageId);
    if (!pkgOid) {
      return res.status(400).json({ success: false, message: "Valid packageId is required." });
    }

    const pkg = await db.collection("packages").findOne({
      _id: pkgOid,
      isDeleted: { $ne: true },
      isVisible: { $ne: false },
      isAvailable: { $ne: false },
    });

    if (!pkg) {
      return res.status(404).json({ success: false, message: "Selected catering package is not available." });
    }

    if (!eventType || !String(eventType).trim()) {
      return res.status(400).json({ success: false, message: "Event type is required." });
    }

    if (!isFutureDate(eventDate)) {
      return res.status(400).json({ success: false, message: "Event date must be today or a future date." });
    }

    if (!location || !String(location).trim()) {
      return res.status(400).json({ success: false, message: "Event location is required." });
    }

    const guests = Number(guestCount);
    if (!Number.isInteger(guests) || guests < pkg.minGuests) {
      return res.status(400).json({
        success: false,
        message: `Guest count must be a whole number of at least ${pkg.minGuests} guests for this package.`,
      });
    }

    const [category, managerDoc] = await Promise.all([
      pkg.categoryId ? db.collection("categories").findOne({ _id: pkg.categoryId }) : null,
      db.collection("user").findOne(buildUserIdFilter(pkg.managerId)),
    ]);

    // STRICT SECURITY: Compute total amount exclusively on backend from DB pricePerPerson
    const totalAmount = Number(pkg.pricePerPerson) * guests;

    const bookingDoc = {
      customerId: req.user.id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: req.user.phone || "",
      managerId: String(pkg.managerId),
      managerName: managerDoc?.businessProfile?.businessName || managerDoc?.name || "Catering Partner",
      packageId: pkg._id,
      packageSnapshot: {
        name: pkg.name,
        categoryName: category?.name || "Catering",
        pricePerPerson: Number(pkg.pricePerPerson),
        minGuests: Number(pkg.minGuests),
        image: pkg.images?.[0] || "",
        menuItems: pkg.menuItems || [],
      },
      eventType: String(eventType).trim(),
      eventDate: new Date(eventDate),
      location: String(location).trim(),
      guestCount: guests,
      specialInstructions: String(specialInstructions || "").trim(),
      totalAmount,
      bookingStatus: "pending",
      paymentStatus: "unpaid",
      isReported: false,
      adminNote: "",
      statusHistory: [
        {
          status: "pending",
          updatedAt: new Date(),
          note: "Booking request submitted by customer.",
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("bookings").insertOne(bookingDoc);

    // Send automated email notifications to customer & catering manager
    const dateStr = new Date(eventDate).toDateString();
    await Promise.all([
      sendNotificationEmail({
        to: req.user.email,
        recipientUserId: req.user.id,
        recipientRole: "customer",
        eventTag: "BOOKING_SUBMITTED",
        bookingId: result.insertedId,
        subject: `Booking Request Received: ${pkg.name}`,
        bodyText: `Hi ${req.user.name},\n\nYour catering booking request for "${pkg.name}" (${guests} guests on ${dateStr} at ${bookingDoc.location}) has been submitted.\nTotal Fixed Amount: ${totalAmount.toLocaleString()} BDT (Pay After Service Completion).\n\nWe will notify you as soon as ${bookingDoc.managerName} reviews your request.`,
      }),
      managerDoc?.email
        ? sendNotificationEmail({
            to: managerDoc.email,
            recipientUserId: String(pkg.managerId),
            recipientRole: "manager",
            eventTag: "NEW_BOOKING_REQUEST",
            bookingId: result.insertedId,
            subject: `New Catering Request from ${req.user.name}`,
            bodyText: `Hello ${bookingDoc.managerName},\n\nYou have a new booking request for "${pkg.name}" (${bookingDoc.eventType}) on ${dateStr} for ${guests} guests.\nTotal Amount: ${totalAmount.toLocaleString()} BDT.\n\nLog into your Manager Dashboard to accept or reject this request.`,
          })
        : Promise.resolve(),
    ]);

    res.status(201).json({
      success: true,
      message: "Booking request submitted successfully! Awaiting manager confirmation.",
      data: { _id: result.insertedId, ...bookingDoc },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to create booking.", error: err.message });
  }
});

// GET /api/bookings/my - All bookings + payment history for logged-in customer
router.get("/bookings/my", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const [bookings, transactions] = await Promise.all([
      db.collection("bookings").find({ customerId: req.user.id }).sort({ createdAt: -1 }).toArray(),
      db.collection("transactions").find({ customerId: req.user.id }).sort({ createdAt: -1 }).toArray(),
    ]);
    res.json({ success: true, data: bookings, transactions });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load your bookings.", error: err.message });
  }
});

// GET /api/bookings/:id - Single booking details (strict ownership check)
router.get("/bookings/:id", verifyJWT, async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }

    const booking = await db.collection("bookings").findOne({ _id: oid });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    const isOwner = booking.customerId === req.user.id;
    const isManager = booking.managerId === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isManager && !isAdmin) {
      return res.status(403).json({ success: false, message: "Access denied to this booking." });
    }

    const [transaction, review] = await Promise.all([
      db.collection("transactions").findOne({ bookingId: oid }, { sort: { createdAt: -1 } }),
      db.collection("reviews").findOne({ bookingId: oid }),
    ]);

    res.json({
      success: true,
      data: {
        ...booking,
        transaction,
        review,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load booking details.", error: err.message });
  }
});

// PATCH /api/bookings/:id/cancel - Customer cancels only while status is pending
router.patch("/bookings/:id/cancel", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }

    const booking = await db.collection("bookings").findOne({ _id: oid, customerId: req.user.id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.bookingStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending booking requests can be cancelled. Approved bookings cannot be cancelled.",
      });
    }

    await db.collection("bookings").updateOne(
      { _id: oid },
      {
        $set: { bookingStatus: "cancelled", updatedAt: new Date() },
        $push: {
          statusHistory: {
            status: "cancelled",
            updatedAt: new Date(),
            note: "Cancelled by customer.",
          },
        },
      }
    );

    res.json({ success: true, message: "Booking request cancelled successfully." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to cancel booking.", error: err.message });
  }
});

// POST /api/reviews - Customer submits a review for a completed catering service
router.post("/reviews", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const { bookingId, rating, comment } = req.body;
    const oid = toObjectId(bookingId);

    if (!oid) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await db.collection("bookings").findOne({ _id: oid, customerId: req.user.id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.bookingStatus !== "completed") {
      return res.status(400).json({
        success: false,
        message: "You can submit a review only after the event is completed.",
      });
    }

    const existing = await db.collection("reviews").findOne({ bookingId: oid });
    if (existing) {
      return res.status(409).json({ success: false, message: "You have already reviewed this booking." });
    }

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
    }

    const reviewDoc = {
      bookingId: oid,
      packageId: booking.packageId,
      packageName: booking.packageSnapshot?.name || "Catering Package",
      customerId: req.user.id,
      customerName: req.user.name,
      customerImage: req.user.image || "",
      eventType: booking.eventType,
      rating: numRating,
      comment: String(comment || "").trim(),
      createdAt: new Date(),
    };

    const result = await db.collection("reviews").insertOne(reviewDoc);
    res.status(201).json({
      success: true,
      message: "Thank you for sharing your review!",
      data: { _id: result.insertedId, ...reviewDoc },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to submit review.", error: err.message });
  }
});

export default router;
