import express from "express";
import Stripe from "stripe";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";
import { toObjectId, generateTransactionId } from "../utils/helpers.js";
import { sendNotificationEmail } from "../utils/mailer.js";

const router = express.Router();

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured in environment variables.");
  }
  return new Stripe(key);
}

// POST /api/payments/initiate - Customer initiates full payment ONLY after event is Completed
router.post("/initiate", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const { bookingId } = req.body;
    const oid = toObjectId(bookingId);

    if (!oid) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await db.collection("bookings").findOne({ _id: oid, customerId: req.user.id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    // STRICT SECURITY: Payment strictly gated behind Completed status
    if (booking.bookingStatus !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Payment is only available after the catering manager marks the event as Completed.",
      });
    }

    // Prevent duplicate payments
    if (booking.paymentStatus === "paid") {
      return res.status(409).json({
        success: false,
        message: "This booking has already been paid.",
      });
    }

    const existingPaidTx = await db.collection("transactions").findOne({ bookingId: oid, status: "paid" });
    if (existingPaidTx) {
      return res.status(409).json({
        success: false,
        message: "Duplicate payment prevented. A successful transaction already exists for this booking.",
      });
    }

    const stripe = getStripe();
    const currency = (process.env.STRIPE_CURRENCY || "bdt").toLowerCase();
    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
    const transactionId = generateTransactionId();

    // Server-authoritative total amount (never trust client price)
    const serverTotal = Number(booking.totalAmount);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: Math.round(serverTotal * 100),
            product_data: {
              name: `${booking.packageSnapshot?.name || "Catering Package"} (${booking.guestCount} guests)`,
              description: `${booking.eventType} at ${booking.location}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: String(booking._id),
        transactionId,
        customerId: req.user.id,
        managerId: booking.managerId,
      },
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&booking_id=${booking._id}`,
      cancel_url: `${clientUrl}/payment/cancel?booking_id=${booking._id}`,
    });

    const txDoc = {
      transactionId,
      bookingId: booking._id,
      packageName: booking.packageSnapshot?.name || "Catering Package",
      customerId: req.user.id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      managerId: booking.managerId,
      managerName: booking.managerName || "Catering Partner",
      amount: serverTotal,
      currency: currency.toUpperCase(),
      paymentMethod: "Stripe",
      gatewaySessionId: session.id,
      status: "pending",
      paidAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection("transactions").insertOne(txDoc);

    res.json({
      success: true,
      url: session.url,
      sessionId: session.id,
      transactionId,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to initiate Stripe checkout session.",
      error: err.message,
    });
  }
});

// POST /api/payments/verify - Server-side verification of Stripe Checkout Session
router.post("/verify", verifyJWT, async (req, res) => {
  try {
    const db = getDB();
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ success: false, message: "Stripe sessionId is required." });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session || session.payment_status !== "paid") {
      await db.collection("transactions").updateOne(
        { gatewaySessionId: sessionId, status: "pending" },
        { $set: { status: "failed", updatedAt: new Date() } }
      );
      return res.status(400).json({
        success: false,
        message: "Payment has not been completed or verified by Stripe.",
      });
    }

    const bookingOid = toObjectId(session.metadata?.bookingId);
    if (!bookingOid) {
      return res.status(400).json({ success: false, message: "Missing booking metadata on payment session." });
    }

    const tx = await db.collection("transactions").findOne({ gatewaySessionId: sessionId });
    if (!tx) {
      return res.status(404).json({ success: false, message: "Transaction record not found." });
    }

    // Idempotent check
    if (tx.status === "paid") {
      return res.json({
        success: true,
        message: "Payment already verified.",
        data: tx,
      });
    }

    const paidAt = new Date();
    await Promise.all([
      db.collection("transactions").updateOne(
        { _id: tx._id },
        {
          $set: {
            status: "paid",
            paymentIntentId: session.payment_intent || null,
            paidAt,
            updatedAt: paidAt,
          },
        }
      ),
      db.collection("bookings").updateOne(
        { _id: bookingOid },
        {
          $set: {
            paymentStatus: "paid",
            paidAt,
            transactionId: tx.transactionId,
            updatedAt: paidAt,
          },
          $push: {
            statusHistory: {
              status: "paid",
              updatedAt: paidAt,
              note: `Full payment of ${tx.amount} ${tx.currency} verified via Stripe (${tx.transactionId}).`,
            },
          },
        }
      ),
    ]);

    const verifiedTx = await db.collection("transactions").findOne({ _id: tx._id });
    await sendNotificationEmail({
      to: tx.customerEmail,
      recipientUserId: tx.customerId,
      recipientRole: "customer",
      eventTag: "PAYMENT_COMPLETED",
      bookingId: tx.bookingId,
      subject: `Payment Receipt Confirmed — ${tx.transactionId}`,
      bodyText: `Hi ${tx.customerName},\n\nWe have received and verified your full Stripe payment of ${Number(tx.amount).toLocaleString()} ${tx.currency} for "${tx.packageName}".\nTransaction ID: ${tx.transactionId}\n\nThank you for celebrating with CaterPro!`,
    });

    res.json({
      success: true,
      message: "Payment verified successfully!",
      data: verifiedTx,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Payment verification failed.", error: err.message });
  }
});

export default router;
