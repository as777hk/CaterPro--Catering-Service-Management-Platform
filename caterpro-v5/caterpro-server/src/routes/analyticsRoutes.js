import express from "express";
import { getDB } from "../config/db.js";
import { verifyJWT, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET /api/analytics/customer - Customer dashboard overview via MongoDB Aggregation
router.get("/customer", verifyJWT, requireRole("customer"), async (req, res) => {
  try {
    const db = getDB();
    const [agg] = await db
      .collection("bookings")
      .aggregate([
        { $match: { customerId: req.user.id } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalBookings: { $sum: 1 },
                  pendingRequests: {
                    $sum: { $cond: [{ $eq: ["$bookingStatus", "pending"] }, 1, 0] },
                  },
                  confirmedBookings: {
                    $sum: {
                      $cond: [{ $in: ["$bookingStatus", ["confirmed", "preparation", "in_progress"]] }, 1, 0],
                    },
                  },
                  completedEvents: {
                    $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] },
                  },
                  awaitingPayment: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$bookingStatus", "completed"] },
                            { $ne: ["$paymentStatus", "paid"] },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                  totalAmountPaid: {
                    $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                  },
                },
              },
            ],
            statusDistribution: [
              { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
              { $project: { _id: 0, status: "$_id", count: 1 } },
            ],
            recentBookings: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
          },
        },
      ])
      .toArray();

    const summary = agg?.summary?.[0] || {
      totalBookings: 0,
      pendingRequests: 0,
      confirmedBookings: 0,
      completedEvents: 0,
      awaitingPayment: 0,
      totalAmountPaid: 0,
    };

    res.json({
      success: true,
      data: {
        summary,
        statusDistribution: agg?.statusDistribution || [],
        recentBookings: agg?.recentBookings || [],
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load customer analytics.", error: err.message });
  }
});

// GET /api/analytics/manager - Manager dashboard overview via MongoDB Aggregation
router.get("/manager", verifyJWT, requireRole("manager"), async (req, res) => {
  try {
    const db = getDB();
    const [totalPackages, [bookingAgg], monthlyRevenue] = await Promise.all([
      db.collection("packages").countDocuments({ managerId: req.user.id, isDeleted: { $ne: true } }),
      db
        .collection("bookings")
        .aggregate([
          { $match: { managerId: req.user.id } },
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    totalBookingRequests: { $sum: 1 },
                    pendingRequests: {
                      $sum: { $cond: [{ $eq: ["$bookingStatus", "pending"] }, 1, 0] },
                    },
                    confirmedBookings: {
                      $sum: {
                        $cond: [{ $in: ["$bookingStatus", ["confirmed", "preparation", "in_progress"]] }, 1, 0],
                      },
                    },
                    completedEvents: {
                      $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] },
                    },
                    totalRevenue: {
                      $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                    },
                    awaitingPaymentCount: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $eq: ["$bookingStatus", "completed"] },
                              { $ne: ["$paymentStatus", "paid"] },
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    awaitingPaymentAmount: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $eq: ["$bookingStatus", "completed"] },
                              { $ne: ["$paymentStatus", "paid"] },
                            ],
                          },
                          "$totalAmount",
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              statusDistribution: [
                { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
                { $project: { _id: 0, status: "$_id", count: 1 } },
              ],
              popularPackages: [
                {
                  $group: {
                    _id: "$packageSnapshot.name",
                    bookings: { $sum: 1 },
                    revenue: {
                      $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                    },
                  },
                },
                { $sort: { bookings: -1 } },
                { $limit: 5 },
                { $project: { _id: 0, packageName: "$_id", bookings: 1, revenue: 1 } },
              ],
            },
          },
        ])
        .toArray(),
      db
        .collection("transactions")
        .aggregate([
          { $match: { managerId: req.user.id, status: "paid" } },
          {
            $group: {
              _id: {
                year: { $year: { $ifNull: ["$paidAt", "$createdAt"] } },
                month: { $month: { $ifNull: ["$paidAt", "$createdAt"] } },
              },
              revenue: { $sum: "$amount" },
              transactions: { $sum: 1 },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
          {
            $project: {
              _id: 0,
              month: {
                $concat: [
                  { $toString: "$_id.year" },
                  "-",
                  {
                    $cond: [
                      { $lt: ["$_id.month", 10] },
                      { $concat: ["0", { $toString: "$_id.month" }] },
                      { $toString: "$_id.month" },
                    ],
                  },
                ],
              },
              revenue: 1,
              transactions: 1,
            },
          },
        ])
        .toArray(),
    ]);

    const summary = bookingAgg?.summary?.[0] || {
      totalBookingRequests: 0,
      pendingRequests: 0,
      confirmedBookings: 0,
      completedEvents: 0,
      totalRevenue: 0,
      awaitingPaymentCount: 0,
      awaitingPaymentAmount: 0,
    };

    res.json({
      success: true,
      data: {
        summary: { ...summary, totalPackages },
        statusDistribution: bookingAgg?.statusDistribution || [],
        popularPackages: bookingAgg?.popularPackages || [],
        monthlyRevenue,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load manager analytics.", error: err.message });
  }
});

