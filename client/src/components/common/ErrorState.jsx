import { AlertTriangle, RefreshCw } from "lucide-react";

export const ErrorState = ({
	title = "Unable to load data",
	message,
	onRetry,
}) => (
	<div
		className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center"
		role="alert"
	>
		<div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
			<AlertTriangle className="h-5 w-5" />
		</div>
		<h3 className="text-base font-semibold text-slate-900">{title}</h3>
		{message && <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>}
		{onRetry && (
			<button
				type="button"
				onClick={onRetry}
				className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
			>
				<RefreshCw className="h-4 w-4" />
				Try Again
			</button>
		)}
	</div>
);
