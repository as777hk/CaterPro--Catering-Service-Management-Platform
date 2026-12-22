import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import { randomUUID } from "node:crypto";
import { appDb } from "../config/database.js";
import { env } from "../config/env.js";
import { authenticate, allowRoles } from "../middleware/authenticate.js";

export const paymentsRouter = Router();
const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;

function requireStripe(res: Response): Stripe | null {
  if (!stripe) {
    res.status(503).json({ message: "Stripe is not configured. Add STRIPE_SECRET_KEY to the server environment." });
    return null;
  }
  return stripe;
}

async function releasePendingAttempt(bookingId: string, transactionId?: string) {
  await appDb.collection("bookings").updateOne(
    { _id: bookingId, bookingStatus: "completed", paymentStatus: "awaiting_payment" },
    { $set: { paymentStatus: "unpaid", updatedAt: new Date() } },
  );
  if (transactionId) {
    await appDb.collection("transactions").updateOne(
      { transactionId, status: "pending" },
      { $set: { status: "failed", updatedAt: new Date() } },
    );
  }
}

async function finalizePaidSession(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") {
    throw new Error("Stripe has not confirmed that this Checkout Session is paid.");
  }
  const bookingId = String(session.metadata?.bookingId || "");
  const customerId = String(session.metadata?.customerId || "");
  if (!bookingId || !customerId) throw new Error("Stripe session is missing booking metadata.");

  const booking = await appDb.collection("bookings").findOne({ _id: bookingId });
  if (!booking) throw new Error("The booking associated with this payment was not found.");
  if (booking.bookingStatus !== "completed") {
    throw new Error("Payment cannot be finalized before the catering service is completed.");
  }
  if (booking.customerId !== customerId) throw new Error("Payment customer does not match the booking owner.");

  const currency = env.STRIPE_CURRENCY.toLowerCase();
  const expectedMinor = Math.round(Number(booking.totalAmount) * 100);
  if (session.currency?.toLowerCase() !== currency || Number(session.amount_total) !== expectedMinor) {
    throw new Error("Stripe amount or currency does not match the server-calculated booking total.");
  }
  if (session.status !== "complete") throw new Error("Stripe Checkout Session is not complete.");

  const existingPaid = await appDb.collection("transactions").findOne({
    bookingId,
    status: "paid",
  });
  if (existingPaid) {
    if (existingPaid.sessionId !== session.id) {
      throw new Error("A paid transaction already exists for this booking.");
    }
    return existingPaid;
  }

  const transaction = await appDb.collection("transactions").findOne({
    bookingId,
    sessionId: session.id,
  });
  if (!transaction) throw new Error("The pending CaterPro transaction was not found.");

  // The partial unique index on { bookingId: 1 } for status=paid is the
  // final concurrency guard: a booking can never have two paid transactions.
  await appDb.collection("transactions").updateOne(
    { _id: transaction._id, bookingId, status: "pending" },
    {
      $set: {
        status: "paid",
        paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
        paidAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );
  await appDb.collection("bookings").updateOne(
    { _id: bookingId, customerId, bookingStatus: "completed", paymentStatus: { $ne: "paid" } },
    {
      $set: {
        paymentStatus: "paid",
        transactionId: transaction.transactionId,
        paidAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );
  return { ...transaction, status: "paid" };
}

async function initiateCheckout(req: Request, res: Response) {
  const stripeClient = requireStripe(res);
  if (!stripeClient) return;

  const bookingId = String(req.body.bookingId || req.params.bookingId || "");
  if (!bookingId) return res.status(400).json({ message: "A booking ID is required." });

  const booking = await appDb.collection("bookings").findOne({
    _id: bookingId,
    customerId: req.user!.id,
  });
  if (!booking) return res.status(404).json({ message: "Booking not found." });
  if (booking.bookingStatus !== "completed") {
    return res.status(409).json({ message: "Stripe Checkout is available only after the catering booking is completed." });
  }
  if (booking.paymentStatus === "paid") {
    return res.status(409).json({ message: "This booking has already been paid." });
  }
  const amount = Number(booking.totalAmount);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({ message: "The server-calculated booking amount is invalid." });
  }

  const pending = await appDb.collection("transactions").findOne({ bookingId, status: "pending" });
  if (pending?.sessionId) {
    try {
      const existingSession = await stripeClient.checkout.sessions.retrieve(String(pending.sessionId));
      if (existingSession.status === "open" && existingSession.url) {
        return res.json({ checkoutUrl: existingSession.url, sessionId: existingSession.id });
      }
      if (existingSession.payment_status === "paid") {
        await finalizePaidSession(existingSession);
        return res.status(409).json({ message: "This booking has already been paid." });
      }
      if (existingSession.status === "expired") {
        await releasePendingAttempt(bookingId, pending.transactionId);
      }
    } catch (error) {
      if ((error as any)?.type !== "StripeInvalidRequestError") throw error;
    }
  }

  const lock = await appDb.collection("bookings").updateOne(
    { _id: bookingId, customerId: req.user!.id, bookingStatus: "completed", paymentStatus: "unpaid" },
    { $set: { paymentStatus: "awaiting_payment", updatedAt: new Date() } },
  );
  if (!lock.modifiedCount && booking.paymentStatus !== "awaiting_payment") {
    return res.status(409).json({ message: "A payment attempt is already active or this booking is not payable." });
  }

  const transactionId = `CPTX-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;
  const transaction = {
    _id: randomUUID(),
    transactionId,
    bookingId,
    packageName: booking.packageName,
    customerId: booking.customerId,
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    managerId: booking.managerId,
    managerName: booking.managerName,
    amount,
    currency: env.STRIPE_CURRENCY,
    paymentMethod: "Stripe Checkout",
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    await appDb.collection("transactions").insertOne(transaction);
    const session = await stripeClient.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: booking.customerEmail,
        client_reference_id: bookingId,
        line_items: [{
          price_data: {
            currency: env.STRIPE_CURRENCY,
            unit_amount: Math.round(amount * 100),
            product_data: {
              name: booking.packageName,
              description: `Catering service for ${booking.guestCount} guests — ${booking.eventType}`,
            },
          },
          quantity: 1,
        }],
        metadata: {
          bookingId,
          transactionId,
          customerId: booking.customerId,
          managerId: booking.managerId,
        },
        success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.CLIENT_URL}/payment/cancel?booking_id=${encodeURIComponent(bookingId)}`,
      },
      { idempotencyKey: `caterpro-checkout-${transactionId}` },
    );

    await appDb.collection("transactions").updateOne(
      { transactionId },
      { $set: { sessionId: session.id, checkoutUrl: session.url, updatedAt: new Date() } },
    );
    await appDb.collection("bookings").updateOne(
      { _id: bookingId, customerId: req.user!.id, bookingStatus: "completed", paymentStatus: "awaiting_payment" },
      { $set: { paymentStatus: "awaiting_payment", updatedAt: new Date() } },
    );
    return res.status(201).json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (error: any) {
    await appDb.collection("transactions").updateOne(
      { transactionId },
      { $set: { status: "failed", failureReason: String(error?.message || "Stripe Checkout could not be created"), updatedAt: new Date() } },
    );
    await releasePendingAttempt(bookingId);
    return res.status(502).json({ message: error?.message || "Stripe Checkout could not be started." });
  }
}

