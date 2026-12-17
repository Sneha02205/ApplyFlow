import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const NotFoundPage = () => {
	const { isAuthenticated } = useAuth();

	return (
		<div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
			<span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
				404
			</span>
			<h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
				Page not found
			</h1>
			<p className="mt-2 max-w-md text-sm text-slate-600">
				The page you are looking for doesn&apos;t exist or may have been moved.
			</p>
			<Link
				to={isAuthenticated ? "/dashboard" : "/"}
				className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
			>
				<ArrowLeft className="h-4 w-4" />
				{isAuthenticated ? "Back to Dashboard" : "Back to Home"}
			</Link>
		</div>
	);
};
