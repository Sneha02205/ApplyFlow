export const JOB_TYPES = ["Internship", "Full-time", "Part-time"];

export const WORK_MODES = ["Remote", "Onsite", "Hybrid"];

export const APPLICATION_STATUSES = [
	"Applied",
	"Assessment",
	"Interview",
	"Offer",
	"Rejected",
];

export const STATUS_STYLES = {
	Applied: {
		badge: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
		dot: "bg-indigo-500",
		chart: "#6366f1",
	},
	Assessment: {
		badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
		dot: "bg-amber-500",
		chart: "#f59e0b",
	},
	Interview: {
		badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
		dot: "bg-violet-500",
		chart: "#8b5cf6",
	},
	Offer: {
		badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
		dot: "bg-emerald-500",
		chart: "#10b981",
	},
	Rejected: {
		badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
		dot: "bg-rose-500",
		chart: "#f43f5e",
	},
};

export const SORT_OPTIONS = [
	{ label: "Newest Applied", sortBy: "applicationDate", sortOrder: "desc" },
	{ label: "Oldest Applied", sortBy: "applicationDate", sortOrder: "asc" },
	{ label: "Soonest Deadline", sortBy: "deadline", sortOrder: "asc" },
	{ label: "Latest Deadline", sortBy: "deadline", sortOrder: "desc" },
];
