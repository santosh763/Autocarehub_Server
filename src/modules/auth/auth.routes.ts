import { Router } from "express";
import { login, register } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);

// 🔐 Protected route
router.get("/me", authenticate, (req, res) => {
  res.json({
    message: "Protected route accessed",
    user: req.user
  });
});

router.get(
  "/admin-test",
  authenticate,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({
      message: "Welcome Admin",
      user: req.user
    });
  }
);

export default router;
