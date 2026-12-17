const MONTHS_SHORT = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

export const extractUtcDateKey = (value) => {
	if (!value) return "";
	if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
		return value.slice(0, 10);
	}
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) return "";
	return parsed.toISOString().slice(0, 10);
};

export const formatUtcDate = (value, fallback = "—") => {
	const key = extractUtcDateKey(value);
	if (!key) return fallback;
	const [year, month, day] = key.split("-").map(Number);
	return `${MONTHS_SHORT[month - 1]} ${day}, ${year}`;
};

export const formatLocalDate = (value, fallback = "—") => {
	if (!value) return fallback;
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) return fallback;
	return parsed.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

export const getTodayDateInput = () => {
	const now = new Date();
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
};

export const getDaysUntilUtcDate = (value) => {
	const key = extractUtcDateKey(value);
	if (!key) return null;
	const [year, month, day] = key.split("-").map(Number);
	const targetUtc = Date.UTC(year, month - 1, day);
	const now = new Date();
	const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	return Math.round((targetUtc - todayUtc) / 86_400_000);
};

export const formatDaysRemaining = (value) => {
	const diff = getDaysUntilUtcDate(value);
	if (diff === null) return "";
	if (diff < 0) return `${Math.abs(diff)}d overdue`;
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	return `In ${diff}d`;
};

export const formatMonthLabel = (yearMonth) => {
	if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth;
	const [year, month] = yearMonth.split("-").map(Number);
	return `${MONTHS_SHORT[month - 1]} ${year}`;
};
