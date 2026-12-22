import { Router } from "express";
import { appDb } from "../config/database.js";
import { authenticate, allowRoles } from "../middleware/authenticate.js";

export const analyticsRouter = Router();
analyticsRouter.use(authenticate);

analyticsRouter.get("/customer", allowRoles("customer"), async (req, res) => {
  const customerId = req.user!.id;
  const [bookingDashboard, paidTotals] = await Promise.all([
    appDb.collection("bookings").aggregate([
      { $match: { customerId } },
      { $facet: {
        kpis: [{ $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          pendingRequests: { $sum: { $cond: [{ $eq: ["$bookingStatus", "pending"] }, 1, 0] } },
          confirmedBookings: { $sum: { $cond: [{ $in: ["$bookingStatus", ["confirmed", "preparation", "in_progress"]] }, 1, 0] } },
          completedEvents: { $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] } },
        } }],
        monthlyBookings: [
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, bookings: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        bookingStatuses: [
          { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        recentBookings: [
          { $sort: { createdAt: -1 } },
          { $limit: 6 },
          { $lookup: { from: "packages", localField: "packageId", foreignField: "_id", as: "currentPackage" } },
          { $project: { packageName: 1, eventDate: 1, guestCount: 1, totalAmount: 1, bookingStatus: 1, paymentStatus: 1, eventStatus: 1, currentPackage: { $first: "$currentPackage" } } },
        ],
      } },
    ]).toArray(),
    appDb.collection("transactions").aggregate([
      { $match: { customerId, status: "paid" } },
      { $group: { _id: null, totalPaid: { $sum: "$amount" } } },
    ]).toArray(),
  ]);
  const dashboard = bookingDashboard[0] || {};
  res.json({
    stats: { ...(dashboard.kpis?.[0] || { totalBookings: 0, pendingRequests: 0, confirmedBookings: 0, completedEvents: 0 }), totalPaid: paidTotals[0]?.totalPaid || 0 },
    monthlyBookings: dashboard.monthlyBookings || [],
    bookingStatuses: dashboard.bookingStatuses || [],
    recentBookings: dashboard.recentBookings || [],
  });
});

