import api, { clearCsrfToken } from "./api";

export const registerRequest = async (payload) => {
	const { data } = await api.post("/auth/register", payload);
	return data;
};

export const loginRequest = async (payload) => {
	const { data } = await api.post("/auth/login", payload);
	return data;
};

export const logoutRequest = async () => {
	try {
		const { data } = await api.post("/auth/logout");
		return data;
	} finally {
		clearCsrfToken();
	}
};

export const getMeRequest = async () => {
	const { data } = await api.get("/auth/me");
	return data;
};

export const updateProfileRequest = async (payload) => {
	const { data } = await api.patch("/auth/me", payload);
	return data;
};
