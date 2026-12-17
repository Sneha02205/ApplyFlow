export const EmptyState = ({
	icon: Icon,
	title,
	description,
	actionLabel,
	onAction,
}) => (
	<div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
		{Icon && (
			<div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
				<Icon className="h-6 w-6" />
			</div>
		)}
		<h3 className="text-base font-semibold text-slate-900">{title}</h3>
		{description && (
			<p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
		)}
		{actionLabel && onAction && (
			<button
				type="button"
				onClick={onAction}
				className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
			>
				{actionLabel}
			</button>
		)}
	</div>
);
