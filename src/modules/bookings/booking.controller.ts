import type { Request, Response } from "express";
import pool from "../../config/db.js";

// to book a service
// export const bookService = async (req: Request, res: Response) => {
//   const client = await pool.connect();

//   try {
//     const userId = req.user!.id;
//     const { vehicleId, serviceDate, serviceType, serviceTime } = req.body;

//     if (!vehicleId || !serviceDate || !serviceType || !serviceTime) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     const allowedSlots = ["10-11", "11-12", "12-1", "2-4", "4-6"];
//     if (!allowedSlots.includes(serviceTime)) {
//       return res.status(400).json({ message: "Invalid time slot" });
//     }

//     await client.query("BEGIN");

//     // 1️⃣ Verify vehicle ownership
//     const vehicleResult = await client.query(
//       `SELECT id FROM vehicles WHERE id = $1 AND user_id = $2`,
//       [vehicleId, userId]
//     );

//     if (vehicleResult.rows.length === 0) {
//       await client.query("ROLLBACK");
//       return res.status(403).json({ message: "Access denied" });
//     }

//     // 2️⃣ Insert booking (DB enforces slot uniqueness)
//     const bookingResult = await client.query(
//       `INSERT INTO bookings 
//        (user_id, vehicle_id, service_date, service_type, service_time, status)
//        VALUES ($1, $2, $3, $4, $5, 'pending')
//        RETURNING *`,
//       [userId, vehicleId, serviceDate, serviceType, serviceTime]
//     );

//     await client.query("COMMIT");

//     return res.status(201).json({
//       message: "Service booked successfully",
//       booking: bookingResult.rows[0],
//     });

//   } catch (error: any) {
//     await client.query("ROLLBACK");

//     if (error.code === "23505") {
//       return res
//         .status(409)
//         .json({ message: "This time slot is already booked" });
//     }

//     console.error(error);
//     return res.status(500).json({ message: "Server error" });
//   } finally {
//     client.release();
//   }
// };
export const bookService = async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    const userId = req.user!.id;
    const { vehicleId, serviceDate, serviceType, serviceTime, amount } = req.body;

    if (!vehicleId || !serviceDate || !serviceType || !serviceTime || !amount) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const allowedSlots = ["10-11", "11-12", "12-1", "2-4", "4-6"];
    if (!allowedSlots.includes(serviceTime)) {
      return res.status(400).json({ message: "Invalid time slot" });
    }

    await client.query("BEGIN");

    // Verify vehicle ownership
    const vehicleResult = await client.query(
      `SELECT id FROM vehicles WHERE id = $1 AND user_id = $2`,
      [vehicleId, userId]
    );

    if (vehicleResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({ message: "Access denied" });
    }

    // Create booking
    const bookingResult = await client.query(
      `INSERT INTO bookings 
       (user_id, vehicle_id, service_date, service_type, service_time, status, payment_status)
       VALUES ($1, $2, $3, $4, $5, 'pending', 'pending')
       RETURNING *`,
      [userId, vehicleId, serviceDate, serviceType, serviceTime]
    );

    const booking = bookingResult.rows[0];

    // Create payment record
    const paymentResult = await client.query(
      `INSERT INTO payments (booking_id, amount)
       VALUES ($1, $2)
       RETURNING *`,
      [booking.id, amount]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Booking created. Proceed to payment",
      booking,
      payment: paymentResult.rows[0],
    });

  } catch (error: any) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      return res.status(409).json({ message: "Slot already booked" });
    }

    console.error(error);
    return res.status(500).json({ message: "Server error" });
  } finally {
    client.release();
  }
};



// to get bookings for a user
export const getMyBookings = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT 
         b.id,
         b.service_date,
         b.service_time,
         b.service_type,
         b.status,
         b.payment_status,
         v.brand,
         v.model,
         v.registration_number
       FROM bookings b
       JOIN vehicles v ON b.vehicle_id = v.id
       WHERE b.user_id = $1
       ORDER BY b.service_date DESC`,
      [userId]
    );

    return res.json({
      bookings: result.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};




// to cancel a booking
export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status = 'pending'
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res
        .status(403)
        .json({ message: "Cannot cancel this booking" });
    }

    return res.json({
      message: "Booking cancelled successfully",
      booking: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};


// to get all bookings (for admin)
export const getAllBookings = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT 
         b.id,
         b.service_date,
         b.service_time,
         b.service_type,
         b.status,
         u.name AS user_name,
         u.email,
         v.brand,
         v.model,
         v.registration_number
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN vehicles v ON b.vehicle_id = v.id
      `
    );

    return res.json({
      bookings: result.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

// to update booking status (for admin)
export const updateBookingStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = ["pending", "confirmed", "completed", "cancelled"];
    if (!allowedStatus.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const result = await pool.query(
      `UPDATE bookings
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    return res.json({
      message: "Booking status updated",
      booking: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

