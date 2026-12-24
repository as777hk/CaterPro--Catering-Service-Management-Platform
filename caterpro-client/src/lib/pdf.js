"use client";

import { jsPDF } from "jspdf";
import { formatBDT, formatDate } from "./format";

export function downloadApprovedBookingPDF(booking) {
  if (!booking) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  let y = 0;

  // Deep Botanical Olive Header Band
  doc.setFillColor(20, 38, 30);
  doc.rect(0, 0, pageW, 108, "F");

  // Brass Gold Accent Line
  doc.setFillColor(198, 146, 58);
  doc.rect(0, 108, pageW, 4, "F");

  // Brand Title
  doc.setTextColor(250, 247, 242);
  doc.setFont("times", "bold");
  doc.setFontSize(26);
  doc.text("CaterPro", margin, 52);

  doc.setTextColor(212, 168, 83);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("APPROVED CATERING QUOTATION & BOOKING SUMMARY", margin, 74);

  doc.setTextColor(223, 215, 200);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Issued: ${formatDate(new Date())}`, pageW - margin, 52, { align: "right" });
  doc.text(`Status: ${String(booking.bookingStatus || "").toUpperCase()}`, pageW - margin, 68, { align: "right" });
  doc.text(`Payment: ${String(booking.paymentStatus || "").toUpperCase()}`, pageW - margin, 84, { align: "right" });

  y = 140;

  // Two-column info cards: Customer & Event vs Catering Partner
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(223, 215, 200);
  doc.roundedRect(margin, y, pageW - margin * 2, 108, 10, 10, "FD");

  const col2X = pageW / 2 + 10;

  doc.setTextColor(184, 74, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("CLIENT & EVENT DETAILS", margin + 16, y + 22);
  doc.text("CATERING PARTNER", col2X, y + 22);

  doc.setTextColor(20, 38, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(booking.customerName || "Valued Customer", margin + 16, y + 40);
  doc.text(booking.managerName || "Verified CaterPro Partner", col2X, y + 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(79, 82, 75);
  doc.text(`Email: ${booking.customerEmail || "—"}`, margin + 16, y + 56);
  doc.text(`Event: ${booking.eventType || "Catering Event"}`, margin + 16, y + 72);
  doc.text(`Date: ${formatDate(booking.eventDate)}`, margin + 16, y + 88);

  const venueLines = doc.splitTextToSize(`Venue: ${booking.location || "—"}`, pageW / 2 - margin - 26);
  doc.text(venueLines.slice(0, 2), col2X, y + 56);
  doc.text(`Category: ${booking.packageSnapshot?.categoryName || "Catering"}`, col2X, y + 88);

  y += 130;

  // Pricing Breakdown Table
  doc.setTextColor(20, 38, 30);
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("Approved Fixed-Price Breakdown", margin, y);
  y += 12;

  // Table header
  doc.setFillColor(20, 38, 30);
  doc.rect(margin, y, pageW - margin * 2, 26, "F");
  doc.setTextColor(250, 247, 242);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Catering Package", margin + 12, y + 16);
  doc.text("Rate / Person", margin + 260, y + 16);
  doc.text("Guests", margin + 355, y + 16);
  doc.text("Total Amount", pageW - margin - 12, y + 16, { align: "right" });
  y += 26;

  // Table row
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(223, 215, 200);
  doc.rect(margin, y, pageW - margin * 2, 34, "FD");
  doc.setTextColor(20, 38, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(String(booking.packageSnapshot?.name || "Catering Package").slice(0, 42), margin + 12, y + 21);
  doc.setFont("helvetica", "normal");
  doc.text(formatBDT(booking.packageSnapshot?.pricePerPerson), margin + 260, y + 21);
  doc.text(String(booking.guestCount || 0), margin + 365, y + 21);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(184, 74, 27);
  doc.text(formatBDT(booking.totalAmount), pageW - margin - 12, y + 21, { align: "right" });
  y += 50;

  // Special Instructions (if any)
  if (booking.specialInstructions) {
    doc.setFillColor(253, 244, 238);
    doc.setDrawColor(244, 197, 166);
    const noteLines = doc.splitTextToSize(`Special Instructions: ${booking.specialInstructions}`, pageW - margin * 2 - 24);
    const boxH = Math.max(36, noteLines.length * 14 + 18);
    doc.roundedRect(margin, y, pageW - margin * 2, boxH, 6, 6, "FD");
    doc.setTextColor(95, 38, 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text(noteLines, margin + 12, y + 20);
    y += boxH + 18;
  }

  // Complete Included Menu Items
  doc.setTextColor(20, 38, 30);
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("Included Menu Items", margin, y);
  y += 16;

  const menuItems = booking.packageSnapshot?.menuItems || [];
  menuItems.forEach((item, idx) => {
    if (y > pageH - 110) {
      doc.addPage();
      y = 56;
    }
    doc.setFillColor(idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 247 : 255, idx % 2 === 0 ? 242 : 255);
    doc.setDrawColor(236, 230, 218);
    doc.rect(margin, y, pageW - margin * 2, 34, "FD");

    doc.setTextColor(168, 119, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(String(item.foodCategory || "MAIN COURSE").toUpperCase(), margin + 12, y + 13);

    doc.setTextColor(20, 38, 30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(String(item.name || "Dish"), margin + 12, y + 26);

    if (item.shortDescription) {
      doc.setTextColor(111, 106, 97);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      const desc = String(item.shortDescription).slice(0, 62);
      doc.text(desc, margin + 230, y + 21);
    }
    y += 36;
  });

  y += 18;
  if (y > pageH - 90) {
    doc.addPage();
    y = 56;
  }

  // Payment Terms & Receipt Stamp
  doc.setFillColor(238, 248, 244);
  doc.setDrawColor(209, 239, 227);
  doc.roundedRect(margin, y, pageW - margin * 2, 54, 8, 8, "FD");
  doc.setTextColor(21, 84, 65);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("PAY-AFTER-SERVICE-COMPLETION POLICY", margin + 14, y + 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  const policyText =
    booking.paymentStatus === "paid" && booking.transactionId
      ? `Full payment of ${formatBDT(booking.totalAmount)} has been verified via Stripe (Transaction ID: ${booking.transactionId}).`
      : "No advance deposit is required. Full payment unlocks securely online via Stripe only after your catering manager marks the event Completed.";
  doc.text(doc.splitTextToSize(policyText, pageW - margin * 2 - 28), margin + 14, y + 35);

  // Footer
  doc.setTextColor(156, 146, 131);
  doc.setFontSize(8);
  doc.text(
    "CaterPro – Catering Service Management Platform  |  hello@caterpro.com  |  Banani, Dhaka",
    pageW / 2,
    pageH - 26,
    { align: "center" }
  );

  const safeName = String(booking.packageSnapshot?.name || "caterpro-quotation")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`CaterPro-Approved-${safeName}.pdf`);
}
