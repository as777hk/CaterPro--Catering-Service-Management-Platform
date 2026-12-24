import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";
import { toObjectId } from "../utils/helpers.js";

const router = express.Router();

router.use(verifyJWT, requireRole("customer"));

// GET /api/wishlist/ids - Lightweight array of saved package IDs
router.get("/ids", async (req, res) => {
  try {
    const db = getDB();
    const items = await db
      .collection("wishlists")
      .find({ customerId: req.user.id }, { projection: { packageId: 1 } })
      .toArray();
    res.json({ success: true, data: items.map((i) => String(i.packageId)) });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load wishlist IDs.", error: err.message });
  }
});

// GET /api/wishlist - Full saved packages list with category details
router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const items = await db
      .collection("wishlists")
      .aggregate([
        { $match: { customerId: req.user.id } },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "packages",
            localField: "packageId",
            foreignField: "_id",
            as: "pkg",
          },
        },
        { $unwind: "$pkg" },
        { $match: { "pkg.isDeleted": { $ne: true }, "pkg.isVisible": { $ne: false } } },
        {
          $lookup: {
            from: "categories",
            localField: "pkg.categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $replaceRoot: {
            newRoot: {
              $mergeObjects: ["$pkg", { category: "$category", wishlistedAt: "$createdAt" }],
            },
          },
        },
      ])
      .toArray();

    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch wishlist.", error: err.message });
  }
});

// POST /api/wishlist/toggle - Add or remove package from customer's wishlist
router.post("/toggle", async (req, res) => {
  try {
    const db = getDB();
    const { packageId } = req.body;
    const pkgOid = toObjectId(packageId);
    if (!pkgOid) {
      return res.status(400).json({ success: false, message: "Valid packageId is required." });
    }

    const pkg = await db.collection("packages").findOne({ _id: pkgOid, isDeleted: { $ne: true } });
    if (!pkg) {
      return res.status(404).json({ success: false, message: "Catering package not found." });
    }

    const existing = await db.collection("wishlists").findOne({
      customerId: req.user.id,
      packageId: pkgOid,
    });

    if (existing) {
      await db.collection("wishlists").deleteOne({ _id: existing._id });
      return res.json({
        success: true,
        saved: false,
        message: "Removed from your wishlist.",
      });
    }

    await db.collection("wishlists").insertOne({
      customerId: req.user.id,
      packageId: pkgOid,
      createdAt: new Date(),
    });

    res.status(201).json({
      success: true,
      saved: true,
      message: "Saved to your wishlist!",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update wishlist.", error: err.message });
  }
});

// DELETE /api/wishlist/:packageId
router.delete("/:packageId", async (req, res) => {
  try {
    const db = getDB();
    const pkgOid = toObjectId(req.params.packageId);
    if (!pkgOid) {
      return res.status(400).json({ success: false, message: "Invalid package ID." });
    }
    await db.collection("wishlists").deleteOne({ customerId: req.user.id, packageId: pkgOid });
    res.json({ success: true, message: "Removed from wishlist." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to remove item.", error: err.message });
  }
});

export default router;
