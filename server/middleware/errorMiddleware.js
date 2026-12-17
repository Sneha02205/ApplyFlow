import AppError from "../utils/AppError.js";

export const notFoundHandler = (req, _res, next) => {
	next(new AppError(`Route not found: ${req.originalUrl}`, 404));
};

export const errorHandler = (err, _req, res, _next) => {
	// Malformed JSON request body
	if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
		return res.status(400).json({
			success: false,
			message: "Invalid JSON payload",
		});
	}

	// Mongoose validation error
	if (err.name === "ValidationError") {
		const errors = Object.values(err.errors).map((e) => ({
			field: e.path,
			message: e.message,
		}));
		return res.status(400).json({
			success: false,
			message: errors[0]?.message || "Validation failed",
			errors,
		});
	}

	// Mongoose invalid ObjectId / cast error
	if (err.name === "CastError") {
		return res.status(400).json({
			success: false,
			message: `Invalid ${err.path} format`,
		});
	}

	// MongoDB duplicate key error
	if (err.code === 11000) {
		const field = Object.keys(err.keyPattern || {})[0];
		const message =
			field === "email"
				? "An account with this email already exists"
				: "Duplicate record exists";
		return res.status(409).json({
			success: false,
			message,
		});
	}

	// JWT errors
	if (err.name === "JsonWebTokenError") {
		return res.status(401).json({
			success: false,
			message: "Invalid authentication token",
		});
	}

	if (err.name === "TokenExpiredError") {
		return res.status(401).json({
			success: false,
			message: "Authentication token has expired",
		});
	}

	// Known operational errors
	if (err.isOperational) {
		const payload = {
			success: false,
			message: err.message,
		};
		if (err.details) {
			payload.errors = err.details;
		}
		return res.status(err.statusCode).json(payload);
	}

	// Unexpected internal error - never leak details to clients
	if (process.env.NODE_ENV !== "test") {
		console.error("Unhandled server error:", err);
	}

	return res.status(500).json({
		success: false,
		message: "Internal server error",
	});
};
