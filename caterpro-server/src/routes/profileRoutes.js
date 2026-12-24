import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { buildUserIdFilter, normalizeUser } from "../utils/helpers.js";

const router = express.Router();

// GET /api/profile
router.get("/", verifyJWT, async (req, res) => {
  res.json({ success: true, data: req.user });
});

// PATCH /api/profile
router.patch("/", verifyJWT, async (req, res) => {
  try {
    const db = getDB();
    const { name, image, phone, address, businessProfile } = req.body;

    const updates = { updatedAt: new Date() };
    if (typeof name === "string" && name.trim().length >= 2) updates.name = name.trim();
    if (typeof image === "string") updates.image = image.trim();
    if (typeof phone === "string") updates.phone = phone.trim();
    if (typeof address === "string") updates.address = address.trim();

    if (req.user.role === "manager" && businessProfile && typeof businessProfile === "object") {
      updates.businessProfile = {
        businessName: String(businessProfile.businessName || "").trim(),
        description: String(businessProfile.description || "").trim(),
        contactNumber: String(businessProfile.contactNumber || "").trim(),
        address: String(businessProfile.address || "").trim(),
        businessImage: String(businessProfile.businessImage || "").trim(),
      };
    }

    await db.collection("user").updateOne(buildUserIdFilter(req.user.id), { $set: updates });
    const updated = await db.collection("user").findOne(buildUserIdFilter(req.user.id));

    res.json({
      success: true,
      message: "Profile updated successfully.",
      data: normalizeUser(updated),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update profile.", error: err.message });
  }
});

export default router;
