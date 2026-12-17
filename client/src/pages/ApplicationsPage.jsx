import { useCallback, useEffect, useState } from "react";
import {
	Briefcase,
	ChevronLeft,
	ChevronRight,
	Edit2,
	Eye,
	MapPin,
	Plus,
	Search,
	Trash2,
	X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { ApplicationFormModal } from "../components/applications/ApplicationFormModal";
import { ConfirmModal } from "../components/common/ConfirmModal";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { StatusBadge } from "../components/common/StatusBadge";
import {
	APPLICATION_STATUSES,
	JOB_TYPES,
	SORT_OPTIONS,
	WORK_MODES,
} from "../constants/applicationOptions";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import {
	deleteApplicationRequest,
	getApplicationsRequest,
} from "../services/applicationService";
import { formatUtcDate } from "../utils/dateUtils";

export const ApplicationsPage = () => {
	const { showToast } = useToast();
	const [searchParams, setSearchParams] = useSearchParams();

	const [searchInput, setSearchInput] = useState(
		() => searchParams.get("search") || ""
	);
	const [debouncedSearch, setDebouncedSearch] = useState(
		() => searchParams.get("search") || ""
	);
	const [statusFilter, setStatusFilter] = useState(
		() => searchParams.get("status") || ""
	);
	const [jobTypeFilter, setJobTypeFilter] = useState(
		() => searchParams.get("jobType") || ""
	);
	const [workModeFilter, setWorkModeFilter] = useState(
		() => searchParams.get("workMode") || ""
	);
	const [sortKey, setSortKey] = useState("applicationDate:desc");
	const [page, setPage] = useState(1);

	const [applications, setApplications] = useState([]);
	const [pagination, setPagination] = useState({
		total: 0,
		page: 1,
		limit: 10,
		totalPages: 0,
		hasNextPage: false,
		hasPrevPage: false,
	});
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const [formModalOpen, setFormModalOpen] = useState(false);
	const [editingApp, setEditingApp] = useState(null);
	const [deletingApp, setDeletingApp] = useState(null);
	const [isDeleting, setIsDeleting] = useState(false);

	// Sync external URL ?search= or ?status= changes during render without effect cascades
	const urlSearch = searchParams.get("search") || "";
	const urlStatus = searchParams.get("status") || "";
	const [prevUrlKey, setPrevUrlKey] = useState(`${urlSearch}|${urlStatus}`);
	const currentUrlKey = `${urlSearch}|${urlStatus}`;
	if (currentUrlKey !== prevUrlKey) {
		setPrevUrlKey(currentUrlKey);
		setSearchInput(urlSearch);
		setDebouncedSearch(urlSearch);
		setStatusFilter(urlStatus);
		setPage(1);
	}

	// Debounce user typing in search input
	useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedSearch((prev) => {
				const trimmed = searchInput.trim();
				if (prev !== trimmed) {
					setPage(1);
				}
				return trimmed;
			});
		}, 300);
		return () => clearTimeout(timer);
	}, [searchInput]);

	const fetchApplications = useCallback(async () => {
		setIsLoading(true);
		setError("");
		const [sortBy, sortOrder] = sortKey.split(":");

		try {
			const data = await getApplicationsRequest({
				search: debouncedSearch,
				status: statusFilter,
				jobType: jobTypeFilter,
				workMode: workModeFilter,
				sortBy,
				sortOrder,
				page,
				limit: 10,
			});
			setApplications(data.applications || []);
			setPagination(
				data.pagination || {
					total: 0,
					page: 1,
					limit: 10,
					totalPages: 0,
					hasNextPage: false,
					hasPrevPage: false,
				}
			);
		} catch (err) {
			setError(getApiErrorMessage(err, "Unable to load applications."));
		} finally {
			setIsLoading(false);
		}
	}, [
		debouncedSearch,
		statusFilter,
		jobTypeFilter,
		workModeFilter,
		sortKey,
		page,
	]);

	useEffect(() => {
		let active = true;
		const [sortBy, sortOrder] = sortKey.split(":");

		getApplicationsRequest({
			search: debouncedSearch,
			status: statusFilter,
			jobType: jobTypeFilter,
			workMode: workModeFilter,
			sortBy,
			sortOrder,
			page,
			limit: 10,
		})
			.then((data) => {
				if (!active) return;
				setApplications(data.applications || []);
				setPagination(
					data.pagination || {
						total: 0,
						page: 1,
						limit: 10,
						totalPages: 0,
						hasNextPage: false,
						hasPrevPage: false,
					}
				);
				setError("");
			})
			.catch((err) => {
				if (active) {
					setError(getApiErrorMessage(err, "Unable to load applications."));
				}
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});

		return () => {
			active = false;
		};
	}, [
		debouncedSearch,
		statusFilter,
		jobTypeFilter,
		workModeFilter,
		sortKey,
		page,
	]);

	const hasActiveFilters = Boolean(
		debouncedSearch || statusFilter || jobTypeFilter || workModeFilter
	);

	const clearFilters = () => {
		setSearchInput("");
		setDebouncedSearch("");
		setStatusFilter("");
		setJobTypeFilter("");
		setWorkModeFilter("");
		setSortKey("applicationDate:desc");
		setPage(1);
		setSearchParams({});
	};

	const handleDeleteConfirm = async () => {
		if (!deletingApp || isDeleting) return;
		setIsDeleting(true);
		try {
			await deleteApplicationRequest(deletingApp._id);
			showToast("Application deleted successfully");
			window.dispatchEvent(new Event("applyflow:data-changed"));
			setDeletingApp(null);

			// Step back a page if we just deleted the last item on a later page
			if (applications.length === 1 && page > 1) {
				setPage((prev) => prev - 1);
			} else {
				fetchApplications();
			}
		} catch (err) {
			showToast(
				getApiErrorMessage(err, "Unable to delete application."),
				"error"
			);
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
				<div>
					<h1 className="text-2xl font-bold tracking-tight text-slate-900">
						My Applications
					</h1>
					<p className="mt-1 text-sm text-slate-600">
						Search, filter, and manage every job and internship in your pipeline.
					</p>
				</div>
				<button
					type="button"
					onClick={() => {
						setEditingApp(null);
						setFormModalOpen(true);
					}}
					className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
				>
					<Plus className="h-4 w-4" />
					Add Application
				</button>
			</div>

			{/* Filters & Search Toolbar */}
			<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
					<div className="relative lg:col-span-2">
						<Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
						<input
							type="search"
							value={searchInput}
							onChange={(e) => setSearchInput(e.target.value)}
							placeholder="Search company or job title..."
							aria-label="Search applications by company or job title"
							className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
						/>
					</div>

					<select
						value={statusFilter}
						onChange={(e) => {
							setStatusFilter(e.target.value);
							setPage(1);
						}}
						aria-label="Filter by status"
						className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
					>
						<option value="">All Statuses</option>
						{APPLICATION_STATUSES.map((status) => (
							<option key={status} value={status}>
								{status}
							</option>
						))}
					</select>

					<select
						value={jobTypeFilter}
						onChange={(e) => {
							setJobTypeFilter(e.target.value);
							setPage(1);
						}}
						aria-label="Filter by job type"
						className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
					>
						<option value="">All Job Types</option>
						{JOB_TYPES.map((type) => (
							<option key={type} value={type}>
								{type}
							</option>
						))}
					</select>

					<select
						value={workModeFilter}
						onChange={(e) => {
							setWorkModeFilter(e.target.value);
							setPage(1);
						}}
						aria-label="Filter by work mode"
						className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
					>
						<option value="">All Work Modes</option>
						{WORK_MODES.map((mode) => (
							<option key={mode} value={mode}>
								{mode}
							</option>
						))}
					</select>

					<select
						value={sortKey}
						onChange={(e) => {
							setSortKey(e.target.value);
							setPage(1);
						}}
						aria-label="Sort applications"
						className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
					>
						{SORT_OPTIONS.map((opt) => (
							<option
								key={`${opt.sortBy}:${opt.sortOrder}`}
								value={`${opt.sortBy}:${opt.sortOrder}`}
							>
								{opt.label}
							</option>
						))}
					</select>
				</div>

				{hasActiveFilters && (
					<div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
						<p className="text-xs text-slate-500">
							Showing {pagination.total} matching{" "}
							{pagination.total === 1 ? "application" : "applications"}
						</p>
						<button
							type="button"
							onClick={clearFilters}
							className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
						>
							<X className="h-3.5 w-3.5" />
							Clear filters
						</button>
					</div>
				)}
			</div>

			{/* Main List Content */}
			{isLoading ? (
				<LoadingSpinner label="Loading applications..." />
			) : error ? (
				<ErrorState
					title="Could not load applications"
					message={error}
					onRetry={fetchApplications}
				/>
			) : applications.length === 0 ? (
				hasActiveFilters ? (
					<EmptyState
						icon={Search}
						title="No matching applications found"
						description="Try adjusting your search keywords or clearing one of your active filters."
						actionLabel="Clear All Filters"
						onAction={clearFilters}
					/>
				) : (
					<EmptyState
						icon={Briefcase}
						title="Your application list is empty"
						description="Start adding internships and full-time roles to track statuses, deadlines, interviews, and notes."
						actionLabel="Add Application"
						onAction={() => {
							setEditingApp(null);
							setFormModalOpen(true);
						}}
					/>
				)
			) : (
				<>
					{/* Desktop Table */}
					<div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:block">
						<div className="overflow-x-auto">
							<table className="min-w-full divide-y divide-slate-200 text-left text-sm">
								<thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
									<tr>
										<th className="px-5 py-3.5">Company & Role</th>
										<th className="px-4 py-3.5">Type & Mode</th>
										<th className="px-4 py-3.5">Location</th>
										<th className="px-4 py-3.5">Applied</th>
										<th className="px-4 py-3.5">Deadline</th>
										<th className="px-4 py-3.5">Status</th>
										<th className="px-5 py-3.5 text-right">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-100">
									{applications.map((app) => (
										<tr key={app._id} className="transition hover:bg-slate-50/70">
											<td className="px-5 py-4">
												<Link
													to={`/applications/${app._id}`}
													className="font-semibold text-slate-900 hover:text-indigo-600"
												>
													{app.companyName}
												</Link>
												<p className="text-xs text-slate-500">{app.jobTitle}</p>
											</td>
											<td className="px-4 py-4">
												<span className="text-xs font-medium text-slate-700">
													{app.jobType}
												</span>
												<p className="text-xs text-slate-500">{app.workMode}</p>
											</td>
											<td className="px-4 py-4 text-xs text-slate-600">
												{app.location || "—"}
											</td>
											<td className="px-4 py-4 text-xs text-slate-600">
												{formatUtcDate(app.applicationDate)}
											</td>
											<td className="px-4 py-4 text-xs text-slate-600">
												{formatUtcDate(app.deadline)}
											</td>
											<td className="px-4 py-4">
												<StatusBadge status={app.applicationStatus} />
											</td>
											<td className="px-5 py-4">
												<div className="flex items-center justify-end gap-1">
													<Link
														to={`/applications/${app._id}`}
														className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
														aria-label={`View ${app.companyName}`}
														title="View details"
													>
														<Eye className="h-4 w-4" />
													</Link>
													<button
														type="button"
														onClick={() => {
															setEditingApp(app);
															setFormModalOpen(true);
														}}
														className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
														aria-label={`Edit ${app.companyName}`}
														title="Edit"
													>
														<Edit2 className="h-4 w-4" />
													</button>
													<button
														type="button"
														onClick={() => setDeletingApp(app)}
														className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
														aria-label={`Delete ${app.companyName}`}
														title="Delete"
													>
														<Trash2 className="h-4 w-4" />
													</button>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>

					{/* Mobile Cards */}
					<div className="space-y-3 md:hidden">
						{applications.map((app) => (
							<div
								key={app._id}
								className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
							>
								<div className="flex items-start justify-between gap-3">
									<div className="min-w-0">
										<Link
											to={`/applications/${app._id}`}
											className="block truncate text-base font-semibold text-slate-900 hover:text-indigo-600"
										>
											{app.companyName}
										</Link>
										<p className="truncate text-sm text-slate-600">{app.jobTitle}</p>
									</div>
									<StatusBadge status={app.applicationStatus} />
								</div>

								<div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
									<span>
										{app.jobType} · {app.workMode}
									</span>
									{app.location && (
										<span className="inline-flex items-center gap-1">
											<MapPin className="h-3.5 w-3.5" />
											{app.location}
										</span>
									)}
									<span>Applied: {formatUtcDate(app.applicationDate)}</span>
									{app.deadline && (
										<span>Deadline: {formatUtcDate(app.deadline)}</span>
									)}
								</div>

								<div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
									<Link
										to={`/applications/${app._id}`}
										className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
									>
										<Eye className="h-3.5 w-3.5" />
										View
									</Link>
									<button
										type="button"
										onClick={() => {
											setEditingApp(app);
											setFormModalOpen(true);
										}}
										className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
									>
										<Edit2 className="h-3.5 w-3.5" />
										Edit
									</button>
									<button
										type="button"
										onClick={() => setDeletingApp(app)}
										className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
									>
										<Trash2 className="h-3.5 w-3.5" />
										Delete
									</button>
								</div>
							</div>
						))}
					</div>

					{/* Pagination */}
					{pagination.totalPages > 1 && (
						<div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 sm:flex-row">
							<p className="text-xs text-slate-600">
								Page <span className="font-semibold">{pagination.page}</span> of{" "}
								<span className="font-semibold">{pagination.totalPages}</span> (
								{pagination.total} total)
							</p>
							<div className="flex items-center gap-2">
								<button
									type="button"
									onClick={() => setPage((p) => Math.max(1, p - 1))}
									disabled={!pagination.hasPrevPage}
									className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
								>
									<ChevronLeft className="h-4 w-4" />
									Previous
								</button>
								<button
									type="button"
									onClick={() => setPage((p) => p + 1)}
									disabled={!pagination.hasNextPage}
									className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
								>
									Next
									<ChevronRight className="h-4 w-4" />
								</button>
							</div>
						</div>
					)}
				</>
			)}

			<ApplicationFormModal
				isOpen={formModalOpen}
				initialData={editingApp}
				onClose={() => {
					setFormModalOpen(false);
					setEditingApp(null);
				}}
				onSuccess={fetchApplications}
			/>

			<ConfirmModal
				isOpen={Boolean(deletingApp)}
				title="Delete Application"
				description={`Are you sure you want to delete your ${deletingApp?.jobTitle || ""} application at ${deletingApp?.companyName || ""}? This action cannot be undone.`}
				confirmLabel="Delete"
				isLoading={isDeleting}
				onConfirm={handleDeleteConfirm}
				onCancel={() => setDeletingApp(null)}
			/>
		</div>
	);
};
