import { Router } from "express";
import {
  bookService,
  getMyBookings,
  getAllBookings,
  updateBookingStatus,
  cancelBooking,
} from "./booking.controller.js";

import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import pool from "../../config/db.js";

const router = Router();

// User routes
router.post("/", authenticate, bookService);
router.get("/my", authenticate, getMyBookings);
router.delete("/:id", authenticate, cancelBooking);

// Admin routes
router.get("/", authenticate, authorizeRoles("admin"), getAllBookings);
router.delete("/admin/:id", authenticate, authorizeRoles("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM payments WHERE booking_id = $1", [id]);
    const result = await pool.query("DELETE FROM bookings WHERE id = $1 RETURNING *", [id]);
    if (result.rows.length === 0) return res.status(404).json({ message: "Booking not found" });
    res.json({ message: "Booking deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("admin"),
  updateBookingStatus
);

export default router;
