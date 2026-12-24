import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";
import { toObjectId, buildUserIdFilter, normalizeUser, slugify } from "../utils/helpers.js";

const router = express.Router();

router.use(verifyJWT, requireRole("admin"));

// ================= MANAGERS =================
// GET /api/admin/managers - View all managers with aggregated package & booking counts
router.get("/managers", async (req, res) => {
  try {
    const db = getDB();
    const managerDocs = await db.collection("user").find({ role: "manager" }).sort({ createdAt: -1 }).toArray();
    const managers = managerDocs.map(normalizeUser);

    const [pkgCounts, bookingCounts] = await Promise.all([
      db
        .collection("packages")
        .aggregate([
          { $match: { isDeleted: { $ne: true } } },
          { $group: { _id: "$managerId", count: { $sum: 1 } } },
        ])
        .toArray(),
      db
        .collection("bookings")
        .aggregate([
          {
            $group: {
              _id: "$managerId",
              totalBookings: { $sum: 1 },
              totalRevenue: {
                $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
              },
            },
          },
        ])
        .toArray(),
    ]);

    const pkgMap = Object.fromEntries(pkgCounts.map((p) => [p._id, p.count]));
    const bookingMap = Object.fromEntries(bookingCounts.map((b) => [b._id, b]));

    const enriched = managers.map((m) => ({
      ...m,
      packageCount: pkgMap[m.id] || 0,
      bookingCount: bookingMap[m.id]?.totalBookings || 0,
      totalRevenue: bookingMap[m.id]?.totalRevenue || 0,
    }));

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load managers.", error: err.message });
  }
});

// GET /api/admin/managers/:id/details - View packages and bookings associated with a manager
router.get("/managers/:id/details", async (req, res) => {
  try {
    const db = getDB();
    const managerDoc = await db.collection("user").findOne(buildUserIdFilter(req.params.id));
    if (!managerDoc) return res.status(404).json({ success: false, message: "Manager not found." });

    const manager = normalizeUser(managerDoc);
    const [packages, bookings] = await Promise.all([
      db.collection("packages").find({ managerId: manager.id, isDeleted: { $ne: true } }).toArray(),
      db.collection("bookings").find({ managerId: manager.id }).sort({ createdAt: -1 }).toArray(),
    ]);

    res.json({ success: true, data: { manager, packages, bookings } });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load manager details.", error: err.message });
  }
});

// PATCH /api/admin/managers/:id/status - Activate or deactivate a manager
router.patch("/managers/:id/status", async (req, res) => {
  try {
    const db = getDB();
    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive boolean is required." });
    }

    await db.collection("user").updateOne(buildUserIdFilter(req.params.id), {
      $set: { isActive, updatedAt: new Date() },
    });

    res.json({
      success: true,
      message: isActive ? "Manager account activated." : "Manager account deactivated.",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update manager status.", error: err.message });
  }
});

// ================= CUSTOMERS & ROLES =================
// GET /api/admin/customers - List & search customers by name or email
router.get("/customers", async (req, res) => {
  try {
    const db = getDB();
    const { search = "", role = "customer" } = req.query;
    const filter = {};
    if (role && role !== "all") filter.role = role;

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const users = await db.collection("user").find(filter).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, data: users.map(normalizeUser) });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch customers.", error: err.message });
  }
});

