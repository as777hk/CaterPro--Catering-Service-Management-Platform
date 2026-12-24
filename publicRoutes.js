import express from "express";
import { getDB } from "../config/db.js";
import { toObjectId, buildUserIdFilter, normalizeUser } from "../utils/helpers.js";

const router = express.Router();

// GET /api/categories - Public list of catering categories
router.get("/categories", async (req, res) => {
  try {
    const db = getDB();
    const categories = await db.collection("categories").find({}).sort({ name: 1 }).toArray();
    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load categories.", error: err.message });
  }
});

// GET /api/packages/featured - Dynamic featured packages for Home Page
router.get("/packages/featured", async (req, res) => {
  try {
    const db = getDB();
    const limit = Math.min(Number(req.query.limit) || 6, 12);

    const packages = await db
      .collection("packages")
      .aggregate([
        { $match: { isDeleted: { $ne: true }, isVisible: { $ne: false }, isAvailable: { $ne: false } } },
        { $sort: { isFeatured: -1, createdAt: -1 } },
        { $limit: limit },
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
    res.status(500).json({ success: false, message: "Failed to load featured packages.", error: err.message });
  }
});

// GET /api/packages - Challenge 1: Backend Search, Category Filter, Price Range, Sort, Pagination
router.get("/packages", async (req, res) => {
  try {
    const db = getDB();
    const {
      search = "",
      category = "",
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 9,
    } = req.query;

    const filter = {
      isDeleted: { $ne: true },
      isVisible: { $ne: false },
    };

    if (search.trim()) {
      filter.name = { $regex: search.trim(), $options: "i" };
    }

    if (category && category !== "all") {
      const catOid = toObjectId(category);
      if (catOid) {
        filter.categoryId = catOid;
      } else {
        const matchedCat = await db.collection("categories").findOne({
          $or: [{ slug: category }, { name: { $regex: `^${category}$`, $options: "i" } }],
        });
        if (matchedCat) {
          filter.categoryId = matchedCat._id;
        } else {
          return res.json({
            success: true,
            data: [],
            pagination: { total: 0, page: 1, limit: Number(limit), totalPages: 0 },
          });
        }
      }
    }

    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (!Number.isNaN(min) && min >= 0) {
        filter.pricePerPerson = { ...(filter.pricePerPerson || {}), $gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (!Number.isNaN(max) && max >= 0) {
        filter.pricePerPerson = { ...(filter.pricePerPerson || {}), $lte: max };
      }
    }

    let sortStage = { createdAt: -1 };
    if (sort === "price_asc") sortStage = { pricePerPerson: 1 };
    else if (sort === "price_desc") sortStage = { pricePerPerson: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(24, Math.max(1, Number(limit) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [total, packages] = await Promise.all([
      db.collection("packages").countDocuments(filter),
      db
        .collection("packages")
        .aggregate([
          { $match: filter },
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limitNum },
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
        .toArray(),
    ]);

    res.json({
      success: true,
      data: packages,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to query packages.", error: err.message });
  }
});

// GET /api/packages/:id - Complete package details including menu items & manager info
router.get("/packages/:id", async (req, res) => {
  try {
    const db = getDB();
    const oid = toObjectId(req.params.id);
    if (!oid) {
      return res.status(400).json({ success: false, message: "Invalid package ID." });
    }

    const pkg = await db.collection("packages").findOne({ _id: oid, isDeleted: { $ne: true } });
    if (!pkg) {
      return res.status(404).json({ success: false, message: "Catering package not found." });
    }

    const [category, managerDoc, reviews] = await Promise.all([
      pkg.categoryId ? db.collection("categories").findOne({ _id: pkg.categoryId }) : null,
      db.collection("user").findOne(buildUserIdFilter(pkg.managerId)),
      db.collection("reviews").find({ packageId: oid }).sort({ createdAt: -1 }).limit(10).toArray(),
    ]);

    const manager = managerDoc
      ? {
          id: normalizeUser(managerDoc).id,
          name: managerDoc.name,
          image: managerDoc.image || "",
          businessProfile: managerDoc.businessProfile || {
            businessName: managerDoc.name,
            description: "Verified CaterPro Partner",
            contactNumber: managerDoc.phone || "",
            address: managerDoc.address || "",
            businessImage: managerDoc.image || "",
          },
        }
      : null;

    res.json({
      success: true,
      data: {
        ...pkg,
        category,
        manager,
        reviews,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load package details.", error: err.message });
  }
});

// GET /api/reviews/public - Dynamic customer testimonials for Home Page
router.get("/reviews/public", async (req, res) => {
  try {
    const db = getDB();
    const reviews = await db
      .collection("reviews")
      .find({})
      .sort({ rating: -1, createdAt: -1 })
      .limit(6)
      .toArray();
    res.json({ success: true, data: reviews });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load testimonials.", error: err.message });
  }
});

export default router;
