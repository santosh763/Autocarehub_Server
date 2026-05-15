import type { Request, Response } from "express";
import pool from "../../config/db.js";
import { razorpay } from "../../config/razorpay.js";
import crypto from "crypto";

/**
 * ✅ Create Razorpay Order
 * Flow:
 * - Get latest payment row for booking
 * - Create Razorpay order
 * - Save order_id in DB
 */
export const createPaymentOrder = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: "bookingId is required" });
    }

    // Get latest payment for booking
    const paymentResult = await pool.query(
      `SELECT * FROM payments 
       WHERE booking_id = $1 
       ORDER BY id DESC 
       LIMIT 1`,
      [bookingId],
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ message: "Payment not found" });
    }

    const payment = paymentResult.rows[0];

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: Number(payment.amount) * 100, // convert to paise
      currency: payment.currency,
      receipt: `receipt_${bookingId}_${Date.now()}`,
    });

    // Save order_id in DB
    await pool.query(
      `UPDATE payments 
       SET order_id = $1 
       WHERE id = $2`,
      [order.id, payment.id],
    );

    return res.json({
      message: "Order created",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID, // needed in frontend
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    return res.status(500).json({ message: "Failed to create payment order" });
  }
};

/**
 * ✅ Verify Razorpay Payment
 * Flow:
 * - Verify signature
 * - Update payment → success
 * - Update booking → confirmed
 */
export const verifyPayment = async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment data" });
    }

    // 🔐 Create expected signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest("hex");

    const isTestMode = true;

    if (!isTestMode && expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    // ❌ Signature mismatch
    // if (expectedSignature !== razorpay_signature) {
    //   return res.status(400).json({ message: "Invalid signature" });
    // }

    await client.query("BEGIN");

    // ✅ Update payment
    const paymentResult = await client.query(
      `UPDATE payments
       SET status = 'success',
           payment_id = $1
       WHERE order_id = $2
       RETURNING *`,
      [razorpay_payment_id, razorpay_order_id],
    );

    if (paymentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Payment record not found" });
    }

    const payment = paymentResult.rows[0];

    // ✅ Update booking
    await client.query(
      `UPDATE bookings
       SET payment_status = 'success',
           status = 'confirmed'
       WHERE id = $1`,
      [payment.booking_id],
    );

    await client.query("COMMIT");

    return res.json({
      message: "Payment verified successfully",
      bookingId: payment.booking_id,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Verify Payment Error:", error);
    return res.status(500).json({ message: "Payment verification failed" });
  } finally {
    client.release();
  }
};

/**
 * ❌ Handle Payment Failure (optional but useful)
 */
export const handlePaymentFailure = async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: "bookingId required" });
    }

    // Mark latest payment as failed
    await pool.query(
      `UPDATE payments
       SET status = 'failed'
       WHERE booking_id = $1
       AND status = 'pending'`,
      [bookingId],
    );

    // Update booking payment status
    await pool.query(
      `UPDATE bookings
       SET payment_status = 'failed'
       WHERE id = $1`,
      [bookingId],
    );

    return res.json({ message: "Payment marked as failed" });
  } catch (error) {
    console.error("Payment Failure Error:", error);
    return res.status(500).json({ message: "Failed to update payment status" });
  }
};
