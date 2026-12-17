import { body, param, query } from "express-validator";
import {
	APPLICATION_STATUSES,
	APPLICATION_UPDATABLE_FIELDS,
	JOB_TYPES,
	SORT_FIELDS,
	SORT_ORDERS,
	WORK_MODES,
} from "../constants/applicationConstants.js";

const isValidOptionalDate = (value) => {
	if (value === null || value === "") return true;
	if (typeof value !== "string") return false;
	const trimmed = value.trim();
	const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.+)?$/);
	if (!match) return false;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (year < 2000 || year > 2100) return false;
	const parsed = new Date(trimmed);
	if (Number.isNaN(parsed.getTime())) return false;
	if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
		return (
			parsed.getUTCFullYear() === year &&
			parsed.getUTCMonth() + 1 === month &&
			parsed.getUTCDate() === day
		);
	}
	return true;
};

const requiredTextField = (field, label, max = 120) =>
	body(field)
		.isString()
		.withMessage(`${label} is required and must be a string`)
		.bail()
		.trim()
		.notEmpty()
		.withMessage(`${label} is required`)
		.bail()
		.isLength({ max })
		.withMessage(`${label} cannot exceed ${max} characters`);

const optionalTextField = (field, label, max) =>
	body(field)
		.optional({ values: "null" })
		.customSanitizer((value) => (value === null ? "" : value))
		.isString()
		.withMessage(`${label} must be a string`)
		.bail()
		.trim()
		.isLength({ max })
		.withMessage(`${label} cannot exceed ${max} characters`);

const enumField = (field, label, allowed, required = false) => {
	const chain = body(field);
	const configured = required ? chain : chain.optional();
	return configured
		.isString()
		.withMessage(`${label} must be a string`)
		.bail()
		.trim()
		.isIn(allowed)
		.withMessage(`${label} must be one of: ${allowed.join(", ")}`);
};

const optionalNullableDateField = (field, label) =>
	body(field)
		.optional()
		.customSanitizer((value) => (value === "" ? null : value))
		.custom((value) => {
			if (!isValidOptionalDate(value)) {
				throw new Error(`${label} must be a valid ISO date`);
			}
			return true;
		})
		.customSanitizer((value) => (value === null ? null : new Date(value)));

const applicationDateField = () =>
	body("applicationDate")
		.optional()
		.isString()
		.withMessage("Application date must be a valid ISO date string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Application date cannot be empty")
		.bail()
		.isISO8601({ strict: true })
		.withMessage("Application date must be a valid ISO date")
		.custom((value) => {
			const year = new Date(value).getUTCFullYear();
			if (year < 2000 || year > 2100) {
				throw new Error("Application date year must be between 2000 and 2100");
			}
			return true;
		})
		.toDate();

const jobLinkField = () =>
	body("jobLink")
		.optional({ values: "null" })
		.customSanitizer((value) => (value === null ? "" : value))
		.isString()
		.withMessage("Job link must be a string")
		.bail()
		.trim()
		.isLength({ max: 500 })
		.withMessage("Job link cannot exceed 500 characters")
		.bail()
		.custom((value) => {
			if (!value) return true;
			try {
				const parsed = new URL(value);
				if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
					throw new Error("Job link must start with http:// or https://");
				}
				return true;
			} catch {
				throw new Error("Job link must be a valid HTTP or HTTPS URL");
			}
		});

export const applicationIdValidation = [
	param("id").isMongoId().withMessage("Invalid application ID"),
];

export const createApplicationValidation = [
	requiredTextField("companyName", "Company name", 120),
	requiredTextField("jobTitle", "Job title", 120),
	enumField("jobType", "Job type", JOB_TYPES),
	optionalTextField("location", "Location", 120),
	enumField("workMode", "Work mode", WORK_MODES),
	enumField("applicationStatus", "Application status", APPLICATION_STATUSES),
	applicationDateField(),
	optionalNullableDateField("deadline", "Deadline"),
	optionalNullableDateField("interviewDate", "Interview date"),
	jobLinkField(),
	optionalTextField("salary", "Salary/stipend", 100),
	optionalTextField("notes", "Notes", 5000),
];

export const patchApplicationValidation = [
	body().custom((value) => {
		if (!value || typeof value !== "object" || Array.isArray(value)) {
			throw new Error("Request body must be a JSON object");
		}
		const hasValidField = APPLICATION_UPDATABLE_FIELDS.some(
			(field) => Object.hasOwn(value, field) && value[field] !== undefined
		);
		if (!hasValidField) {
			throw new Error("Provide at least one valid field to update");
		}
		return true;
	}),
	body("companyName")
		.optional()
		.isString()
		.withMessage("Company name must be a string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Company name cannot be empty")
		.bail()
		.isLength({ max: 120 })
		.withMessage("Company name cannot exceed 120 characters"),
	body("jobTitle")
		.optional()
		.isString()
		.withMessage("Job title must be a string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Job title cannot be empty")
		.bail()
		.isLength({ max: 120 })
		.withMessage("Job title cannot exceed 120 characters"),
	enumField("jobType", "Job type", JOB_TYPES),
	optionalTextField("location", "Location", 120),
	enumField("workMode", "Work mode", WORK_MODES),
	enumField("applicationStatus", "Application status", APPLICATION_STATUSES),
	applicationDateField(),
	optionalNullableDateField("deadline", "Deadline"),
	optionalNullableDateField("interviewDate", "Interview date"),
	jobLinkField(),
	optionalTextField("salary", "Salary/stipend", 100),
	optionalTextField("notes", "Notes", 5000),
];

export const listApplicationsQueryValidation = [
	query("search")
		.optional()
		.isString()
		.withMessage("Search query must be a string")
		.bail()
		.trim()
		.isLength({ max: 100 })
		.withMessage("Search query cannot exceed 100 characters"),
	query("status")
		.optional()
		.isString()
		.withMessage("Status filter must be a string")
		.bail()
		.trim()
		.isIn(APPLICATION_STATUSES)
		.withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(", ")}`),
	query("jobType")
		.optional()
		.isString()
		.withMessage("Job type filter must be a string")
		.bail()
		.trim()
		.isIn(JOB_TYPES)
		.withMessage(`Job type must be one of: ${JOB_TYPES.join(", ")}`),
	query("workMode")
		.optional()
		.isString()
		.withMessage("Work mode filter must be a string")
		.bail()
		.trim()
		.isIn(WORK_MODES)
		.withMessage(`Work mode must be one of: ${WORK_MODES.join(", ")}`),
	query("sortBy")
		.optional()
		.isString()
		.withMessage("sortBy must be a string")
		.bail()
		.trim()
		.isIn(SORT_FIELDS)
		.withMessage(`sortBy must be one of: ${SORT_FIELDS.join(", ")}`),
	query("sortOrder")
		.optional()
		.isString()
		.withMessage("sortOrder must be a string")
		.bail()
		.trim()
		.isIn(SORT_ORDERS)
		.withMessage(`sortOrder must be one of: ${SORT_ORDERS.join(", ")}`),
	query("page")
		.optional()
		.isString()
		.withMessage("Page must be a positive integer")
		.bail()
		.isInt({ min: 1, max: 10000 })
		.withMessage("Page must be an integer between 1 and 10000")
		.toInt(),
	query("limit")
		.optional()
		.isString()
		.withMessage("Limit must be an integer between 1 and 50")
		.bail()
		.isInt({ min: 1, max: 50 })
		.withMessage("Limit must be an integer between 1 and 50")
		.toInt(),
];
