import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";
import { toObjectId } from "../utils/helpers.js";
import { sendNotificationEmail } from "../utils/mailer.js";

const router = express.Router();

router.use(verifyJWT, requireRole("manager"));

function sanitizeMenuItems(items) {
  if (!Array.isArray(items)) return [];
  const validFoodCats = ["Main Course", "Appetizer", "Dessert", "Beverage"];
  return items
    .filter((item) => item && String(item.name || "").trim())
    .map((item) => ({
      _id: item._id && ObjectId.isValid(item._id) ? new ObjectId(item._id) : new ObjectId(),
      name: String(item.name).trim(),
      image: String(item.image || "").trim(),
      shortDescription: String(item.shortDescription || "").trim(),
      foodCategory: validFoodCats.includes(item.foodCategory) ? item.foodCategory : "Main Course",
    }));
}

// GET /api/manager/packages - List packages owned by logged-in manager
router.get("/packages", async (req, res) => {
  try {
    const db = getDB();
    const packages = await db
      .collection("packages")
      .aggregate([
        { $match: { managerId: req.user.id, isDeleted: { $ne: true } } },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      ])
      .toArray();

    res.json({ success: true, data: packages });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch manager packages.", error: err.message });
  }
});

// POST /api/manager/packages - Create package with embedded menu items
router.post("/packages", async (req, res) => {
  try {
    const db = getDB();
    const {
      name,
      description,
      categoryId,
      images,
      image,
      pricePerPerson,
      minGuests,
      additionalInfo = "",
      menuItems = [],
      isAvailable = true,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Package name is required." });
    }
    const catOid = toObjectId(categoryId);
    if (!catOid) {
      return res.status(400).json({ success: false, message: "Valid catering category is required." });
    }
    const price = Number(pricePerPerson);
    const minG = Number(minGuests);
    if (!price || price <= 0) {
      return res.status(400).json({ success: false, message: "Price per person must be greater than 0." });
    }
    if (!Number.isInteger(minG) || minG < 1) {
      return res.status(400).json({ success: false, message: "Minimum guest count must be at least 1." });
    }

    const sanitizedMenu = sanitizeMenuItems(menuItems);
    if (sanitizedMenu.length === 0) {
      return res.status(400).json({ success: false, message: "Please add at least one menu item to the package." });
    }

    const imgList = Array.isArray(images)
      ? images.filter(Boolean)
      : image
      ? [String(image).trim()]
      : [];

    const pkgDoc = {
      managerId: req.user.id,
      categoryId: catOid,
      name: String(name).trim(),
      description: String(description || "").trim(),
      images: imgList,
      pricePerPerson: price,
      minGuests: minG,
      additionalInfo: String(additionalInfo || "").trim(),
      menuItems: sanitizedMenu,
      isAvailable: Boolean(isAvailable),
      isVisible: true,
      isFeatured: false,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("packages").insertOne(pkgDoc);
    res.status(201).json({
      success: true,
      message: "Catering package created successfully.",
      data: { _id: result.insertedId, ...pkgDoc },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to create package.", error: err.message });
  }
});

// PATCH /api/manager/packages/:id - Update own package & menu items
router.patch("/packages/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid package ID." });

    const existing = await db.collection("packages").findOne({ _id: oid, managerId: req.user.id, isDeleted: { $ne: true } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Package not found or access denied." });
    }

    const { name, description, categoryId, images, image, pricePerPerson, minGuests, additionalInfo, menuItems, isAvailable } = req.body;
    const updates = { updatedAt: new Date() };

    if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (categoryId) {
      const catOid = toObjectId(categoryId);
      if (catOid) updates.categoryId = catOid;
    }
    if (Array.isArray(images)) updates.images = images.filter(Boolean);
    else if (typeof image === "string" && image.trim()) updates.images = [image.trim()];
    if (pricePerPerson !== undefined) {
      const p = Number(pricePerPerson);
      if (p <= 0 || Number.isNaN(p)) return res.status(400).json({ success: false, message: "Invalid price per person." });
      updates.pricePerPerson = p;
    }
    if (minGuests !== undefined) {
      const g = Number(minGuests);
      if (!Number.isInteger(g) || g < 1) return res.status(400).json({ success: false, message: "Invalid minimum guests." });
      updates.minGuests = g;
    }
    if (additionalInfo !== undefined) updates.additionalInfo = String(additionalInfo).trim();
    if (Array.isArray(menuItems)) {
      const sanitized = sanitizeMenuItems(menuItems);
      if (sanitized.length === 0) {
        return res.status(400).json({ success: false, message: "Package must contain at least one menu item." });
      }
      updates.menuItems = sanitized;
    }
    if (typeof isAvailable === "boolean") updates.isAvailable = isAvailable;

    await db.collection("packages").updateOne({ _id: oid }, { $set: updates });
    const updated = await db.collection("packages").findOne({ _id: oid });

    res.json({ success: true, message: "Package updated successfully.", data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update package.", error: err.message });
  }
});

// DELETE /api/manager/packages/:id - Soft delete if historical bookings exist
router.delete("/packages/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid package ID." });

    const existing = await db.collection("packages").findOne({ _id: oid, managerId: req.user.id });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Package not found or access denied." });
    }

    const linkedBookings = await db.collection("bookings").countDocuments({ packageId: oid });
    if (linkedBookings > 0) {
      await db.collection("packages").updateOne(
        { _id: oid },
        { $set: { isDeleted: true, isAvailable: false, isVisible: false, updatedAt: new Date() } }
      );
      return res.json({
        success: true,
        message: "Package archived safely so existing booking records remain intact.",
      });
    }

    await db.collection("packages").deleteOne({ _id: oid });
    res.json({ success: true, message: "Package deleted permanently." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete package.", error: err.message });
  }
});

