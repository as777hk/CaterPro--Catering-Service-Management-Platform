import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET /api/emails - View automated email notifications (Admin sees all; Customer/Manager see their own)
router.get("/", verifyJWT, async (req, res) => {
  try {
    const db = getDB();
    const filter =
      req.user.role === "admin"
        ? {}
        : {
            $or: [
              { recipientUserId: req.user.id },
              { recipientEmail: String(req.user.email || "").toLowerCase() },
            ],
          };

    const logs = await db
      .collection("email_logs")
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load email notifications.", error: err.message });
  }
});

export default router;
