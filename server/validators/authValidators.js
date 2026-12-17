import { body } from "express-validator";

const emailRule = () =>
	body("email")
		.isString()
		.withMessage("Email is required and must be a string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Email is required")
		.bail()
		.isLength({ max: 254 })
		.withMessage("Email cannot exceed 254 characters")
		.bail()
		.isEmail()
		.withMessage("Please provide a valid email address")
		.toLowerCase();

export const registerValidation = [
	body("name")
		.isString()
		.withMessage("Name is required and must be a string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Name is required")
		.bail()
		.isLength({ min: 2, max: 100 })
		.withMessage("Name must be between 2 and 100 characters"),
	emailRule(),
	body("password")
		.isString()
		.withMessage("Password is required and must be a string")
		.bail()
		.notEmpty()
		.withMessage("Password is required")
		.bail()
		.custom((value) => value.trim().length > 0)
		.withMessage("Password cannot be only whitespace")
		.bail()
		.isLength({ min: 8, max: 72 })
		.withMessage("Password must be between 8 and 72 characters")
		.bail()
		.matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
		.withMessage("Password must contain at least one letter and one number"),
];

export const loginValidation = [
	emailRule(),
	body("password")
		.isString()
		.withMessage("Password is required and must be a string")
		.bail()
		.notEmpty()
		.withMessage("Password is required"),
];

export const updateProfileValidation = [
	body("name")
		.isString()
		.withMessage("Name is required and must be a string")
		.bail()
		.trim()
		.notEmpty()
		.withMessage("Name is required")
		.bail()
		.isLength({ min: 2, max: 100 })
		.withMessage("Name must be between 2 and 100 characters"),
];
