import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import {
	AUTH_COOKIE_NAME,
	CSRF_COOKIE_NAME,
	getAuthCookieOptions,
	getClearCookieOptions,
	getCsrfCookieOptions,
} from "../utils/cookies.js";
import { generateCsrfToken } from "../middleware/csrfMiddleware.js";

const formatUser = (user) => ({
	id: user._id,
	name: user.name,
	email: user.email,
	createdAt: user.createdAt,
});

const issueSessionCookies = (res, userId) => {
	if (!process.env.JWT_SECRET) {
		throw new AppError("JWT_SECRET is not configured", 500);
	}

	const jwtToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
		expiresIn: "7d",
	});
	const csrfToken = generateCsrfToken();

	res.cookie(AUTH_COOKIE_NAME, jwtToken, getAuthCookieOptions());
	res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

	return csrfToken;
};

export const getCsrfToken = (req, res) => {
	const existing = req.cookies?.[CSRF_COOKIE_NAME];
	const csrfToken =
		typeof existing === "string" && existing.length >= 32
			? existing
			: generateCsrfToken();

	res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

	return res.status(200).json({
		success: true,
		csrfToken,
	});
};

export const registerUser = async (req, res, next) => {
	try {
		const { name, email, password } = req.body;

		const existingUser = await User.findOne({ email });
		if (existingUser) {
			throw new AppError("An account with this email already exists", 409);
		}

		const hashedPassword = await bcrypt.hash(password, 12);
		const user = await User.create({
			name,
			email,
			password: hashedPassword,
		});

		const csrfToken = issueSessionCookies(res, user._id);

		return res.status(201).json({
			success: true,
			message: "Account created successfully",
			csrfToken,
			user: formatUser(user),
		});
	} catch (err) {
		if (err.code === 11000) {
			return next(new AppError("An account with this email already exists", 409));
		}
		return next(err);
	}
};

export const loginUser = async (req, res, next) => {
	try {
		const { email, password } = req.body;

		const user = await User.findOne({ email }).select("+password");
		if (!user) {
			throw new AppError("Invalid email or password", 401);
		}

		const isPasswordMatch = await bcrypt.compare(password, user.password);
		if (!isPasswordMatch) {
			throw new AppError("Invalid email or password", 401);
		}

		const csrfToken = issueSessionCookies(res, user._id);

		return res.status(200).json({
			success: true,
			message: "Logged in successfully",
			csrfToken,
			user: formatUser(user),
		});
	} catch (err) {
		return next(err);
	}
};

export const logoutUser = (_req, res) => {
	const clearOptions = getClearCookieOptions();
	res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
	res.clearCookie(CSRF_COOKIE_NAME, clearOptions);

	return res.status(200).json({
		success: true,
		message: "Logged out successfully",
	});
};

export const getCurrentUser = (req, res) => {
	return res.status(200).json({
		success: true,
		user: formatUser(req.user),
	});
};

export const updateCurrentUser = async (req, res, next) => {
	try {
		const user = await User.findByIdAndUpdate(
			req.user._id,
			{ $set: { name: req.body.name } },
			{ returnDocument: "after", runValidators: true }
		);

		if (!user) {
			throw new AppError("User not found", 404);
		}

		return res.status(200).json({
			success: true,
			message: "Profile updated successfully",
			user: formatUser(user),
		});
	} catch (err) {
		return next(err);
	}
};