// PATCH /api/admin/users/:id/role - Change role (customer | manager | admin)
router.patch("/users/:id/role", async (req, res) => {
  try {
    const db = getDB();
    const { role } = req.body;
    if (!["customer", "manager", "admin"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role specified." });
    }

    if (req.params.id === req.user.id && role !== "admin") {
      return res.status(400).json({ success: false, message: "You cannot demote your own Admin account." });
    }

    const target = await db.collection("user").findOne(buildUserIdFilter(req.params.id));
    if (!target) return res.status(404).json({ success: false, message: "User not found." });

    const updates = { role, updatedAt: new Date() };
    if (role === "manager" && !target.businessProfile) {
      updates.businessProfile = {
        businessName: `${target.name} Catering`,
        description: "Professional catering service partner on CaterPro.",
        contactNumber: target.phone || "",
        address: target.address || "",
        businessImage: target.image || "",
      };
    }

    await db.collection("user").updateOne(buildUserIdFilter(req.params.id), { $set: updates });
    res.json({ success: true, message: `User role updated to ${role}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update user role.", error: err.message });
  }
});

// ================= PACKAGES =================
// GET /api/admin/packages - Platform-wide package search/filter
router.get("/packages", async (req, res) => {
  try {
    const db = getDB();
    const { search = "", category = "" } = req.query;
    const filter = { isDeleted: { $ne: true } };

    if (search.trim()) filter.name = { $regex: search.trim(), $options: "i" };
    if (category && category !== "all") {
      const catOid = toObjectId(category);
      if (catOid) filter.categoryId = catOid;
    }

    const packages = await db
      .collection("packages")
      .aggregate([
        { $match: filter },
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
    res.status(500).json({ success: false, message: "Failed to load platform packages.", error: err.message });
  }
});

// PATCH /api/admin/packages/:id - Update info, visibility, or featured flag
router.patch("/packages/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid package ID." });

    const { name, description, pricePerPerson, minGuests, isVisible, isFeatured, isAvailable } = req.body;
    const updates = { updatedAt: new Date() };

    if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (pricePerPerson !== undefined && Number(pricePerPerson) > 0) updates.pricePerPerson = Number(pricePerPerson);
    if (minGuests !== undefined && Number(minGuests) >= 1) updates.minGuests = Number(minGuests);
    if (typeof isVisible === "boolean") updates.isVisible = isVisible;
    if (typeof isFeatured === "boolean") updates.isFeatured = isFeatured;
    if (typeof isAvailable === "boolean") updates.isAvailable = isAvailable;

    await db.collection("packages").updateOne({ _id: oid }, { $set: updates });
    res.json({ success: true, message: "Package updated by admin." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update package.", error: err.message });
  }
});

// DELETE /api/admin/packages/:id - Remove inappropriate package (soft-delete if booked)
router.delete("/packages/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid package ID." });

    const linked = await db.collection("bookings").countDocuments({ packageId: oid });
    if (linked > 0) {
      await db.collection("packages").updateOne(
        { _id: oid },
        { $set: { isDeleted: true, isVisible: false, isAvailable: false, updatedAt: new Date() } }
      );
    } else {
      await db.collection("packages").deleteOne({ _id: oid });
    }

    res.json({ success: true, message: "Package removed from platform." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to remove package.", error: err.message });
  }
});

// ================= CATEGORIES CRUD =================
router.post("/categories", async (req, res) => {
  try {
    const db = getDB();
    const { name, description = "", iconOrImage = "" } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Category name is required." });
    }

    const doc = {
      name: String(name).trim(),
      slug: slugify(name),
      description: String(description).trim(),
      iconOrImage: String(iconOrImage).trim(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("categories").insertOne(doc);
    res.status(201).json({ success: true, message: "Category created.", data: { _id: result.insertedId, ...doc } });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "A category with this name already exists." });
    }
    res.status(500).json({ success: false, message: "Failed to create category.", error: err.message });
  }
});

router.patch("/categories/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid category ID." });

    const { name, description, iconOrImage } = req.body;
    const updates = { updatedAt: new Date() };
    if (name && String(name).trim()) {
      updates.name = String(name).trim();
      updates.slug = slugify(name);
    }
    if (description !== undefined) updates.description = String(description).trim();
    if (iconOrImage !== undefined) updates.iconOrImage = String(iconOrImage).trim();

    await db.collection("categories").updateOne({ _id: oid }, { $set: updates });
    res.json({ success: true, message: "Category updated." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update category.", error: err.message });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid category ID." });

    const inUse = await db.collection("packages").countDocuments({ categoryId: oid, isDeleted: { $ne: true } });
    if (inUse > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category while ${inUse} active package(s) use it.`,
      });
    }

    await db.collection("categories").deleteOne({ _id: oid });
    res.json({ success: true, message: "Category deleted." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete category.", error: err.message });
  }
});

// ================= ALL BOOKINGS =================
router.get("/bookings", async (req, res) => {
  try {
    const db = getDB();
    const { search = "", managerId = "", bookingStatus = "", paymentStatus = "", eventDate = "" } = req.query;
    const filter = {};

    if (search.trim()) filter.customerName = { $regex: search.trim(), $options: "i" };
    if (managerId && managerId !== "all") filter.managerId = managerId;
    if (bookingStatus && bookingStatus !== "all") filter.bookingStatus = bookingStatus;
    if (paymentStatus && paymentStatus !== "all") filter.paymentStatus = paymentStatus;
    if (eventDate) {
      const start = new Date(eventDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(eventDate);
      end.setHours(23, 59, 59, 999);
      filter.eventDate = { $gte: start, $lte: end };
    }

    const bookings = await db.collection("bookings").find(filter).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch bookings.", error: err.message });
  }
});

router.patch("/bookings/:id/flag", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) return res.status(400).json({ success: false, message: "Invalid booking ID." });

    const { isReported, adminNote, bookingStatus } = req.body;
    const updates = { updatedAt: new Date() };
    if (typeof isReported === "boolean") updates.isReported = isReported;
    if (typeof adminNote === "string") updates.adminNote = adminNote.trim();
    if (bookingStatus === "cancelled") updates.bookingStatus = "cancelled";

    await db.collection("bookings").updateOne({ _id: oid }, { $set: updates });
    res.json({ success: true, message: "Booking moderation status updated." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update booking moderation.", error: err.message });
  }
});

// ================= TRANSACTIONS =================
router.get("/transactions", async (req, res) => {
  try {
    const db = getDB();
    const { status = "" } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;

    const [transactions, awaitingPayment] = await Promise.all([
      db.collection("transactions").find(filter).sort({ createdAt: -1 }).toArray(),
      db
        .collection("bookings")
        .find({ bookingStatus: "completed", paymentStatus: { $ne: "paid" } })
        .sort({ eventDate: -1 })
        .toArray(),
    ]);

    const totalPlatformRevenue = transactions
      .filter((t) => t.status === "paid")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    res.json({
      success: true,
      data: {
        totalPlatformRevenue,
        transactions,
        awaitingPayment,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load transactions.", error: err.message });
  }
});

export default router;
