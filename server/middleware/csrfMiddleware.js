import crypto from "node:crypto";
import AppError from "../utils/AppError.js";
import { CSRF_COOKIE_NAME } from "../utils/cookies.js";
import { getAllowedOrigins, isOriginAllowed } from "../utils/origins.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const generateCsrfToken = () => crypto.randomBytes(32).toString("hex");

const extractOriginFromReferer = (referer) => {
	try {
		return new URL(referer).origin;
	} catch {
		return null;
	}
};

export const csrfProtection = (req, _res, next) => {
	if (SAFE_METHODS.has(req.method)) {
		return next();
	}

	const allowedOrigins = getAllowedOrigins();
	const requestOrigin = req.get("origin");
	const requestReferer = req.get("referer");

	// Verify browser Origin / Referer against allowed CLIENT_URL when present
	if (requestOrigin) {
		if (!isOriginAllowed(requestOrigin, allowedOrigins)) {
			return next(new AppError("Invalid request origin", 403));
		}
	} else if (requestReferer) {
		const refererOrigin = extractOriginFromReferer(requestReferer);
		if (!refererOrigin || !isOriginAllowed(refererOrigin, allowedOrigins)) {
			return next(new AppError("Invalid request referer", 403));
		}
	}

	const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
	const headerToken = req.get("x-csrf-token");

	if (
		!cookieToken ||
		!headerToken ||
		typeof cookieToken !== "string" ||
		typeof headerToken !== "string"
	) {
		return next(new AppError("Invalid or missing CSRF token", 403));
	}

	const cookieBuf = Buffer.from(cookieToken, "utf8");
	const headerBuf = Buffer.from(headerToken, "utf8");

	if (
		cookieBuf.length === 0 ||
		cookieBuf.length !== headerBuf.length ||
		!crypto.timingSafeEqual(cookieBuf, headerBuf)
	) {
		return next(new AppError("Invalid or missing CSRF token", 403));
	}

	return next();
};