paymentsRouter.post("/initiate", authenticate, allowRoles("customer"), initiateCheckout);
paymentsRouter.post("/:bookingId/checkout", authenticate, allowRoles("customer"), initiateCheckout);

paymentsRouter.post("/verify", authenticate, allowRoles("customer"), async (req, res) => {
  const stripeClient = requireStripe(res);
  if (!stripeClient) return;
  const sessionId = String(req.body.sessionId || req.body.session_id || "");
  if (!sessionId) return res.status(400).json({ message: "A Stripe Checkout Session ID is required." });

  const session = await stripeClient.checkout.sessions.retrieve(sessionId);
  const bookingId = String(session.metadata?.bookingId || "");
  if (!bookingId) return res.status(400).json({ message: "The Stripe session has no CaterPro booking reference." });
  const booking = await appDb.collection("bookings").findOne({ _id: bookingId, customerId: req.user!.id });
  if (!booking) return res.status(404).json({ message: "The associated booking was not found for this customer." });

  if (session.payment_status === "paid") {
    await finalizePaidSession(session);
    return res.json({ verified: true, paymentStatus: "paid", bookingId });
  }
  return res.status(409).json({ verified: false, paymentStatus: booking.paymentStatus, message: "Stripe has not confirmed payment for this session." });
});

paymentsRouter.post("/webhook", async (req, res) => {
  const stripeClient = requireStripe(res);
  if (!stripeClient) return;
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ message: "STRIPE_WEBHOOK_SECRET is not configured." });
  }
  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
    return res.status(400).json({ message: "Invalid Stripe webhook payload or signature." });
  }

  let event: Stripe.Event;
  try {
    event = stripeClient.webhooks.constructEvent(req.body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.status(400).json({ message: "Stripe webhook signature verification failed." });
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === "paid") await finalizePaidSession(session);
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = String(session.metadata?.bookingId || "");
      const transactionId = String(session.metadata?.transactionId || "");
      if (bookingId) await releasePendingAttempt(bookingId, transactionId);
    }
    return res.json({ received: true });
  } catch (error: any) {
    return res.status(409).json({ message: error?.message || "Stripe event could not be applied." });
  }
});

paymentsRouter.get("/mine", authenticate, allowRoles("customer"), async (req, res) => {
  const items = await appDb.collection("transactions").find({ customerId: req.user!.id }).sort({ createdAt: -1 }).limit(100).toArray();
  res.json({ items });
});
