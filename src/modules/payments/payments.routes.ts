import express from "express";
import { createPaymentOrder, verifyPayment } from "./payments.controller.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = express.Router();

router.post("/create-order", authenticate, createPaymentOrder);
router.post("/verify", authenticate, verifyPayment);

export default router;