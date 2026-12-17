import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import {
	APPLICATION_STATUSES,
	JOB_TYPES,
	WORK_MODES,
} from "../../constants/applicationOptions";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../services/api";
import {
	createApplicationRequest,
	updateApplicationRequest,
} from "../../services/applicationService";
import { extractUtcDateKey, getTodayDateInput } from "../../utils/dateUtils";

const buildInitialForm = (initialData) => ({
	companyName: initialData?.companyName || "",
	jobTitle: initialData?.jobTitle || "",
	jobType: initialData?.jobType || "Internship",
	location: initialData?.location || "",
	workMode: initialData?.workMode || "Remote",
	applicationStatus: initialData?.applicationStatus || "Applied",
	applicationDate:
		extractUtcDateKey(initialData?.applicationDate) || getTodayDateInput(),
	deadline: extractUtcDateKey(initialData?.deadline) || "",
	interviewDate: extractUtcDateKey(initialData?.interviewDate) || "",
	jobLink: initialData?.jobLink || "",
	salary: initialData?.salary || "",
	notes: initialData?.notes || "",
});

const validateForm = (values) => {
	const errors = {};

	if (!values.companyName.trim()) {
		errors.companyName = "Company name is required";
	} else if (values.companyName.trim().length > 120) {
		errors.companyName = "Company name cannot exceed 120 characters";
	}

	if (!values.jobTitle.trim()) {
		errors.jobTitle = "Job title is required";
	} else if (values.jobTitle.trim().length > 120) {
		errors.jobTitle = "Job title cannot exceed 120 characters";
	}

	if (values.location.trim().length > 120) {
		errors.location = "Location cannot exceed 120 characters";
	}

	if (!values.applicationDate) {
		errors.applicationDate = "Application date is required";
	}

	if (values.jobLink.trim()) {
		try {
			const parsed = new URL(values.jobLink.trim());
			if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
				errors.jobLink = "URL must start with http:// or https://";
			}
		} catch {
			errors.jobLink = "Please enter a valid URL (e.g., https://company.com/job)";
		}
	}

	if (values.salary.trim().length > 100) {
		errors.salary = "Salary/stipend cannot exceed 100 characters";
	}

	if (values.notes.trim().length > 5000) {
		errors.notes = "Notes cannot exceed 5000 characters";
	}

	return errors;
};

export const ApplicationFormModal = ({
	isOpen,
	initialData = null,
	onClose,
	onSuccess,
}) => {
	if (!isOpen) return null;

	return (
		<ApplicationFormModalContent
			key={initialData?._id || "new"}
			initialData={initialData}
			onClose={onClose}
			onSuccess={onSuccess}
		/>
	);
};

