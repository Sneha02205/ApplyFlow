import api from "./api";

export const getDashboardStatsRequest = async () => {
	const tzOffset = new Date().getTimezoneOffset();
	const { data } = await api.get("/dashboard/stats", {
		params: { tzOffset },
	});
	return data;
};
