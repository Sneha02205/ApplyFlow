import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { getApiErrorMessage } from "../services/api";
import { getApplicationsRequest } from "../services/applicationService";
import { extractUtcDateKey } from "../utils/dateUtils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

const toDateKey = (year, monthIndex, day) => {
	const m = String(monthIndex + 1).padStart(2, "0");
	const d = String(day).padStart(2, "0");
	return `${year}-${m}-${d}`;
};

export const CalendarPage = () => {
	const [today] = useState(() => new Date());
	const todayKey = toDateKey(
		today.getFullYear(),
		today.getMonth(),
		today.getDate()
	);

	const [viewDate, setViewDate] = useState(
		() => new Date(today.getFullYear(), today.getMonth(), 1)
	);
	const [applications, setApplications] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const fetchAllApplications = useCallback(async () => {
		const collected = [];
		let currentPage = 1;
		let hasMore = true;

		while (hasMore && currentPage <= 10) {
			const data = await getApplicationsRequest({
				page: currentPage,
				limit: 50,
			});
			collected.push(...(data.applications || []));
			hasMore = Boolean(data.pagination?.hasNextPage);
			currentPage += 1;
		}
		return collected;
	}, []);

	const loadAllApplications = useCallback(async () => {
		setIsLoading(true);
		setError("");
		try {
			const collected = await fetchAllApplications();
			setApplications(collected);
		} catch (err) {
			setError(getApiErrorMessage(err, "Unable to load calendar events."));
		} finally {
			setIsLoading(false);
		}
	}, [fetchAllApplications]);

	useEffect(() => {
		let active = true;
		fetchAllApplications()
			.then((collected) => {
				if (active) setApplications(collected);
			})
			.catch((err) => {
				if (active) {
					setError(getApiErrorMessage(err, "Unable to load calendar events."));
				}
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, [fetchAllApplications]);

	const eventsByDate = useMemo(() => {
		const map = new Map();
		const pushEvent = (dateKey, event) => {
			if (!dateKey) return;
			const list = map.get(dateKey) || [];
			list.push(event);
			map.set(dateKey, list);
		};

		for (const app of applications) {
			const interviewKey = extractUtcDateKey(app.interviewDate);
			if (interviewKey) {
				pushEvent(interviewKey, {
					id: `int-${app._id}`,
					appId: app._id,
					type: "interview",
					companyName: app.companyName,
					jobTitle: app.jobTitle,
				});
			}
			const deadlineKey = extractUtcDateKey(app.deadline);
			if (deadlineKey) {
				pushEvent(deadlineKey, {
					id: `dl-${app._id}`,
					appId: app._id,
					type: "deadline",
					companyName: app.companyName,
					jobTitle: app.jobTitle,
				});
			}
		}
		return map;
	}, [applications]);

	const year = viewDate.getFullYear();
	const monthIndex = viewDate.getMonth();
	const firstDayWeekday = new Date(year, monthIndex, 1).getDay();
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

	const cells = [];
	for (let i = 0; i < firstDayWeekday; i += 1) {
		cells.push(null);
	}
	for (let day = 1; day <= daysInMonth; day += 1) {
		const key = toDateKey(year, monthIndex, day);
		cells.push({
			day,
			key,
			events: eventsByDate.get(key) || [],
		});
	}

	const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
	const monthEvents = Array.from(eventsByDate.entries())
		.filter(([key]) => key.startsWith(monthPrefix))
		.sort(([a], [b]) => a.localeCompare(b));

	if (isLoading) {
		return <LoadingSpinner label="Loading schedule calendar..." />;
	}

	if (error) {
		return (
			<ErrorState
				title="Calendar unavailable"
				message={error}
				onRetry={loadAllApplications}
			/>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header & Controls */}
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
				<div>
					<h1 className="text-2xl font-bold tracking-tight text-slate-900">
						Schedule Calendar
					</h1>
					<p className="mt-1 text-sm text-slate-600">
						Track your upcoming interview dates and application deadlines by month.
					</p>
				</div>

				<div className="flex items-center gap-2">
					<button
						type="button"
						onClick={() => setViewDate(new Date(year, monthIndex - 1, 1))}
						className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
						aria-label="Previous month"
					>
						<ChevronLeft className="h-4 w-4" />
					</button>
					<button
						type="button"
						onClick={() =>
							setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))
						}
						className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
					>
						Today
					</button>
					<span className="min-w-36 text-center text-sm font-semibold text-slate-900">
						{MONTH_NAMES[monthIndex]} {year}
					</span>
					<button
						type="button"
						onClick={() => setViewDate(new Date(year, monthIndex + 1, 1))}
						className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
						aria-label="Next month"
					>
						<ChevronRight className="h-4 w-4" />
					</button>
				</div>
			</div>

			{/* Legend */}
			<div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
				<span className="inline-flex items-center gap-2">
					<span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
					Interview Date
				</span>
				<span className="inline-flex items-center gap-2">
					<span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
					Application Deadline
				</span>
			</div>

			{/* Desktop Month Grid */}
			<div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:block">
				<div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
					{WEEKDAYS.map((day) => (
						<div
							key={day}
							className="px-3 py-2.5 text-center text-xs font-semibold tracking-wide text-slate-500 uppercase"
						>
							{day}
						</div>
					))}
				</div>

				<div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
					{cells.map((cell, index) => {
						if (!cell) {
							return <div key={`empty-${index}`} className="min-h-28 bg-slate-50/40" />;
						}
						const isToday = cell.key === todayKey;
						return (
							<div
								key={cell.key}
								className={`min-h-28 p-2 ${isToday ? "bg-indigo-50/40" : "bg-white"}`}
							>
								<div className="flex items-center justify-between">
									<span
										className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
											isToday
												? "bg-indigo-600 text-white"
												: "text-slate-700"
										}`}
									>
										{cell.day}
									</span>
								</div>

								<div className="mt-1.5 space-y-1">
									{cell.events.map((ev) => (
										<Link
											key={ev.id}
											to={`/applications/${ev.appId}`}
											title={`${ev.type === "interview" ? "Interview" : "Deadline"}: ${ev.companyName} — ${ev.jobTitle}`}
											className={`block truncate rounded-md px-1.5 py-1 text-[11px] font-medium transition ${
												ev.type === "interview"
													? "bg-violet-50 text-violet-700 hover:bg-violet-100"
													: "bg-amber-50 text-amber-800 hover:bg-amber-100"
											}`}
										>
											{ev.type === "interview" ? "Interview: " : "Due: "}
											{ev.companyName}
										</Link>
									))}
								</div>
							</div>
						);
					})}
				</div>
			</div>

			{/* Month Agenda List (primary view on mobile, helpful summary on desktop) */}
			<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
				<h2 className="text-base font-semibold text-slate-900">
					Events in {MONTH_NAMES[monthIndex]} {year}
				</h2>
				{monthEvents.length === 0 ? (
					<div className="mt-4">
						<EmptyState
							icon={CalendarIcon}
							title="No dates scheduled this month"
							description="Add interview dates or application deadlines to any job application to see them on your calendar."
						/>
					</div>
				) : (
					<div className="mt-4 space-y-2.5">
						{monthEvents.map(([dateKey, items]) => (
							<div
								key={dateKey}
								className="flex flex-col gap-2 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"
							>
								<span className="text-xs font-semibold text-slate-500">
									{dateKey}
								</span>
								<div className="flex flex-1 flex-wrap gap-2 sm:justify-end">
									{items.map((ev) => (
										<Link
											key={ev.id}
											to={`/applications/${ev.appId}`}
											className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
												ev.type === "interview"
													? "bg-violet-50 text-violet-700 hover:bg-violet-100"
													: "bg-amber-50 text-amber-800 hover:bg-amber-100"
											}`}
										>
											<span
												className={`h-1.5 w-1.5 rounded-full ${
													ev.type === "interview"
														? "bg-violet-600"
														: "bg-amber-500"
												}`}
											/>
											{ev.type === "interview" ? "Interview" : "Deadline"} ·{" "}
											{ev.companyName} ({ev.jobTitle})
										</Link>
									))}
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
};
