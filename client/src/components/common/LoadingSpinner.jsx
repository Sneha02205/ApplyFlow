export const LoadingSpinner = ({ label = "Loading...", fullScreen = false }) => {
	const wrapper = fullScreen
		? "flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4"
		: "flex flex-col items-center justify-center py-12 px-4";

	return (
		<div className={wrapper} role="status" aria-live="polite">
			<div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-indigo-600" />
			{label && <p className="mt-3 text-sm font-medium text-slate-600">{label}</p>}
		</div>
	);
};
