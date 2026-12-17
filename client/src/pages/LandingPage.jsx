import {
	ArrowRight,
	BarChart3,
	CalendarClock,
	CheckCircle2,
	Layers,
	ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../components/common/BrandLogo";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
	{
		icon: Layers,
		title: "Structured Application Pipeline",
		description:
			"Move roles seamlessly from Applied through Assessment, Interview, Offer, or Rejected without messy spreadsheets.",
	},
	{
		icon: CalendarClock,
		title: "Deadlines & Interview Schedule",
		description:
			"Keep upcoming submission cutoffs and interview dates front and center with a unified calendar and reminders.",
	},
	{
		icon: BarChart3,
		title: "Actionable Progress Metrics",
		description:
			"See real response rates, interview conversion, and status breakdowns calculated directly from your applications.",
	},
	{
		icon: ShieldCheck,
		title: "Private & Session-Secured",
		description:
			"Your job search stays yours with HttpOnly cookie authentication, CSRF protection, and strict account isolation.",
	},
];

const STEPS = [
	{
		step: "01",
		title: "Log every opportunity",
		description:
			"Save the company, role, job type, work mode, compensation, job link, and deadlines in seconds.",
	},
	{
		step: "02",
		title: "Track interviews & notes",
		description:
			"Update statuses as you advance and capture recruiter details, referrals, and prep notes per application.",
	},
	{
		step: "03",
		title: "Stay ahead of every date",
		description:
			"Review your dashboard and calendar daily so no assessment or interview deadline ever slips past.",
	},
];

export const LandingPage = () => {
	const { isAuthenticated } = useAuth();
	const currentYear = 2026;

	return (
		<div className="min-h-screen bg-slate-50 text-slate-900">
			{/* Top Navbar */}
			<header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xs">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
					<BrandLogo to="/" />

					<nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
						<a href="#features" className="transition hover:text-slate-900">
							Features
						</a>
						<a href="#how-it-works" className="transition hover:text-slate-900">
							How It Works
						</a>
					</nav>

					<div className="flex items-center gap-3">
						{isAuthenticated ? (
							<Link
								to="/dashboard"
								className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
							>
								Go to Dashboard
								<ArrowRight className="h-4 w-4" />
							</Link>
						) : (
							<>
								<Link
									to="/login"
									className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
								>
									Sign In
								</Link>
								<Link
									to="/register"
									className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
								>
									Get Started
									<ArrowRight className="h-4 w-4" />
								</Link>
							</>
						)}
					</div>
				</div>
			</header>

			{/* Hero Section */}
			<section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
				<div className="mx-auto max-w-3xl text-center">
					<span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
						ApplyFlow · Your job search, organized.
					</span>
					<h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
						Your job search deserves better organization.
					</h1>
					<p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
						Track every application, manage interviews, monitor deadlines, and stay
						on top of your career journey — all in one place.
					</p>

					<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
						<Link
							to={isAuthenticated ? "/dashboard" : "/register"}
							className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
						>
							{isAuthenticated ? "Open Your Dashboard" : "Get Started"}
							<ArrowRight className="h-4 w-4" />
						</Link>
						{!isAuthenticated && (
							<Link
								to="/login"
								className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:w-auto"
							>
								Sign In
							</Link>
						)}
					</div>

					<div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="h-4 w-4 text-indigo-600" />
							Built for internships & full-time roles
						</span>
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="h-4 w-4 text-indigo-600" />
							Search, filter, sort & calendar view
						</span>
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="h-4 w-4 text-indigo-600" />
							Real-time status & conversion charts
						</span>
					</div>
				</div>

				{/* Clean Product Stage Preview */}
				<div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
					<div className="flex items-center justify-between border-b border-slate-100 pb-4">
						<div>
							<p className="text-sm font-semibold text-slate-900">
								Application Pipeline Stages
							</p>
							<p className="text-xs text-slate-500">
								Clear visibility from first submission to final offer
							</p>
						</div>
						<span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
							Workspace Preview
						</span>
					</div>
					<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
						{[
							{ label: "Applied", tone: "border-indigo-200 bg-indigo-50/70 text-indigo-700" },
							{ label: "Assessment", tone: "border-amber-200 bg-amber-50/70 text-amber-700" },
							{ label: "Interview", tone: "border-violet-200 bg-violet-50/70 text-violet-700" },
							{ label: "Offer", tone: "border-emerald-200 bg-emerald-50/70 text-emerald-700" },
							{ label: "Rejected", tone: "border-rose-200 bg-rose-50/70 text-rose-700" },
						].map((stage) => (
							<div
								key={stage.label}
								className={`rounded-xl border px-3.5 py-3 text-center text-xs font-semibold ${stage.tone}`}
							>
								{stage.label}
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section id="features" className="border-t border-slate-200 bg-white py-16 sm:py-20">
				<div className="mx-auto max-w-6xl px-4 sm:px-6">
					<div className="mx-auto max-w-2xl text-center">
						<h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
							Everything you need for a focused job search
						</h2>
						<p className="mt-3 text-sm text-slate-600 sm:text-base">
							Replace scattered notes and browser bookmarks with one calm, structured workspace.
						</p>
					</div>

					<div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
						{FEATURES.map(({ icon: Icon, title, description }) => (
							<div
								key={title}
								className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition hover:border-indigo-200 hover:bg-white hover:shadow-sm"
							>
								<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
									<Icon className="h-5 w-5" />
								</div>
								<h3 className="mt-4 text-base font-semibold text-slate-900">
									{title}
								</h3>
								<p className="mt-2 text-sm leading-relaxed text-slate-600">
									{description}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* How It Works Section */}
			<section id="how-it-works" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
				<div className="mx-auto max-w-6xl px-4 sm:px-6">
					<div className="mx-auto max-w-2xl text-center">
						<h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
							How ApplyFlow works
						</h2>
						<p className="mt-3 text-sm text-slate-600 sm:text-base">
							Three simple habits to stay organized from your first application to offer day.
						</p>
					</div>

					<div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
						{STEPS.map((item) => (
							<div
								key={item.step}
								className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
							>
								<span className="text-xs font-bold tracking-wider text-indigo-600">
									STEP {item.step}
								</span>
								<h3 className="mt-2 text-lg font-semibold text-slate-900">
									{item.title}
								</h3>
								<p className="mt-2 text-sm leading-relaxed text-slate-600">
									{item.description}
								</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Footer */}
			<footer className="border-t border-slate-200 bg-white py-8">
				<div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
					<BrandLogo to="/" size="sm" showTagline />
					<p className="text-xs text-slate-500">
						© {currentYear} ApplyFlow. Built with React, Express & MongoDB.
					</p>
				</div>
			</footer>
		</div>
	);
};
