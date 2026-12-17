import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { AUTH_COOKIE_NAME } from "../utils/cookies.js";

export const protect = async (req, _res, next) => {
	const token = req.cookies?.[AUTH_COOKIE_NAME];

	if (!token || typeof token !== "string") {
		return next(new AppError("Authentication required", 401));
	}

	if (!process.env.JWT_SECRET) {
		return next(new AppError("JWT_SECRET is not configured", 500));
	}

	let decoded;
	try {
		decoded = jwt.verify(token, process.env.JWT_SECRET);
	} catch (err) {
		if (err.name === "TokenExpiredError") {
			return next(new AppError("Authentication token has expired", 401));
		}
		if (err.name === "JsonWebTokenError") {
			return next(new AppError("Invalid authentication token", 401));
		}
		return next(new AppError("Invalid token", 401));
	}

	if (!decoded || typeof decoded !== "object" || !decoded.id || !mongoose.isValidObjectId(decoded.id)) {
		return next(new AppError("Invalid token payload", 401));
	}

	const user = await User.findById(decoded.id);

	if (!user) {
		return next(new AppError("User belonging to this token no longer exists", 401));
	}

	req.user = user;
	return next();
};
