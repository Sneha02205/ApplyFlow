import { query } from "express-validator";

export const dashboardStatsQueryValidation = [
	query("tzOffset")
		.optional()
		.isString()
		.withMessage("tzOffset must be an integer")
		.bail()
		.isInt({ min: -720, max: 840 })
		.withMessage("tzOffset must be between -720 and 840 minutes")
		.toInt(),
];
