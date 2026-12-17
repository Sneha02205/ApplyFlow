import express from "express";
import {
	createApplication,
	deleteApplication,
	getApplicationById,
	getApplications,
	replaceApplication,
	updateApplication,
} from "../controllers/applicationController.js";
import { protect } from "../middleware/authMiddleware.js";
import { csrfProtection } from "../middleware/csrfMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";
import {
	applicationIdValidation,
	createApplicationValidation,
	listApplicationsQueryValidation,
	patchApplicationValidation,
} from "../validators/applicationValidators.js";

const router = express.Router();

router.use(protect);

router
	.route("/")
	.post(
		csrfProtection,
		createApplicationValidation,
		validateRequest,
		createApplication
	)
	.get(listApplicationsQueryValidation, validateRequest, getApplications);

router
	.route("/:id")
	.get(applicationIdValidation, validateRequest, getApplicationById)
	.put(
		csrfProtection,
		applicationIdValidation,
		createApplicationValidation,
		validateRequest,
		replaceApplication
	)
	.patch(
		csrfProtection,
		applicationIdValidation,
		patchApplicationValidation,
		validateRequest,
		updateApplication
	)
	.delete(
		csrfProtection,
		applicationIdValidation,
		validateRequest,
		deleteApplication
	);

export default router;
