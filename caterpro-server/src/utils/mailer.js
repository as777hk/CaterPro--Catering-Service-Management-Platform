import nodemailer from "nodemailer";
import { getDB } from "../config/db.js";

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

/**
 * Sends an email notification via Nodemailer (if SMTP configured)
 * and persists the notification log to MongoDB `email_logs` for in-app viewing.
 */
export async function sendNotificationEmail({
  to,
  recipientUserId = null,
  recipientRole = "customer",
  subject,
  eventTag = "GENERAL",
  bodyText,
  bookingId = null,
}) {
  if (!to) return null;

  let deliveryStatus = "logged_only";
  let deliveryError = null;

  try {
    const tx = getTransporter();
    if (tx) {
      await tx.sendMail({
        from: process.env.SMTP_FROM || '"CaterPro Notifications" <no-reply@caterpro.com>',
        to,
        subject,
        text: bodyText,
        html: `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #DFD7C8; border-radius: 16px; overflow: hidden; background: #FAF7F2;">
            <div style="background: #14261E; padding: 20px 24px; color: #FAF7F2;">
              <h2 style="margin: 0; font-family: Georgia, serif; font-size: 22px;">Cater<span style="color: #D4A853;">Pro</span></h2>
              <p style="margin: 4px 0 0; font-size: 12px; color: #E8D4A8;">Catering Service Management Platform</p>
            </div>
            <div style="padding: 24px; color: #14261E; line-height: 1.6; font-size: 14px;">
              <h3 style="margin-top: 0; color: #B84A1B;">${subject}</h3>
              <p style="white-space: pre-line;">${bodyText}</p>
            </div>
            <div style="background: #ECE6DA; padding: 14px 24px; font-size: 11px; color: #4F524B;">
              CaterPro • Transparent Fixed Pricing • Pay After Service Completion
            </div>
          </div>
        `,
      });
      deliveryStatus = "sent";
    }
  } catch (err) {
    deliveryStatus = "failed";
    deliveryError = err.message;
    console.warn("Email send warning:", err.message);
  }

  try {
    const db = getDB();
    const logDoc = {
      recipientEmail: String(to).toLowerCase(),
      recipientUserId: recipientUserId ? String(recipientUserId) : null,
      recipientRole,
      subject,
      eventTag,
      bodyText,
      bookingId: bookingId ? String(bookingId) : null,
      deliveryStatus,
      deliveryError,
      createdAt: new Date(),
    };
    await db.collection("email_logs").insertOne(logDoc);
    return logDoc;
  } catch (err) {
    console.warn("Failed to log email notification:", err.message);
    return null;
  }
}
