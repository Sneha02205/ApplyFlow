import { useCallback, useEffect, useRef, useState } from "react";
import {
	Bell,
	Briefcase,
	Calendar,
	ChevronDown,
	LayoutDashboard,
	LogOut,
	Menu,
	Search,
	User,
	X,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getDashboardStatsRequest } from "../../services/dashboardService";
import { formatDaysRemaining, formatUtcDate } from "../../utils/dateUtils";
import { BrandLogo } from "../common/BrandLogo";

const NAV_ITEMS = [
	{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
	{ to: "/applications", label: "My Applications", icon: Briefcase },
	{ to: "/calendar", label: "Calendar", icon: Calendar },
	{ to: "/profile", label: "Profile & Settings", icon: User },
];

const SidebarLinks = ({ onNavigate }) => (
	<nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
		{NAV_ITEMS.map(({ to, label, icon: Icon }) => (
			<NavLink
				key={to}
				to={to}
				onClick={onNavigate}
				className={({ isActive }) =>
					`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
						isActive
							? "bg-indigo-50 text-indigo-700"
							: "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
					}`
				}
			>
				<Icon className="h-4.5 w-4.5 shrink-0" />
				{label}
			</NavLink>
		))}
	</nav>
);

export const AppLayout = () => {
	const { user, logout } = useAuth();
	const navigate = useNavigate();

	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [profileMenuOpen, setProfileMenuOpen] = useState(false);
	const [notificationsOpen, setNotificationsOpen] = useState(false);
	const [headerSearch, setHeaderSearch] = useState("");
	const [reminders, setReminders] = useState({
		deadlines: [],
		interviews: [],
	});

	const profileRef = useRef(null);
	const notifRef = useRef(null);

	const loadReminders = useCallback(async () => {
		try {
			const data = await getDashboardStatsRequest();
			setReminders({
				deadlines: data.stats?.upcomingDeadlines || [],
				interviews: data.stats?.upcomingInterviews || [],
			});
		} catch {
			// Ignore silent header indicator error; page-level views handle errors
		}
	}, []);

	useEffect(() => {
		let active = true;
		getDashboardStatsRequest()
			.then((data) => {
				if (active) {
					setReminders({
						deadlines: data.stats?.upcomingDeadlines || [],
						interviews: data.stats?.upcomingInterviews || [],
					});
				}
			})
			.catch(() => {});

		const handleRefresh = () => {
			loadReminders();
		};
		window.addEventListener("applyflow:data-changed", handleRefresh);
		return () => {
			active = false;
			window.removeEventListener("applyflow:data-changed", handleRefresh);
		};
	}, [loadReminders]);

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (profileRef.current && !profileRef.current.contains(event.target)) {
				setProfileMenuOpen(false);
			}
			if (notifRef.current && !notifRef.current.contains(event.target)) {
				setNotificationsOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	const handleHeaderSearchSubmit = (e) => {
		e.preventDefault();
		const trimmed = headerSearch.trim();
		if (trimmed) {
			navigate(`/applications?search=${encodeURIComponent(trimmed)}`);
		} else {
			navigate("/applications");
		}
		setMobileMenuOpen(false);
	};

	const handleLogout = async () => {
		await logout();
		navigate("/login", { replace: true });
	};

	const totalReminders =
		reminders.deadlines.length + reminders.interviews.length;

	const initials = (user?.name || "U")
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase())
		.join("");

	return (
		<div className="min-h-screen bg-slate-50 lg:flex">
			{/* Desktop Sidebar */}
			<aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
				<div className="flex h-16 items-center border-b border-slate-100 px-5">
					<BrandLogo to="/dashboard" />
				</div>
				<SidebarLinks />
				<div className="border-t border-slate-100 p-4">
					<button
						type="button"
						onClick={handleLogout}
						className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
					>
						<LogOut className="h-4.5 w-4.5" />
						Sign Out
					</button>
				</div>
			</aside>

			{/* Mobile Drawer */}
			{mobileMenuOpen && (
				<div className="fixed inset-0 z-50 flex lg:hidden">
					<div
						className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
						onClick={() => setMobileMenuOpen(false)}
					/>
					<aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
						<div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
							<BrandLogo to="/dashboard" />
							<button
								type="button"
								onClick={() => setMobileMenuOpen(false)}
								className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
								aria-label="Close navigation menu"
							>
								<X className="h-5 w-5" />
							</button>
						</div>
						<SidebarLinks onNavigate={() => setMobileMenuOpen(false)} />
						<div className="border-t border-slate-100 p-4">
							<button
								type="button"
								onClick={handleLogout}
								className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
							>
								<LogOut className="h-4.5 w-4.5" />
								Sign Out
							</button>
						</div>
					</aside>
				</div>
			)}

			{/* Main Area */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
					<div className="flex items-center gap-3">
						<button
							type="button"
							onClick={() => setMobileMenuOpen(true)}
							className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
							aria-label="Open navigation menu"
						>
							<Menu className="h-5 w-5" />
						</button>
						<div className="lg:hidden">
							<BrandLogo to="/dashboard" size="sm" />
						</div>
					</div>

					<form
						onSubmit={handleHeaderSearchSubmit}
						className="hidden max-w-md flex-1 sm:block"
					>
						<div className="relative">
							<Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
							<input
								type="search"
								value={headerSearch}
								onChange={(e) => setHeaderSearch(e.target.value)}
								placeholder="Search company or role..."
								aria-label="Search applications"
								className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
							/>
						</div>
					</form>

					<div className="flex items-center gap-2 sm:gap-3">
						{/* Upcoming Deadlines & Interviews Indicator */}
						<div className="relative" ref={notifRef}>
							<button
								type="button"
								onClick={() => setNotificationsOpen((prev) => !prev)}
								className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
								aria-label="Upcoming deadlines and interviews"
							>
								<Bell className="h-4.5 w-4.5" />
								{totalReminders > 0 && (
									<span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
										{totalReminders > 9 ? "9+" : totalReminders}
									</span>
								)}
							</button>

							{notificationsOpen && (
								<div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
									<div className="flex items-center justify-between border-b border-slate-100 pb-2">
										<p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
											Upcoming Schedule
										</p>
										<Link
											to="/calendar"
											onClick={() => setNotificationsOpen(false)}
											className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
										>
											View Calendar
										</Link>
									</div>

									{totalReminders === 0 ? (
										<p className="py-6 text-center text-xs text-slate-500">
											No upcoming deadlines or interviews.
										</p>
									) : (
										<div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
											{reminders.interviews.map((item) => (
												<Link
													key={`int-${item._id}`}
													to={`/applications/${item._id}`}
													onClick={() => setNotificationsOpen(false)}
													className="block rounded-xl p-2 transition hover:bg-slate-50"
												>
													<div className="flex items-center justify-between gap-2">
														<span className="truncate text-xs font-semibold text-slate-900">
															{item.companyName}
														</span>
														<span className="shrink-0 rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
															Interview · {formatDaysRemaining(item.interviewDate)}
														</span>
													</div>
													<p className="truncate text-xs text-slate-500">
														{item.jobTitle} · {formatUtcDate(item.interviewDate)}
													</p>
												</Link>
											))}
											{reminders.deadlines.map((item) => (
												<Link
													key={`dl-${item._id}`}
													to={`/applications/${item._id}`}
													onClick={() => setNotificationsOpen(false)}
													className="block rounded-xl p-2 transition hover:bg-slate-50"
												>
													<div className="flex items-center justify-between gap-2">
														<span className="truncate text-xs font-semibold text-slate-900">
															{item.companyName}
														</span>
														<span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
															Deadline · {formatDaysRemaining(item.deadline)}
														</span>
													</div>
													<p className="truncate text-xs text-slate-500">
														{item.jobTitle} · {formatUtcDate(item.deadline)}
													</p>
												</Link>
											))}
										</div>
									)}
								</div>
							)}
						</div>

						{/* User Profile Dropdown */}
						<div className="relative" ref={profileRef}>
							<button
								type="button"
								onClick={() => setProfileMenuOpen((prev) => !prev)}
								className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-1.5 text-sm transition hover:bg-slate-50"
								aria-expanded={profileMenuOpen}
								aria-label="User profile menu"
							>
								<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-semibold text-white">
									{initials}
								</span>
								<span className="hidden max-w-28 truncate font-medium text-slate-700 sm:block">
									{user?.name}
								</span>
								<ChevronDown className="h-4 w-4 text-slate-400" />
							</button>

							{profileMenuOpen && (
								<div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
									<div className="border-b border-slate-100 px-3 py-2">
										<p className="truncate text-sm font-semibold text-slate-900">
											{user?.name}
										</p>
										<p className="truncate text-xs text-slate-500">{user?.email}</p>
									</div>
									<Link
										to="/profile"
										onClick={() => setProfileMenuOpen(false)}
										className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
									>
										<User className="h-4 w-4 text-slate-400" />
										Profile & Settings
									</Link>
									<button
										type="button"
										onClick={handleLogout}
										className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
									>
										<LogOut className="h-4 w-4" />
										Sign Out
									</button>
								</div>
							)}
						</div>
					</div>
				</header>

				<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
					<Outlet />
				</main>
			</div>
		</div>
	);
};
