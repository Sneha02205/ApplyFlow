import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";
import { dashboardStatsQueryValidation } from "../validators/dashboardValidators.js";

const router = express.Router();

router.use(protect);

router.get(
	"/stats",
	dashboardStatsQueryValidation,
	validateRequest,
	getDashboardStats
);

export default router;
