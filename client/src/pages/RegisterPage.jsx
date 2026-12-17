import { useState } from "react";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/common/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getPasswordChecks = (password) => ({
	length: password.length >= 8 && password.length <= 72,
	letter: /[A-Za-z]/.test(password),
	number: /\d/.test(password),
	noOnlySpace: password.trim().length > 0,
});

export const RegisterPage = () => {
	const { register } = useAuth();
	const { showToast } = useToast();
	const navigate = useNavigate();

	const [form, setForm] = useState({
		name: "",
		email: "",
		password: "",
		confirmPassword: "",
	});
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [fieldErrors, setFieldErrors] = useState({});
	const [serverError, setServerError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const checks = getPasswordChecks(form.password);
	const passedCount = [checks.length, checks.letter, checks.number].filter(Boolean).length;

	const validate = () => {
		const errors = {};
		const trimmedName = form.name.trim();
		const trimmedEmail = form.email.trim();

		if (!trimmedName) {
			errors.name = "Full name is required";
		} else if (trimmedName.length < 2 || trimmedName.length > 100) {
			errors.name = "Full name must be between 2 and 100 characters";
		}

		if (!trimmedEmail) {
			errors.email = "Email address is required";
		} else if (!EMAIL_REGEX.test(trimmedEmail)) {
			errors.email = "Please enter a valid email address";
		}

		if (!form.password) {
			errors.password = "Password is required";
		} else if (!checks.noOnlySpace || !checks.length || !checks.letter || !checks.number) {
			errors.password =
				"Password must be 8–72 characters and include at least one letter and one number";
		}

		if (!form.confirmPassword) {
			errors.confirmPassword = "Please confirm your password";
		} else if (form.password !== form.confirmPassword) {
			errors.confirmPassword = "Passwords do not match";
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
			await register({
				name: form.name.trim(),
				email: form.email.trim(),
				password: form.password,
			});
			showToast("Welcome to ApplyFlow! Your account is ready.");
			navigate("/dashboard", { replace: true });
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
				getApiErrorMessage(error, "Unable to create account. Please try again.")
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
						Create your account
					</h1>
					<p className="mt-1.5 text-sm text-slate-600">
						Start tracking your internship and job applications in one place.
					</p>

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
								htmlFor="name"
								className="block text-sm font-medium text-slate-700"
							>
								Full Name
							</label>
							<input
								id="name"
								name="name"
								type="text"
								autoComplete="name"
								value={form.name}
								onChange={handleChange}
								placeholder="Alex Rivera"
								className={inputClass("name")}
							/>
							{fieldErrors.name && (
								<p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>
							)}
						</div>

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
									autoComplete="new-password"
									value={form.password}
									onChange={handleChange}
									placeholder="At least 8 characters"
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

							{/* Password Strength Guidance */}
							<div className="mt-2.5 space-y-1.5">
								<div className="grid grid-cols-3 gap-1.5">
									{[1, 2, 3].map((level) => (
										<span
											key={level}
											className={`h-1.5 rounded-full transition ${
												passedCount >= level
													? passedCount === 3
														? "bg-emerald-500"
														: "bg-indigo-500"
													: "bg-slate-200"
											}`}
										/>
									))}
								</div>
								<div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
									<span
										className={`inline-flex items-center gap-1 ${
											checks.length ? "text-emerald-600 font-medium" : ""
										}`}
									>
										<Check className="h-3 w-3" />
										8+ characters
									</span>
									<span
										className={`inline-flex items-center gap-1 ${
											checks.letter ? "text-emerald-600 font-medium" : ""
										}`}
									>
										<Check className="h-3 w-3" />
										1 letter
									</span>
									<span
										className={`inline-flex items-center gap-1 ${
											checks.number ? "text-emerald-600 font-medium" : ""
										}`}
									>
										<Check className="h-3 w-3" />
										1 number
									</span>
								</div>
							</div>
						</div>

						<div>
							<label
								htmlFor="confirmPassword"
								className="block text-sm font-medium text-slate-700"
							>
								Confirm Password
							</label>
							<div className="relative">
								<input
									id="confirmPassword"
									name="confirmPassword"
									type={showConfirmPassword ? "text" : "password"}
									autoComplete="new-password"
									value={form.confirmPassword}
									onChange={handleChange}
									placeholder="Re-enter your password"
									className={`${inputClass("confirmPassword")} pr-10`}
								/>
								<button
									type="button"
									onClick={() => setShowConfirmPassword((prev) => !prev)}
									className="absolute top-[55%] right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
									aria-label={
										showConfirmPassword
											? "Hide confirm password"
											: "Show confirm password"
									}
								>
									{showConfirmPassword ? (
										<EyeOff className="h-4 w-4" />
									) : (
										<Eye className="h-4 w-4" />
									)}
								</button>
							</div>
							{fieldErrors.confirmPassword && (
								<p className="mt-1 text-xs text-rose-600">
									{fieldErrors.confirmPassword}
								</p>
							)}
						</div>

						<button
							type="submit"
							disabled={isSubmitting}
							className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
							{isSubmitting ? "Creating account..." : "Create Account"}
						</button>
					</form>

					<p className="mt-6 text-center text-sm text-slate-600">
						Already have an account?{" "}
						<Link
							to="/login"
							className="font-semibold text-indigo-600 hover:text-indigo-700"
						>
							Sign in
						</Link>
					</p>
				</div>
			</div>
		</div>
	);
};
