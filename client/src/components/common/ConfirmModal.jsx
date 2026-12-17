import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

export const ConfirmModal = ({
	isOpen,
	title,
	description,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	isLoading = false,
	onConfirm,
	onCancel,
}) => {
	useEffect(() => {
		if (!isOpen) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape" && !isLoading) {
				onCancel();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isOpen, isLoading, onCancel]);

	if (!isOpen) return null;

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
			role="dialog"
			aria-modal="true"
			aria-labelledby="confirm-modal-title"
		>
			<div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
				<div className="flex items-start justify-between gap-4">
					<div className="flex items-start gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
							<AlertTriangle className="h-5 w-5" />
						</div>
						<div>
							<h3
								id="confirm-modal-title"
								className="text-base font-semibold text-slate-900"
							>
								{title}
							</h3>
							<p className="mt-1.5 text-sm text-slate-600">{description}</p>
						</div>
					</div>
					<button
						type="button"
						onClick={onCancel}
						disabled={isLoading}
						className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
						aria-label="Close modal"
					>
						<X className="h-4 w-4" />
					</button>
				</div>

				<div className="mt-6 flex items-center justify-end gap-3">
					<button
						type="button"
						onClick={onCancel}
						disabled={isLoading}
						className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
					>
						{cancelLabel}
					</button>
					<button
						type="button"
						onClick={onConfirm}
						disabled={isLoading}
						className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{isLoading ? "Deleting..." : confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
};