// GET /api/analytics/admin - Challenge 3: Platform-wide MongoDB Aggregation analytics
router.get("/admin", verifyJWT, requireRole("admin"), async (req, res) => {
  try {
    const db = getDB();

    const [userCounts, totalPackages, [bookingAgg], monthlyRevenue] = await Promise.all([
      db
        .collection("user")
        .aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }])
        .toArray(),
      db.collection("packages").countDocuments({ isDeleted: { $ne: true } }),
      db
        .collection("bookings")
        .aggregate([
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    totalCompletedEvents: {
                      $sum: { $cond: [{ $eq: ["$bookingStatus", "completed"] }, 1, 0] },
                    },
                    totalRevenueReceived: {
                      $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                    },
                    awaitingPaymentCount: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $eq: ["$bookingStatus", "completed"] },
                              { $ne: ["$paymentStatus", "paid"] },
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    awaitingPaymentAmount: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $eq: ["$bookingStatus", "completed"] },
                              { $ne: ["$paymentStatus", "paid"] },
                            ],
                          },
                          "$totalAmount",
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              bookingsPerManager: [
                {
                  $group: {
                    _id: { managerId: "$managerId", managerName: "$managerName" },
                    totalBookings: { $sum: 1 },
                    revenue: {
                      $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                    },
                  },
                },
                { $sort: { totalBookings: -1 } },
                {
                  $project: {
                    _id: 0,
                    managerId: "$_id.managerId",
                    managerName: "$_id.managerName",
                    totalBookings: 1,
                    revenue: 1,
                  },
                },
              ],
              statusDistribution: [
                { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
                { $project: { _id: 0, status: "$_id", count: 1 } },
              ],
              popularPackages: [
                {
                  $group: {
                    _id: "$packageSnapshot.name",
                    bookings: { $sum: 1 },
                    totalGuests: { $sum: "$guestCount" },
                    revenue: {
                      $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
                    },
                  },
                },
                { $sort: { bookings: -1 } },
                { $limit: 5 },
                { $project: { _id: 0, packageName: "$_id", bookings: 1, totalGuests: 1, revenue: 1 } },
              ],
              completedAwaitingPayment: [
                { $match: { bookingStatus: "completed", paymentStatus: { $ne: "paid" } } },
                { $sort: { eventDate: -1 } },
                { $limit: 10 },
              ],
            },
          },
        ])
        .toArray(),
      db
        .collection("transactions")
        .aggregate([
          { $match: { status: "paid" } },
          {
            $group: {
              _id: {
                year: { $year: { $ifNull: ["$paidAt", "$createdAt"] } },
                month: { $month: { $ifNull: ["$paidAt", "$createdAt"] } },
              },
              revenue: { $sum: "$amount" },
              transactions: { $sum: 1 },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
          {
            $project: {
              _id: 0,
              month: {
                $concat: [
                  { $toString: "$_id.year" },
                  "-",
                  {
                    $cond: [
                      { $lt: ["$_id.month", 10] },
                      { $concat: ["0", { $toString: "$_id.month" }] },
                      { $toString: "$_id.month" },
                    ],
                  },
                ],
              },
              revenue: 1,
              transactions: 1,
            },
          },
        ])
        .toArray(),
    ]);

    const roleMap = Object.fromEntries(userCounts.map((u) => [u._id || "customer", u.count]));
    const bSummary = bookingAgg?.summary?.[0] || {
      totalBookings: 0,
      totalCompletedEvents: 0,
      totalRevenueReceived: 0,
      awaitingPaymentCount: 0,
      awaitingPaymentAmount: 0,
    };

    res.json({
      success: true,
      data: {
        summary: {
          totalCustomers: roleMap.customer || 0,
          totalManagers: roleMap.manager || 0,
          totalPackages,
          totalBookings: bSummary.totalBookings,
          totalCompletedEvents: bSummary.totalCompletedEvents,
          totalRevenueReceived: bSummary.totalRevenueReceived,
          awaitingPaymentCount: bSummary.awaitingPaymentCount,
          awaitingPaymentAmount: bSummary.awaitingPaymentAmount,
        },
        bookingsPerManager: bookingAgg?.bookingsPerManager || [],
        statusDistribution: bookingAgg?.statusDistribution || [],
        popularPackages: bookingAgg?.popularPackages || [],
        completedAwaitingPayment: bookingAgg?.completedAwaitingPayment || [],
        monthlyRevenue,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load admin analytics.", error: err.message });
  }
});

export default router;
