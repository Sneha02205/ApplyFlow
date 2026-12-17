import { useState } from "react";
import { Loader2, LogOut, Mail, ShieldCheck, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import { formatLocalDate } from "../utils/dateUtils";

export const ProfilePage = () => {
	const { user, updateProfile, logout } = useAuth();
	const { showToast } = useToast();
	const navigate = useNavigate();

	const [name, setName] = useState(user?.name || "");
	const [nameError, setNameError] = useState("");
	const [serverError, setServerError] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (isSaving) return;

		const trimmed = name.trim();
		if (!trimmed) {
			setNameError("Full name is required");
			return;
		}
		if (trimmed.length < 2 || trimmed.length > 100) {
			setNameError("Full name must be between 2 and 100 characters");
			return;
		}

		setIsSaving(true);
		setNameError("");
		setServerError("");

		try {
			await updateProfile({ name: trimmed });
			showToast("Profile updated successfully");
		} catch (err) {
			setServerError(
				getApiErrorMessage(err, "Unable to update profile. Please try again.")
			);
		} finally {
			setIsSaving(false);
		}
	};

	const handleLogout = async () => {
		await logout();
		navigate("/login", { replace: true });
	};

	return (
		<div className="mx-auto max-w-3xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold tracking-tight text-slate-900">
					Profile & Settings
				</h1>
				<p className="mt-1 text-sm text-slate-600">
					Manage your ApplyFlow account details and active session.
				</p>
			</div>

			{/* Account Profile Form */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
				<h2 className="text-base font-semibold text-slate-900">
					Account Information
				</h2>
				<p className="mt-1 text-xs text-slate-500">
					Member since {formatLocalDate(user?.createdAt)}
				</p>

				{serverError && (
					<div
						className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
						role="alert"
					>
						{serverError}
					</div>
				)}

				<form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
					<div>
						<label
							htmlFor="profile-name"
							className="block text-sm font-medium text-slate-700"
						>
							Full Name
						</label>
						<div className="relative mt-1.5">
							<User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
							<input
								id="profile-name"
								type="text"
								value={name}
								onChange={(e) => {
									setName(e.target.value);
									setNameError("");
									setServerError("");
								}}
								className={`w-full rounded-xl border bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
									nameError
										? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20"
										: "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
								}`}
							/>
						</div>
						{nameError && (
							<p className="mt-1 text-xs text-rose-600">{nameError}</p>
						)}
					</div>

					<div>
						<label
							htmlFor="profile-email"
							className="block text-sm font-medium text-slate-700"
						>
							Email Address
						</label>
						<div className="relative mt-1.5">
							<Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
							<input
								id="profile-email"
								type="email"
								value={user?.email || ""}
								disabled
								className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-500"
							/>
						</div>
					</div>

					<div className="flex justify-end pt-2">
						<button
							type="submit"
							disabled={isSaving || name.trim() === user?.name}
							className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
							{isSaving ? "Saving..." : "Save Changes"}
						</button>
					</div>
				</form>
			</div>

			{/* Security & Session */}
			<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
				<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
					<div className="flex items-start gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<div>
							<h2 className="text-base font-semibold text-slate-900">
								Session Security
							</h2>
							<p className="mt-1 text-sm text-slate-600">
								Authenticated via HttpOnly JWT cookie with CSRF double-submit protection.
							</p>
						</div>
					</div>

					<button
						type="button"
						onClick={handleLogout}
						className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
					>
						<LogOut className="h-4 w-4" />
						Sign Out
					</button>
				</div>
			</div>
		</div>
	);
};
