import api from "./api";

export const getApplicationsRequest = async (params = {}) => {
	const cleanParams = Object.fromEntries(
		Object.entries(params).filter(
			([, value]) => value !== undefined && value !== null && value !== ""
		)
	);
	const { data } = await api.get("/applications", { params: cleanParams });
	return data;
};

export const getApplicationByIdRequest = async (id) => {
	const { data } = await api.get(`/applications/${id}`);
	return data;
};

export const createApplicationRequest = async (payload) => {
	const { data } = await api.post("/applications", payload);
	return data;
};

export const updateApplicationRequest = async (id, payload) => {
	const { data } = await api.patch(`/applications/${id}`, payload);
	return data;
};

export const deleteApplicationRequest = async (id) => {
	const { data } = await api.delete(`/applications/${id}`);
	return data;
};
