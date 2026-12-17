import { useCallback, useEffect, useState } from "react";
import {
	ArrowLeft,
	Briefcase,
	Calendar,
	CalendarClock,
	DollarSign,
	Edit2,
	ExternalLink,
	Globe,
	MapPin,
	StickyNote,
	Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApplicationFormModal } from "../components/applications/ApplicationFormModal";
import { ConfirmModal } from "../components/common/ConfirmModal";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { StatusBadge } from "../components/common/StatusBadge";
import { APPLICATION_STATUSES } from "../constants/applicationOptions";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import {
	deleteApplicationRequest,
	getApplicationByIdRequest,
	updateApplicationRequest,
} from "../services/applicationService";
import { formatLocalDate, formatUtcDate } from "../utils/dateUtils";

export const ApplicationDetailsPage = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const { showToast } = useToast();

	const [application, setApplication] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [isEditOpen, setIsEditOpen] = useState(false);
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

	const fetchDetails = useCallback(async () => {
		setIsLoading(true);
		setError("");
		try {
			const data = await getApplicationByIdRequest(id);
			setApplication(data.application);
		} catch (err) {
			setError(getApiErrorMessage(err, "Unable to load application details."));
		} finally {
			setIsLoading(false);
		}
	}, [id]);

	useEffect(() => {
		let active = true;
		getApplicationByIdRequest(id)
			.then((data) => {
				if (active) setApplication(data.application);
			})
			.catch((err) => {
				if (active) {
					setError(getApiErrorMessage(err, "Unable to load application details."));
				}
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});
		return () => {
			active = false;
		};
	}, [id]);

	const handleQuickStatusChange = async (e) => {
		const nextStatus = e.target.value;
		if (!application || nextStatus === application.applicationStatus || isUpdatingStatus) {
			return;
		}
		setIsUpdatingStatus(true);
		try {
			const data = await updateApplicationRequest(application._id, {
				applicationStatus: nextStatus,
			});
			setApplication(data.application);
			window.dispatchEvent(new Event("applyflow:data-changed"));
			showToast(`Status updated to ${nextStatus}`);
		} catch (err) {
			showToast(getApiErrorMessage(err, "Failed to update status."), "error");
		} finally {
			setIsUpdatingStatus(false);
		}
	};

	const handleDelete = async () => {
		if (!application || isDeleting) return;
		setIsDeleting(true);
		try {
			await deleteApplicationRequest(application._id);
			window.dispatchEvent(new Event("applyflow:data-changed"));
			showToast("Application deleted successfully");
			navigate("/applications", { replace: true });
		} catch (err) {
			showToast(
				getApiErrorMessage(err, "Unable to delete application."),
				"error"
			);
			setIsDeleting(false);
		}
	};

	if (isLoading) {
		return <LoadingSpinner label="Loading application details..." />;
	}

	if (error || !application) {
		return (
			<div className="space-y-4">
				<Link
					to="/applications"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to My Applications
				</Link>
				<ErrorState
					title="Application not found"
					message={error || "This application could not be loaded."}
					onRetry={fetchDetails}
				/>
			</div>
		);
	}

	const metadata = [
		{
			icon: Briefcase,
			label: "Job Type",
			value: application.jobType,
		},
		{
			icon: Globe,
			label: "Work Mode",
			value: application.workMode,
		},
		{
			icon: MapPin,
			label: "Location",
			value: application.location || "Not specified",
		},
		{
			icon: DollarSign,
			label: "Salary / Stipend",
			value: application.salary || "Not specified",
		},
		{
			icon: Calendar,
			label: "Application Date",
			value: formatUtcDate(application.applicationDate),
		},
		{
			icon: CalendarClock,
			label: "Deadline",
			value: formatUtcDate(application.deadline, "No deadline set"),
		},
		{
			icon: Calendar,
			label: "Interview Date",
			value: formatUtcDate(application.interviewDate, "Not scheduled"),
		},
	];

	return (
		<div className="space-y-6">
			<div>
				<Link
					to="/applications"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to My Applications
				</Link>
			</div>

			{/* Header Card */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
				<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
					<div>
						<div className="flex flex-wrap items-center gap-3">
							<h1 className="text-2xl font-bold tracking-tight text-slate-900">
								{application.companyName}
							</h1>
							<StatusBadge status={application.applicationStatus} />
						</div>
						<p className="mt-1 text-base font-medium text-slate-700">
							{application.jobTitle}
						</p>
						<p className="mt-2 text-xs text-slate-500">
							Added on {formatLocalDate(application.createdAt)} · Last updated{" "}
							{formatLocalDate(application.updatedAt)}
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2.5">
						<select
							value={application.applicationStatus}
							onChange={handleQuickStatusChange}
							disabled={isUpdatingStatus}
							aria-label="Update application status"
							className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
						>
							{APPLICATION_STATUSES.map((status) => (
								<option key={status} value={status}>
									{status}
								</option>
							))}
						</select>

						<button
							type="button"
							onClick={() => setIsEditOpen(true)}
							className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
						>
							<Edit2 className="h-4 w-4" />
							Edit
						</button>
						<button
							type="button"
							onClick={() => setIsDeleteOpen(true)}
							className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
						>
							<Trash2 className="h-4 w-4" />
							Delete
						</button>
					</div>
				</div>

				{/* Metadata Grid */}
				<div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
					{metadata.map(({ icon: Icon, label, value }) => (
						<div key={label} className="rounded-xl bg-slate-50 p-3.5">
							<div className="flex items-center gap-2 text-xs font-medium text-slate-500">
								<Icon className="h-3.5 w-3.5 text-slate-400" />
								{label}
							</div>
							<p className="mt-1.5 text-sm font-semibold text-slate-900">
								{value}
							</p>
						</div>
					))}

					<div className="rounded-xl bg-slate-50 p-3.5">
						<div className="flex items-center gap-2 text-xs font-medium text-slate-500">
							<ExternalLink className="h-3.5 w-3.5 text-slate-400" />
							Job Posting
						</div>
						{application.jobLink ? (
							<a
								href={application.jobLink}
								target="_blank"
								rel="noopener noreferrer"
								className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
							>
								Open Listing
								<ExternalLink className="h-3.5 w-3.5" />
							</a>
						) : (
							<p className="mt-1.5 text-sm font-semibold text-slate-900">
								No link saved
							</p>
						)}
					</div>
				</div>
			</div>

			{/* Notes Card */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
				<div className="flex items-center gap-2">
					<StickyNote className="h-4.5 w-4.5 text-indigo-600" />
					<h2 className="text-base font-semibold text-slate-900">
						Notes & Interview Prep
					</h2>
				</div>
				{application.notes ? (
					<p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
						{application.notes}
					</p>
				) : (
					<p className="mt-3 text-sm text-slate-500">
						No notes added yet. Click Edit to record recruiter contacts, interview topics, or follow-up reminders.
					</p>
				)}
			</div>

			<ApplicationFormModal
				isOpen={isEditOpen}
				initialData={application}
				onClose={() => setIsEditOpen(false)}
				onSuccess={(updated) => setApplication(updated)}
			/>

			<ConfirmModal
				isOpen={isDeleteOpen}
				title="Delete Application"
				description={`Are you sure you want to delete your ${application.jobTitle} application at ${application.companyName}?`}
				confirmLabel="Delete"
				isLoading={isDeleting}
				onConfirm={handleDelete}
				onCancel={() => setIsDeleteOpen(false)}
			/>
		</div>
	);
};