const ApplicationFormModalContent = ({ initialData, onClose, onSuccess }) => {
	const isEditMode = Boolean(initialData?._id);
	const { showToast } = useToast();
	const [form, setForm] = useState(() => buildInitialForm(initialData));
	const [fieldErrors, setFieldErrors] = useState({});
	const [serverError, setServerError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		const onKeyDown = (e) => {
			if (e.key === "Escape" && !isSubmitting) {
				onClose();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isSubmitting, onClose]);

	const handleChange = (e) => {
		const { name, value } = e.target;
		setForm((prev) => ({ ...prev, [name]: value }));
		if (fieldErrors[name]) {
			setFieldErrors((prev) => ({ ...prev, [name]: "" }));
		}
		if (serverError) {
			setServerError("");
		}
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (isSubmitting) return;

		const validationErrors = validateForm(form);
		if (Object.keys(validationErrors).length > 0) {
			setFieldErrors(validationErrors);
			return;
		}

		const payload = {
			companyName: form.companyName.trim(),
			jobTitle: form.jobTitle.trim(),
			jobType: form.jobType,
			location: form.location.trim(),
			workMode: form.workMode,
			applicationStatus: form.applicationStatus,
			applicationDate: form.applicationDate,
			deadline: form.deadline ? form.deadline : null,
			interviewDate: form.interviewDate ? form.interviewDate : null,
			jobLink: form.jobLink.trim(),
			salary: form.salary.trim(),
			notes: form.notes.trim(),
		};

		setIsSubmitting(true);
		setServerError("");

		try {
			const response = isEditMode
				? await updateApplicationRequest(initialData._id, payload)
				: await createApplicationRequest(payload);

			showToast(
				isEditMode
					? "Application updated successfully"
					: "Application added successfully"
			);
			window.dispatchEvent(new Event("applyflow:data-changed"));
			onSuccess?.(response.application);
			onClose();
		} catch (error) {
			const apiErrors = error?.response?.data?.errors;
			if (Array.isArray(apiErrors)) {
				const mapped = {};
				for (const item of apiErrors) {
					if (item.field) mapped[item.field] = item.message;
				}
				setFieldErrors((prev) => ({ ...prev, ...mapped }));
			}
			setServerError(
				getApiErrorMessage(error, "Unable to save application. Please try again.")
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	const inputClass = (field) =>
		`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
			fieldErrors[field]
				? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
				: "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
		}`;

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
			role="dialog"
			aria-modal="true"
			aria-labelledby="application-modal-title"
		>
			<div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
				<div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
					<div>
						<h2
							id="application-modal-title"
							className="text-lg font-semibold text-slate-900"
						>
							{isEditMode ? "Edit Application" : "Add New Application"}
						</h2>
						<p className="text-xs text-slate-500">
							Fields marked with <span className="text-rose-500">*</span> are required.
						</p>
					</div>
					<button
						type="button"
						onClick={onClose}
						disabled={isSubmitting}
						className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
						aria-label="Close modal"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				<form
					onSubmit={handleSubmit}
					noValidate
					className="overflow-y-auto px-6 py-5"
				>
					{serverError && (
						<div
							className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
							role="alert"
						>
							{serverError}
						</div>
					)}

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label
								htmlFor="companyName"
								className="block text-sm font-medium text-slate-700"
							>
								Company Name <span className="text-rose-500">*</span>
							</label>
							<input
								id="companyName"
								name="companyName"
								type="text"
								value={form.companyName}
								onChange={handleChange}
								placeholder="e.g. Stripe"
								className={inputClass("companyName")}
							/>
							{fieldErrors.companyName && (
								<p className="mt-1 text-xs text-rose-600">
									{fieldErrors.companyName}
								</p>
							)}
						</div>

						<div>
							<label
								htmlFor="jobTitle"
								className="block text-sm font-medium text-slate-700"
							>
								Job Title <span className="text-rose-500">*</span>
							</label>
							<input
								id="jobTitle"
								name="jobTitle"
								type="text"
								value={form.jobTitle}
								onChange={handleChange}
								placeholder="e.g. Software Engineer Intern"
								className={inputClass("jobTitle")}
							/>
							{fieldErrors.jobTitle && (
								<p className="mt-1 text-xs text-rose-600">
									{fieldErrors.jobTitle}
								</p>
							)}
						</div>

						<div>
							<label
								htmlFor="jobType"
								className="block text-sm font-medium text-slate-700"
							>
								Job Type
							</label>
							<select
								id="jobType"
								name="jobType"
								value={form.jobType}
								onChange={handleChange}
								className={inputClass("jobType")}
							>
								{JOB_TYPES.map((type) => (
									<option key={type} value={type}>
										{type}
									</option>
								))}
							</select>
						</div>

						<div>
							<label
								htmlFor="workMode"
								className="block text-sm font-medium text-slate-700"
							>
								Work Mode
							</label>
							<select
								id="workMode"
								name="workMode"
								value={form.workMode}
								onChange={handleChange}
								className={inputClass("workMode")}
							>
								{WORK_MODES.map((mode) => (
									<option key={mode} value={mode}>
										{mode}
									</option>
								))}
							</select>
						</div>

						<div>
							<label
								htmlFor="applicationStatus"
								className="block text-sm font-medium text-slate-700"
							>
								Application Status
							</label>
							<select
								id="applicationStatus"
								name="applicationStatus"
								value={form.applicationStatus}
								onChange={handleChange}
								className={inputClass("applicationStatus")}
							>
								{APPLICATION_STATUSES.map((status) => (
									<option key={status} value={status}>
										{status}
									</option>
								))}
							</select>
						</div>

						<div>
							<label
								htmlFor="location"
								className="block text-sm font-medium text-slate-700"
							>
								Location
							</label>
							<input
								id="location"
								name="location"
								type="text"
								value={form.location}
								onChange={handleChange}
								placeholder="e.g. San Francisco, CA"
								className={inputClass("location")}
							/>
							{fieldErrors.location && (
								<p className="mt-1 text-xs text-rose-600">
									{fieldErrors.location}
								</p>
							)}
						</div>

						<div>
							<label
								htmlFor="applicationDate"
								className="block text-sm font-medium text-slate-700"
							>
								Application Date <span className="text-rose-500">*</span>
							</label>
							<input
								id="applicationDate"
								name="applicationDate"
								type="date"
								value={form.applicationDate}
								onChange={handleChange}
								className={inputClass("applicationDate")}
							/>
							{fieldErrors.applicationDate && (
								<p className="mt-1 text-xs text-rose-600">
									{fieldErrors.applicationDate}
								</p>
							)}
						</div>

						<div>
							<label
								htmlFor="deadline"
								className="block text-sm font-medium text-slate-700"
							>
								Application Deadline
							</label>
							<input
								id="deadline"
								name="deadline"
								type="date"
								value={form.deadline}
								onChange={handleChange}
								className={inputClass("deadline")}
							/>
						</div>

						<div>
							<label
								htmlFor="interviewDate"
								className="block text-sm font-medium text-slate-700"
							>
								Interview Date
							</label>
							<input
								id="interviewDate"
								name="interviewDate"
								type="date"
								value={form.interviewDate}
								onChange={handleChange}
								className={inputClass("interviewDate")}
							/>
						</div>

						<div>
							<label
								htmlFor="salary"
								className="block text-sm font-medium text-slate-700"
							>
								Salary / Stipend
							</label>
							<input
								id="salary"
								name="salary"
								type="text"
								value={form.salary}
								onChange={handleChange}
								placeholder="e.g. $45/hr or ₹50,000/mo"
								className={inputClass("salary")}
							/>
							{fieldErrors.salary && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.salary}</p>
							)}
						</div>

						<div className="sm:col-span-2">
							<label
								htmlFor="jobLink"
								className="block text-sm font-medium text-slate-700"
							>
								Job Posting URL
							</label>
							<input
								id="jobLink"
								name="jobLink"
								type="url"
								value={form.jobLink}
								onChange={handleChange}
								placeholder="https://careers.example.com/job/123"
								className={inputClass("jobLink")}
							/>
							{fieldErrors.jobLink && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.jobLink}</p>
							)}
						</div>

						<div className="sm:col-span-2">
							<label
								htmlFor="notes"
								className="block text-sm font-medium text-slate-700"
							>
								Notes & Interview Prep
							</label>
							<textarea
								id="notes"
								name="notes"
								rows={3}
								value={form.notes}
								onChange={handleChange}
								placeholder="Recruiter contact, referral details, key topics to prepare..."
								className={inputClass("notes")}
							/>
							{fieldErrors.notes && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.notes}</p>
							)}
						</div>
					</div>

					<div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
						<button
							type="button"
							onClick={onClose}
							disabled={isSubmitting}
							className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={isSubmitting}
							className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
							{isSubmitting
								? "Saving..."
								: isEditMode
									? "Save Changes"
									: "Add Application"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};
