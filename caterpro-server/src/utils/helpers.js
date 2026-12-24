import { ObjectId } from "mongodb";
import crypto from "crypto";

export function toObjectId(id) {
  if (!id) return null;
  if (id instanceof ObjectId) return id;
  if (typeof id === "string" && ObjectId.isValid(id)) {
    return new ObjectId(id);
  }
  return null;
}

export function buildUserIdFilter(userId) {
  const oid = toObjectId(userId);
  if (oid) {
    return { $or: [{ _id: oid }, { id: String(userId) }] };
  }
  return { $or: [{ _id: String(userId) }, { id: String(userId) }] };
}

export function normalizeUser(doc) {
  if (!doc) return null;
  return {
    id: doc.id || String(doc._id),
    name: doc.name || "",
    email: doc.email || "",
    image: doc.image || "",
    role: doc.role || "customer",
    phone: doc.phone || "",
    address: doc.address || "",
    isActive: doc.isActive !== false,
    businessProfile: doc.businessProfile || {
      businessName: "",
      description: "",
      contactNumber: "",
      address: "",
      businessImage: "",
    },
    createdAt: doc.createdAt || null,
  };
}

export function generateTransactionId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `CPTX-${ts}-${rand}`;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isFutureDate(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d >= today;
}
