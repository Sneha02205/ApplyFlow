import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/common/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage = () => {
	const { login, sessionExpiredNotice, clearSessionNotice } = useAuth();
	const { showToast } = useToast();
	const navigate = useNavigate();
	const location = useLocation();

	const redirectTo = location.state?.from?.pathname || "/dashboard";

	const [form, setForm] = useState({ email: "", password: "" });
	const [showPassword, setShowPassword] = useState(false);
	const [fieldErrors, setFieldErrors] = useState({});
	const [serverError, setServerError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const validate = () => {
		const errors = {};
		const trimmedEmail = form.email.trim();

		if (!trimmedEmail) {
			errors.email = "Email address is required";
		} else if (!EMAIL_REGEX.test(trimmedEmail)) {
			errors.email = "Please enter a valid email address";
		}

		if (!form.password) {
			errors.password = "Password is required";
		}

		return errors;
	};

	const handleChange = (e) => {
		const { name, value } = e.target;
		setForm((prev) => ({ ...prev, [name]: value }));
		if (fieldErrors[name]) {
			setFieldErrors((prev) => ({ ...prev, [name]: "" }));
		}
		if (serverError) {
			setServerError("");
		}
		if (sessionExpiredNotice) {
			clearSessionNotice();
		}
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (isSubmitting) return;

		const errors = validate();
		if (Object.keys(errors).length > 0) {
			setFieldErrors(errors);
			return;
		}

		setIsSubmitting(true);
		setServerError("");

		try {
			await login({
				email: form.email.trim(),
				password: form.password,
			});
			showToast("Signed in successfully");
			navigate(redirectTo, { replace: true });
		} catch (error) {
			setServerError(
				getApiErrorMessage(error, "Unable to sign in. Please check your credentials.")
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
		<div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6">
			<div className="mx-auto w-full max-w-md">
				<div className="mb-8 flex justify-center">
					<BrandLogo to="/" showTagline />
				</div>

				<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
					<h1 className="text-2xl font-bold tracking-tight text-slate-900">
						Welcome back
					</h1>
					<p className="mt-1.5 text-sm text-slate-600">
						Sign in to access your job applications and dashboard.
					</p>

					{sessionExpiredNotice && (
						<div
							className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
							role="status"
						>
							Your session expired. Please sign in again to continue.
						</div>
					)}

					{serverError && (
						<div
							className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
							role="alert"
						>
							{serverError}
						</div>
					)}

					<form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
						<div>
							<label
								htmlFor="email"
								className="block text-sm font-medium text-slate-700"
							>
								Email Address
							</label>
							<input
								id="email"
								name="email"
								type="email"
								autoComplete="email"
								value={form.email}
								onChange={handleChange}
								placeholder="alex@university.edu"
								className={inputClass("email")}
							/>
							{fieldErrors.email && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
							)}
						</div>

						<div>
							<label
								htmlFor="password"
								className="block text-sm font-medium text-slate-700"
							>
								Password
							</label>
							<div className="relative">
								<input
									id="password"
									name="password"
									type={showPassword ? "text" : "password"}
									autoComplete="current-password"
									value={form.password}
									onChange={handleChange}
									placeholder="Enter your password"
									className={`${inputClass("password")} pr-10`}
								/>
								<button
									type="button"
									onClick={() => setShowPassword((prev) => !prev)}
									className="absolute top-[55%] right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
									aria-label={showPassword ? "Hide password" : "Show password"}
								>
									{showPassword ? (
										<EyeOff className="h-4 w-4" />
									) : (
										<Eye className="h-4 w-4" />
									)}
								</button>
							</div>
							{fieldErrors.password && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
							)}
						</div>

						<button
							type="submit"
							disabled={isSubmitting}
							className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
							{isSubmitting ? "Signing in..." : "Sign In"}
						</button>
					</form>

					<p className="mt-6 text-center text-sm text-slate-600">
						Don&apos;t have an account?{" "}
						<Link
							to="/register"
							className="font-semibold text-indigo-600 hover:text-indigo-700"
						>
							Get started
						</Link>
					</p>
				</div>
			</div>
		</div>
	);
};
