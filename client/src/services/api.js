import axios from "axios";

const API_BASE_URL =
	import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const STATE_CHANGING_METHODS = new Set(["post", "put", "patch", "delete"]);

let csrfToken = null;
let csrfPromise = null;
let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
	unauthorizedHandler = handler;
};

export const clearCsrfToken = () => {
	csrfToken = null;
};

const api = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	timeout: 15000,
	headers: {
		"Content-Type": "application/json",
	},
});

export const ensureCsrfToken = async () => {
	if (csrfToken) return csrfToken;
	if (csrfPromise) return csrfPromise;

	csrfPromise = api
		.get("/auth/csrf-token")
		.then((res) => {
			csrfToken = res.data?.csrfToken || null;
			return csrfToken;
		})
		.finally(() => {
			csrfPromise = null;
		});

	return csrfPromise;
};

api.interceptors.request.use(async (config) => {
	const method = (config.method || "get").toLowerCase();
	if (STATE_CHANGING_METHODS.has(method)) {
		const token = await ensureCsrfToken();
		if (token) {
			config.headers = config.headers || {};
			config.headers["X-CSRF-Token"] = token;
		}
	}
	return config;
});

api.interceptors.response.use(
	(response) => {
		if (response.data?.csrfToken) {
			csrfToken = response.data.csrfToken;
		}
		return response;
	},
	async (error) => {
		const originalRequest = error.config;
		const status = error.response?.status;
		const message = error.response?.data?.message || "";

		// Refresh CSRF token once automatically if expired or rotated
		if (
			status === 403 &&
			message.toLowerCase().includes("csrf") &&
			originalRequest &&
			!originalRequest._csrfRetry
		) {
			originalRequest._csrfRetry = true;
			csrfToken = null;
			const freshToken = await ensureCsrfToken();
			if (freshToken) {
				originalRequest.headers = originalRequest.headers || {};
				originalRequest.headers["X-CSRF-Token"] = freshToken;
				return api(originalRequest);
			}
		}

		if (status === 401) {
			const url = originalRequest?.url || "";
			const isAuthCheckOrSubmit =
				url.includes("/auth/me") ||
				url.includes("/auth/login") ||
				url.includes("/auth/register") ||
				url.includes("/auth/logout");

			if (!isAuthCheckOrSubmit && unauthorizedHandler) {
				unauthorizedHandler();
			}
		}

		return Promise.reject(error);
	}
);

export const getApiErrorMessage = (
	error,
	fallback = "Something went wrong. Please try again."
) => {
	if (error?.response?.data?.message) {
		return error.response.data.message;
	}
	if (error?.code === "ECONNABORTED") {
		return "Request timed out. Please check your connection and try again.";
	}
	if (!error?.response) {
		return "Unable to reach the server. Please verify your connection.";
	}
	return fallback;
};

export default api;
