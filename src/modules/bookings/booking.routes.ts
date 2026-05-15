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

const router = Router();

// User routes
router.post("/", authenticate, bookService);
router.get("/my", authenticate, getMyBookings);
router.delete("/:id", authenticate, cancelBooking);

// Admin routes
router.get("/", authenticate, authorizeRoles("admin"), getAllBookings);
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("admin"),
  updateBookingStatus
);

export default router;
