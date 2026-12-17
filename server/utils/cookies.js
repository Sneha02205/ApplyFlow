const ALLOWED_SAME_SITE = new Set(["strict", "lax", "none"]);

export const AUTH_COOKIE_NAME = "token";
export const CSRF_COOKIE_NAME = "af_csrf";

export const getCookieSecuritySettings = () => {
	const isProduction = process.env.NODE_ENV === "production";
	const configuredSameSite = (process.env.COOKIE_SAME_SITE || "lax")
		.trim()
		.toLowerCase();

	const sameSite = ALLOWED_SAME_SITE.has(configuredSameSite)
		? configuredSameSite
		: "lax";

	// Browsers reject SameSite=None cookies unless Secure is also true.
	const secure = isProduction || sameSite === "none";

	return {
		httpOnly: true,
		secure,
		sameSite,
		path: "/",
	};
};

export const getAuthCookieOptions = (maxAgeMs = 7 * 24 * 60 * 60 * 1000) => ({
	...getCookieSecuritySettings(),
	maxAge: maxAgeMs,
});

export const getCsrfCookieOptions = (maxAgeMs = 7 * 24 * 60 * 60 * 1000) => ({
	...getCookieSecuritySettings(),
	maxAge: maxAgeMs,
});

export const getClearCookieOptions = () => getCookieSecuritySettings();
