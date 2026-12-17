export const pickAllowedFields = (source, allowedFields) => {
	const result = {};
	if (!source || typeof source !== "object" || Array.isArray(source)) {
		return result;
	}

	for (const field of allowedFields) {
		if (Object.hasOwn(source, field) && source[field] !== undefined) {
			result[field] = source[field];
		}
	}

	return result;
};

export const escapeRegex = (value) =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