// GET /api/manager/bookings - Incoming booking requests for manager
router.get("/bookings", async (req, res) => {
  try {
    const db = getDB();
    const { status } = req.query;
    const filter = { managerId: req.user.id };
    if (status && status !== "all") filter.bookingStatus = status;

    const bookings = await db.collection("bookings").find(filter).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load booking requests.", error: err.message });
  }
});

// PATCH /api/manager/bookings/:id/respond - Accept or reject pending booking request
router.patch("/bookings/:id/respond", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    const { action } = req.body; // "accept" | "reject"

    if (!oid || !["accept", "reject"].includes(action)) {
      return res.status(400).json({ success: false, message: "Valid booking ID and action (accept/reject) required." });
    }

    const booking = await db.collection("bookings").findOne({ _id: oid, managerId: req.user.id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking request not found." });
    }

    if (booking.bookingStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot ${action} a booking that is already ${booking.bookingStatus}.`,
      });
    }

    const nextStatus = action === "accept" ? "confirmed" : "rejected";
    await db.collection("bookings").updateOne(
      { _id: oid },
      {
        $set: { bookingStatus: nextStatus, updatedAt: new Date() },
        $push: {
          statusHistory: {
            status: nextStatus,
            updatedAt: new Date(),
            note: action === "accept" ? "Booking accepted by Catering Manager." : "Booking rejected by Catering Manager.",
          },
        },
      }
    );

    await sendNotificationEmail({
      to: booking.customerEmail,
      recipientUserId: booking.customerId,
      recipientRole: "customer",
      eventTag: action === "accept" ? "BOOKING_CONFIRMED" : "BOOKING_REJECTED",
      bookingId: booking._id,
      subject:
        action === "accept"
          ? `Booking Confirmed! Approved Summary Ready — ${booking.packageSnapshot?.name}`
          : `Booking Request Update — ${booking.packageSnapshot?.name}`,
      bodyText:
        action === "accept"
          ? `Great news ${booking.customerName}!\n\n${booking.managerName} has confirmed your catering booking for "${booking.packageSnapshot?.name}" on ${new Date(booking.eventDate).toDateString()}.\nTotal Fixed Amount: ${Number(booking.totalAmount).toLocaleString()} BDT (no advance required).\n\nYou can now download your Approved Catering Summary / Quotation PDF from your Customer Dashboard.`
          : `Hi ${booking.customerName},\n\nUnfortunately ${booking.managerName} is unavailable for "${booking.packageSnapshot?.name}" on ${new Date(booking.eventDate).toDateString()}. Please explore other available packages on CaterPro.`,
    });

    res.json({
      success: true,
      message: action === "accept" ? "Booking confirmed! Added to Confirmed Events." : "Booking request rejected.",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update booking request.", error: err.message });
  }
});

// GET /api/manager/events - Confirmed/active/completed events sorted by closest upcoming date
router.get("/events", async (req, res) => {
  try {
    const db = getDB();
    const activeStatuses = ["confirmed", "preparation", "in_progress", "completed"];
    const events = await db
      .collection("bookings")
      .find({ managerId: req.user.id, bookingStatus: { $in: activeStatuses } })
      .sort({ eventDate: 1 })
      .toArray();

    res.json({ success: true, data: events });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load confirmed events.", error: err.message });
  }
});

// PATCH /api/manager/events/:id/status - Advance event workflow: confirmed -> preparation -> in_progress -> completed
router.patch("/events/:id/status", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    const { nextStatus } = req.body;

    const validTransitions = {
      confirmed: ["preparation"],
      preparation: ["in_progress"],
      in_progress: ["completed"],
    };

    if (!oid) return res.status(400).json({ success: false, message: "Invalid event ID." });

    const booking = await db.collection("bookings").findOne({ _id: oid, managerId: req.user.id });
    if (!booking) return res.status(404).json({ success: false, message: "Event not found." });

    const allowed = validTransitions[booking.bookingStatus] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid transition from '${booking.bookingStatus}' to '${nextStatus}'.`,
      });
    }

    const setFields = {
      bookingStatus: nextStatus,
      updatedAt: new Date(),
    };

    // Marking Completed unlocks customer payment; manager can NEVER mark as Paid manually
    if (nextStatus === "completed" && booking.paymentStatus !== "paid") {
      setFields.paymentStatus = "awaiting_payment";
    }

    await db.collection("bookings").updateOne(
      { _id: oid },
      {
        $set: setFields,
        $push: {
          statusHistory: {
            status: nextStatus,
            updatedAt: new Date(),
            note:
              nextStatus === "completed"
                ? "Event marked Completed. Payment option is now unlocked for customer."
                : `Event status moved to ${nextStatus}.`,
          },
        },
      }
    );

    if (nextStatus === "completed") {
      await sendNotificationEmail({
        to: booking.customerEmail,
        recipientUserId: booking.customerId,
        recipientRole: "customer",
        eventTag: "EVENT_COMPLETED",
        bookingId: booking._id,
        subject: `Event Completed — Payment Unlocked for ${booking.packageSnapshot?.name}`,
        bodyText: `Hi ${booking.customerName},\n\nYour event "${booking.eventType}" (${booking.packageSnapshot?.name}) has been marked Completed by ${booking.managerName}.\n\nYou can now complete the full payment of ${Number(booking.totalAmount).toLocaleString()} BDT securely via Stripe from your Customer Dashboard and leave a review.`,
      });
    }

    res.json({
      success: true,
      message:
        nextStatus === "completed"
          ? "Event marked as Completed! Customer can now complete payment."
          : `Event status updated to ${nextStatus.replace("_", " ")}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update event status.", error: err.message });
  }
});

// GET /api/manager/payments - Revenue received, successful transactions & completed bookings awaiting payment
router.get("/payments", async (req, res) => {
  try {
    const db = getDB();
    const [transactions, awaitingPayment] = await Promise.all([
      db.collection("transactions").find({ managerId: req.user.id }).sort({ createdAt: -1 }).toArray(),
      db
        .collection("bookings")
        .find({
          managerId: req.user.id,
          bookingStatus: "completed",
          paymentStatus: { $ne: "paid" },
        })
        .sort({ eventDate: -1 })
        .toArray(),
    ]);

    const totalRevenueReceived = transactions
      .filter((t) => t.status === "paid")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const successfulTransactions = transactions.filter((t) => t.status === "paid").length;
    const pendingPaymentAmount = awaitingPayment.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    res.json({
      success: true,
      data: {
        totalRevenueReceived,
        successfulTransactions,
        pendingPaymentAmount,
        transactions,
        awaitingPayment,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load manager payment data.", error: err.message });
  }
});

export default router;
