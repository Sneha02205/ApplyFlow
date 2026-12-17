import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import AppError from "./utils/AppError.js";
import { getAllowedOrigins, isOriginAllowed } from "./utils/origins.js";

const createApp = () => {
	const app = express();

	if (process.env.NODE_ENV === "production") {
		// Required behind reverse proxies (e.g. Render/Railway) for Secure cookies
		app.set("trust proxy", 1);
	}

	// Security headers via Helmet (cross-origin CORP allows separate Vercel frontend origin)
	app.use(
		helmet({
			crossOriginEmbedderPolicy: false,
			crossOriginResourcePolicy: { policy: "cross-origin" },
			contentSecurityPolicy: {
				directives: {
					defaultSrc: ["'self'"],
					connectSrc: ["'self'", "https:"],
					imgSrc: ["'self'", "data:", "https:"],
					scriptSrc: ["'self'"],
					styleSrc: ["'self'", "'unsafe-inline'"],
					fontSrc: ["'self'", "data:"],
					objectSrc: ["'none'"],
					frameAncestors: ["'none'"],
					baseUri: ["'self'"],
				},
			},
		})
	);

	// CORS middleware applied before rate limiters and routes so all responses (including /api/health and 429) carry CORS policy
	app.use(
		cors({
			origin: (origin, callback) => {
				const allowedOrigins = getAllowedOrigins();
				if (!origin || isOriginAllowed(origin, allowedOrigins)) {
					return callback(null, true);
				}
				return callback(new AppError("Not allowed by CORS", 403));
			},
			credentials: true,
			methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
			allowedHeaders: ["Content-Type", "X-CSRF-Token"],
		})
	);

	// General API rate limiting: 500 requests per 15 minutes per IP
	const generalLimiter = rateLimit({
		windowMs: 15 * 60 * 1000,
		max: 500,
		message: {
			success: false,
			message: "Too many requests. Please try again later.",
		},
		standardHeaders: true,
		legacyHeaders: false,
	});

	// Stricter brute-force protection on login and registration endpoints
	const createAuthMutationLimiter = () =>
		rateLimit({
			windowMs: 15 * 60 * 1000,
			max: 25,
			message: {
				success: false,
				message: "Too many authentication attempts. Please try again later.",
			},
			standardHeaders: true,
			legacyHeaders: false,
		});

	const loginLimiter = createAuthMutationLimiter();
	const registerLimiter = createAuthMutationLimiter();

	// Health check route (exempt from rate limiting for Render health checks)
	app.get("/api/health", (_req, res) => {
		res.status(200).json({
			success: true,
			message: "ApplyFlow API is running!",
		});
	});

	app.use("/api/auth/login", loginLimiter);
	app.use("/api/auth/register", registerLimiter);

	// Apply general rate limiting to all remaining routes except /api/health
	app.use((req, res, next) => {
		if (
			req.path === "/api/health" ||
			req.path === "/api/auth/login" ||
			req.path === "/api/auth/register"
		) {
			return next();
		}
		return generalLimiter(req, res, next);
	});

	app.use(express.json({ limit: "1mb" }));
	app.use(cookieParser());

	// Authentication, Application & Dashboard routes
	app.use("/api/auth", authRoutes);
	app.use("/api/applications", applicationRoutes);
	app.use("/api/dashboard", dashboardRoutes);

	// 404 and centralized error handling
	app.use(notFoundHandler);
	app.use(errorHandler);

	return app;
};

export default createApp;
