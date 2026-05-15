import { Router } from "express";
import {
  addVehicle,
  deleteVehicle,
  getMyVehicles,
  updateVehicle,
} from "./vehicle.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorizeRoles } from "../../middleware/authorize.js";

const router = Router();

router.post("/", authenticate, authorizeRoles("customer"), addVehicle);
router.get("/", authenticate, authorizeRoles("customer"), getMyVehicles);
router.put("/:id", authenticate, authorizeRoles("customer"), updateVehicle);
router.delete("/:id", authenticate, authorizeRoles("customer"), deleteVehicle);

export default router;
