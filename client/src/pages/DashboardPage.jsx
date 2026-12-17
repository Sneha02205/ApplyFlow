import { useCallback, useEffect, useState } from "react";
import {
	ArrowRight,
	Award,
	Briefcase,
	Calendar,
	CalendarClock,
	Clock,
	Plus,
	TrendingUp,
	Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { ApplicationFormModal } from "../components/applications/ApplicationFormModal";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { StatusBadge } from "../components/common/StatusBadge";
import { STATUS_STYLES } from "../constants/applicationOptions";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";
import { getDashboardStatsRequest } from "../services/dashboardService";
import {
	formatDaysRemaining,
	formatMonthLabel,
	formatUtcDate,
} from "../utils/dateUtils";

export const DashboardPage = () => {
	const { user } = useAuth();
	const [stats, setStats] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [isAddModalOpen, setIsAddModalOpen] = useState(false);

	const fetchStats = useCallback(async () => {
		setIsLoading(true);
		setError("");
		try {
			const data = await getDashboardStatsRequest();
			setStats(data.stats);
		} catch (err) {
			setError(getApiErrorMessage(err, "Unable to load dashboard statistics."));
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		let active = true;
		getDashboardStatsRequest()
			.then((data) => {
				if (active) setStats(data.stats);
			})
			.catch((err) => {
				if (active) {
					setError(getApiErrorMessage(err, "Unable to load dashboard statistics."));
				}
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, []);

	const firstName = user?.name?.split(" ")[0] || "there";

	if (isLoading) {
		return <LoadingSpinner label="Loading your dashboard..." />;
	}

	if (error) {
		return <ErrorState title="Dashboard unavailable" message={error} onRetry={fetchStats} />;
	}

	const summary = stats?.summary || {
		totalApplications: 0,
		activeApplications: 0,
		interviewsCount: 0,
		upcomingInterviewsCount: 0,
		offersCount: 0,
		upcomingDeadlinesCount: 0,
		responseRate: 0,
		interviewRate: 0,
		offerRate: 0,
	};

	const statusData = stats?.statusBreakdown || [];
	const trendData = (stats?.applicationTrend || []).map((item) => ({
		...item,
		label: formatMonthLabel(item.month),
	}));

	const statCards = [
		{
			label: "Total Applications",
			value: summary.totalApplications,
			subtext: `${summary.activeApplications} active in pipeline`,
			icon: Briefcase,
			tone: "bg-indigo-50 text-indigo-600",
		},
		{
			label: "Interviews",
			value: summary.interviewsCount,
			subtext: `${summary.upcomingInterviewsCount} upcoming scheduled`,
			icon: Users,
			tone: "bg-violet-50 text-violet-600",
		},
		{
			label: "Offers Received",
			value: summary.offersCount,
			subtext: `${summary.offerRate}% offer rate`,
			icon: Award,
			tone: "bg-emerald-50 text-emerald-600",
		},
		{
			label: "Upcoming Deadlines",
			value: summary.upcomingDeadlinesCount,
			subtext: "Open roles needing action",
			icon: CalendarClock,
			tone: "bg-amber-50 text-amber-600",
		},
	];

	return (
		<div className="space-y-6">
			{/* Welcome Header */}
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
				<div>
					<h1 className="text-2xl font-bold tracking-tight text-slate-900">
						Welcome back, {firstName}
					</h1>
					<p className="mt-1 text-sm text-slate-600">
						Here&apos;s an overview of your job search progress and upcoming milestones.
					</p>
				</div>
				<button
					type="button"
					onClick={() => setIsAddModalOpen(true)}
					className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4" />
					Add Application
				</button>
			</div>

			{/* Statistics Cards */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{statCards.map(({ label, value, subtext, icon: Icon, tone }) => (
					<div
						key={label}
						className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300"
					>
						<div className="flex items-start justify-between">
							<div>
								<p className="text-sm font-medium text-slate-500">{label}</p>
								<p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
									{value}
								</p>
							</div>
							<span
								className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}
							>
								<Icon className="h-5 w-5" />
							</span>
						</div>
						<p className="mt-3 text-xs font-medium text-slate-500">{subtext}</p>
					</div>
				))}
			</div>

			{/* Empty Dashboard Onboarding CTA */}
			{summary.totalApplications === 0 ? (
				<EmptyState
					icon={Briefcase}
					title="No applications tracked yet"
					description="Add your first internship or job application to unlock live status charts, deadline reminders, and conversion metrics."
					actionLabel="Add Your First Application"
					onAction={() => setIsAddModalOpen(true)}
				/>
			) : (
				<>
					{/* Conversion Strip */}
					<div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:grid-cols-3">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
								<TrendingUp className="h-5 w-5" />
							</div>
							<div>
								<p className="text-xs font-medium text-slate-500">
									Response Rate
								</p>
								<p className="text-lg font-bold text-slate-900">
									{summary.responseRate}%
								</p>
							</div>
						</div>
						<div className="flex items-center gap-3 border-t border-slate-100 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
								<Users className="h-5 w-5" />
							</div>
							<div>
								<p className="text-xs font-medium text-slate-500">
									Interview Conversion
								</p>
								<p className="text-lg font-bold text-slate-900">
									{summary.interviewRate}%
								</p>
							</div>
						</div>
						<div className="flex items-center gap-3 border-t border-slate-100 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
								<Award className="h-5 w-5" />
							</div>
							<div>
								<p className="text-xs font-medium text-slate-500">Offer Rate</p>
								<p className="text-lg font-bold text-slate-900">
									{summary.offerRate}%
								</p>
							</div>
						</div>
					</div>

					{/* Charts Row */}
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
							<div className="mb-4 flex items-center justify-between">
								<div>
									<h2 className="text-base font-semibold text-slate-900">
										Applications by Status
									</h2>
									<p className="text-xs text-slate-500">
										Current distribution across hiring stages
									</p>
								</div>
							</div>
							<div className="h-64 w-full">
								<ResponsiveContainer width="100%" height="100%">
									<BarChart
										data={statusData}
										margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
									>
										<CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
										<XAxis
											dataKey="status"
											tick={{ fontSize: 12, fill: "#64748b" }}
											axisLine={false}
											tickLine={false}
										/>
										<YAxis
											allowDecimals={false}
											tick={{ fontSize: 12, fill: "#64748b" }}
											axisLine={false}
											tickLine={false}
										/>
										<Tooltip
											cursor={{ fill: "#f8fafc" }}
											contentStyle={{
												borderRadius: "12px",
												borderColor: "#e2e8f0",
												fontSize: "12px",
											}}
										/>
										<Bar dataKey="count" name="Applications" radius={[8, 8, 0, 0]} maxBarSize={48}>
											{statusData.map((entry) => (
												<Cell
													key={entry.status}
													fill={STATUS_STYLES[entry.status]?.chart || "#6366f1"}
												/>
											))}
										</Bar>
									</BarChart>
								</ResponsiveContainer>
							</div>
						</div>

						<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
							<div className="mb-4 flex items-center justify-between">
								<div>
									<h2 className="text-base font-semibold text-slate-900">
										Application Activity
									</h2>
									<p className="text-xs text-slate-500">
										Monthly volume over the last 6 months
									</p>
								</div>
							</div>
							{trendData.length === 0 ? (
								<div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
									No application activity recorded in the last 6 months.
								</div>
							) : (
								<div className="h-64 w-full">
									<ResponsiveContainer width="100%" height="100%">
										<AreaChart
											data={trendData}
											margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
										>
											<defs>
												<linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
													<stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
													<stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
												</linearGradient>
											</defs>
											<CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
											<XAxis
												dataKey="label"
												tick={{ fontSize: 12, fill: "#64748b" }}
												axisLine={false}
												tickLine={false}
											/>
											<YAxis
												allowDecimals={false}
												tick={{ fontSize: 12, fill: "#64748b" }}
												axisLine={false}
												tickLine={false}
											/>
											<Tooltip
												contentStyle={{
													borderRadius: "12px",
													borderColor: "#e2e8f0",
													fontSize: "12px",
												}}
											/>
											<Area
												type="monotone"
												dataKey="count"
												name="Applications"
												stroke="#4f46e5"
												strokeWidth={2.5}
												fill="url(#trendGradient)"
											/>
										</AreaChart>
									</ResponsiveContainer>
								</div>
							)}
						</div>
					</div>
				</>
			)}

			{/* Lists & Quick Actions */}
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				{/* Recent Applications */}
				<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-1">
					<div className="mb-4 flex items-center justify-between">
						<h2 className="text-base font-semibold text-slate-900">
							Recent Applications
						</h2>
						<Link
							to="/applications"
							className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
						>
							View all
							<ArrowRight className="h-3.5 w-3.5" />
						</Link>
					</div>
					{stats?.recentApplications?.length === 0 ? (
						<p className="py-8 text-center text-sm text-slate-500">
							No recent applications yet.
						</p>
					) : (
						<div className="space-y-3">
							{stats.recentApplications.map((app) => (
								<Link
									key={app._id}
									to={`/applications/${app._id}`}
									className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-slate-50"
								>
									<div className="min-w-0">
										<p className="truncate text-sm font-semibold text-slate-900">
											{app.companyName}
										</p>
										<p className="truncate text-xs text-slate-500">
											{app.jobTitle} · {formatUtcDate(app.applicationDate)}
										</p>
									</div>
									<StatusBadge status={app.applicationStatus} />
								</Link>
							))}
						</div>
					)}
				</div>

				{/* Upcoming Deadlines */}
				<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-1">
					<div className="mb-4 flex items-center justify-between">
						<h2 className="text-base font-semibold text-slate-900">
							Upcoming Deadlines
						</h2>
						<Link
							to="/calendar"
							className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
						>
							Calendar
							<ArrowRight className="h-3.5 w-3.5" />
						</Link>
					</div>
					{stats?.upcomingDeadlines?.length === 0 ? (
						<p className="py-8 text-center text-sm text-slate-500">
							No upcoming deadlines on your list.
						</p>
					) : (
						<div className="space-y-3">
							{stats.upcomingDeadlines.map((app) => (
								<Link
									key={app._id}
									to={`/applications/${app._id}`}
									className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-amber-200 hover:bg-amber-50/30"
								>
									<div className="min-w-0">
										<p className="truncate text-sm font-semibold text-slate-900">
											{app.companyName}
										</p>
										<p className="truncate text-xs text-slate-500">
											{app.jobTitle}
										</p>
									</div>
									<div className="shrink-0 text-right">
										<span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
											<Clock className="h-3 w-3" />
											{formatDaysRemaining(app.deadline)}
										</span>
										<p className="mt-1 text-[11px] text-slate-500">
											{formatUtcDate(app.deadline)}
										</p>
									</div>
								</Link>
							))}
						</div>
					)}
				</div>

				{/* Upcoming Interviews & Quick Actions */}
				<div className="space-y-6 lg:col-span-1">
					<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
						<div className="mb-4 flex items-center justify-between">
							<h2 className="text-base font-semibold text-slate-900">
								Upcoming Interviews
							</h2>
							<Link
								to="/applications?status=Interview"
								className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
							>
								Filter
								<ArrowRight className="h-3.5 w-3.5" />
							</Link>
						</div>
						{stats?.upcomingInterviews?.length === 0 ? (
							<p className="py-5 text-center text-sm text-slate-500">
								No interviews scheduled yet.
							</p>
						) : (
							<div className="space-y-3">
								{stats.upcomingInterviews.map((app) => (
									<Link
										key={app._id}
										to={`/applications/${app._id}`}
										className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-violet-200 hover:bg-violet-50/30"
									>
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-slate-900">
												{app.companyName}
											</p>
											<p className="truncate text-xs text-slate-500">
												{app.jobTitle}
											</p>
										</div>
										<div className="shrink-0 text-right">
											<span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
												<Calendar className="h-3 w-3" />
												{formatDaysRemaining(app.interviewDate)}
											</span>
											<p className="mt-1 text-[11px] text-slate-500">
												{formatUtcDate(app.interviewDate)}
											</p>
										</div>
									</Link>
								))}
							</div>
						)}
					</div>

					{/* Quick Actions */}
					<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
						<h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
						<div className="mt-3 grid grid-cols-2 gap-2.5">
							<button
								type="button"
								onClick={() => setIsAddModalOpen(true)}
								className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
							>
								<Plus className="h-3.5 w-3.5" />
								New Entry
							</button>
							<Link
								to="/applications"
								className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
							>
								<Briefcase className="h-3.5 w-3.5" />
								Manage All
							</Link>
						</div>
					</div>
				</div>
			</div>

			<ApplicationFormModal
				isOpen={isAddModalOpen}
				onClose={() => setIsAddModalOpen(false)}
				onSuccess={fetchStats}
			/>
		</div>
	);
};
