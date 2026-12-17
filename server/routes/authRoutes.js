import express from "express";
import {
	getCsrfToken,
	getCurrentUser,
	loginUser,
	logoutUser,
	registerUser,
	updateCurrentUser,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { csrfProtection } from "../middleware/csrfMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";
import {
	loginValidation,
	registerValidation,
	updateProfileValidation,
} from "../validators/authValidators.js";

const router = express.Router();

router.get("/csrf-token", getCsrfToken);
router.post("/register", csrfProtection, registerValidation, validateRequest, registerUser);
router.post("/login", csrfProtection, loginValidation, validateRequest, loginUser);
router.post("/logout", csrfProtection, logoutUser);
router
	.route("/me")
	.get(protect, getCurrentUser)
	.patch(
		protect,
		csrfProtection,
		updateProfileValidation,
		validateRequest,
		updateCurrentUser
	);

export default router;