analyticsRouter.get("/manager", allowRoles("manager"), async (req, res) => {
  const managerId = req.user!.id;
  const [bookingDashboard, revenue, pendingPayment] = await Promise.all([
    appDb.collection("bookings").aggregate([
      { $match: { managerId } },
      { $facet: {
        kpis: [{ $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          pendingRequests: { $sum: { $cond: [{ $eq: ["$bookingStatus", "pending"] }, 1, 0] } },
          confirmedBookings: { $sum: { $cond: [{ $in: ["$bookingStatus", ["confirmed", "preparation", "in_progress"]] }, 1, 0] } },
          completedEvents: { $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] } },
          totalBookingValue: { $sum: "$totalAmount" },
        } }],
        monthlyEvents: [
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$eventDate" } }, events: { $sum: 1 }, revenuePotential: { $sum: "$totalAmount" } } },
          { $sort: { _id: 1 } },
        ],
        popularPackages: [
          { $group: { _id: "$packageId", packageName: { $first: "$packageName" }, bookings: { $sum: 1 }, value: { $sum: "$totalAmount" } } },
          { $sort: { bookings: -1 } },
          { $limit: 5 },
          { $lookup: { from: "packages", localField: "_id", foreignField: "_id", as: "package" } },
          { $unwind: { path: "$package", preserveNullAndEmptyArrays: true } },
          { $project: { packageId: "$_id", packageName: 1, bookings: 1, value: 1, image: "$package.image" } },
        ],
        recentBookings: [
          { $sort: { createdAt: -1 } },
          { $limit: 8 },
          { $lookup: { from: "user", localField: "customerId", foreignField: "id", as: "customer" } },
          { $project: { packageName: 1, customerName: 1, eventDate: 1, guestCount: 1, totalAmount: 1, bookingStatus: 1, paymentStatus: 1, customerImage: { $first: "$customer.image" } } },
        ],
      } },
    ]).toArray(),
    appDb.collection("transactions").aggregate([
      { $match: { managerId, status: "paid" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" }, successfulTransactions: { $sum: 1 } } },
    ]).toArray(),
    appDb.collection("bookings").aggregate([
      { $match: { managerId, bookingStatus: "completed", paymentStatus: { $ne: "paid" } } },
      { $group: { _id: null, pendingPaymentAmount: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
    ]).toArray(),
  ]);
  const dashboard = bookingDashboard[0] || {};
  res.json({
    stats: {
      ...(dashboard.kpis?.[0] || { totalRequests: 0, pendingRequests: 0, confirmedBookings: 0, completedEvents: 0, totalBookingValue: 0 }),
      totalPackages: await appDb.collection("packages").countDocuments({ managerId, isDeleted: { $ne: true } }),
      totalRevenue: revenue[0]?.totalRevenue || 0,
      successfulTransactions: revenue[0]?.successfulTransactions || 0,
      pendingPaymentAmount: pendingPayment[0]?.pendingPaymentAmount || 0,
      awaitingPaymentCount: pendingPayment[0]?.count || 0,
    },
    monthlyRevenue: await appDb.collection("transactions").aggregate([
      { $match: { managerId, status: "paid" } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } }, revenue: { $sum: "$amount" } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    monthlyEvents: dashboard.monthlyEvents || [],
    monthlyBookings: (dashboard.monthlyEvents || []).map((event: any) => ({ _id: event._id, bookings: event.events })),
    popularPackages: dashboard.popularPackages || [],
    recentBookings: dashboard.recentBookings || [],
  });
});

analyticsRouter.get("/admin", allowRoles("admin"), async (_req, res) => {
  const [bookingDashboard, revenue] = await Promise.all([
    appDb.collection("bookings").aggregate([
      { $facet: {
        kpis: [
          { $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            completedEvents: { $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] } },
            pendingBookings: { $sum: { $cond: [{ $eq: ["$bookingStatus", "pending"] }, 1, 0] } },
            confirmedBookings: { $sum: { $cond: [{ $in: ["$bookingStatus", ["confirmed", "preparation", "in_progress"]] }, 1, 0] } },
          } },
        ],
        bookingStatuses: [
          { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        monthlyBookings: [
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, bookings: { $sum: 1 }, value: { $sum: "$totalAmount" } } },
          { $sort: { _id: 1 } },
        ],
        popularPackages: [
          { $group: { _id: "$packageId", packageName: { $first: "$packageName" }, bookings: { $sum: 1 }, value: { $sum: "$totalAmount" } } },
          { $sort: { bookings: -1 } },
          { $limit: 5 },
          { $lookup: { from: "packages", localField: "_id", foreignField: "_id", as: "package" } },
          { $unwind: { path: "$package", preserveNullAndEmptyArrays: true } },
          { $project: { packageId: "$_id", packageName: 1, bookings: 1, value: 1, image: "$package.image", categoryId: "$package.categoryId" } },
        ],
        managerPerformance: [
          { $group: { _id: "$managerId", managerName: { $first: "$managerName" }, bookings: { $sum: 1 }, bookingValue: { $sum: "$totalAmount" } } },
          { $sort: { bookings: -1 } },
          { $limit: 10 },
          { $lookup: { from: "user", localField: "_id", foreignField: "id", as: "manager" } },
          { $unwind: { path: "$manager", preserveNullAndEmptyArrays: true } },
          { $project: { managerId: "$_id", managerName: 1, bookings: 1, bookingValue: 1, businessName: "$manager.businessName", image: "$manager.image" } },
        ],
        recentBookings: [
          { $sort: { createdAt: -1 } },
          { $limit: 10 },
          { $project: { packageName: 1, customerName: 1, managerName: 1, eventDate: 1, totalAmount: 1, bookingStatus: 1, paymentStatus: 1, createdAt: 1 } },
        ],
      } },
    ]).toArray(),
    appDb.collection("transactions").aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" }, successfulTransactions: { $sum: 1 } } },
    ]).toArray(),
  ]);
  const dashboard = bookingDashboard[0] || {};
  const [totalCustomers, totalManagers, totalPackages] = await Promise.all([
    appDb.collection("user").countDocuments({ role: "customer", isActive: { $ne: false } }),
    appDb.collection("user").countDocuments({ role: "manager", isActive: { $ne: false } }),
    appDb.collection("packages").countDocuments({ isDeleted: { $ne: true } }),
  ]);
  res.json({
    stats: {
      ...(dashboard.kpis?.[0] || { totalBookings: 0, completedEvents: 0, pendingBookings: 0, confirmedBookings: 0 }),
      totalCustomers, totalManagers, totalPackages,
      totalRevenue: revenue[0]?.totalRevenue || 0,
      successfulTransactions: revenue[0]?.successfulTransactions || 0,
    },
    bookingStatuses: dashboard.bookingStatuses || [],
    monthlyBookings: dashboard.monthlyBookings || [],
    monthlyRevenue: await appDb.collection("transactions").aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } }, revenue: { $sum: "$amount" } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    popularPackages: dashboard.popularPackages || [],
    managerPerformance: dashboard.managerPerformance || [],
    recentBookings: dashboard.recentBookings || [],
  });
});
