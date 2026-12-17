export const getAllowedOrigins = () => {
	const raw = process.env.CLIENT_URL || "";
	return raw
		.split(",")
		.map((origin) => origin.trim().replace(/\/+$/, ""))
		.filter(Boolean);
};

export const isOriginAllowed = (origin, allowedOrigins = getAllowedOrigins()) => {
	if (!origin) return false;
	const normalized = origin.trim().replace(/\/+$/, "");
	return allowedOrigins.includes(normalized);
};
