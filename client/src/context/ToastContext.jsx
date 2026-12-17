import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
	const [toasts, setToasts] = useState([]);

	const dismissToast = useCallback((id) => {
		setToasts((prev) => prev.filter((item) => item.id !== id));
	}, []);

	const showToast = useCallback(
		(message, type = "success") => {
			const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
			setToasts((prev) => [...prev, { id, message, type }]);
			setTimeout(() => dismissToast(id), 4000);
		},
		[dismissToast]
	);

	return (
		<ToastContext.Provider value={{ showToast }}>
			{children}
			<div
				aria-live="polite"
				className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-full sm:max-w-sm"
			>
				{toasts.map((toast) => (
					<div
						key={toast.id}
						className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg transition-all ${
							toast.type === "error"
								? "border-rose-200 text-rose-900"
								: "border-emerald-200 text-slate-900"
						}`}
					>
						{toast.type === "error" ? (
							<AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
						) : (
							<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
						)}
						<p className="flex-1 text-sm font-medium">{toast.message}</p>
						<button
							type="button"
							onClick={() => dismissToast(toast.id)}
							className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
							aria-label="Dismiss notification"
						>
							<X className="h-4 w-4" />
						</button>
					</div>
				))}
			</div>
		</ToastContext.Provider>
	);
};

export const useToast = () => {
	const ctx = useContext(ToastContext);
	if (!ctx) {
		throw new Error("useToast must be used within a ToastProvider");
	}
	return ctx;
};
