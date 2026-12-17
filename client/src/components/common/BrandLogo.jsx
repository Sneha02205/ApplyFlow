import { Link } from "react-router-dom";

export const BrandLogo = ({ to = "/", size = "md", showTagline = false }) => {
	const iconSize = size === "sm" ? "h-8 w-8" : "h-9 w-9";
	const textSize = size === "sm" ? "text-lg" : "text-xl";

	return (
		<Link to={to} className="inline-flex items-center gap-2.5 focus:outline-none">
			<span
				className={`inline-flex ${iconSize} items-center justify-center rounded-xl bg-indigo-600 shadow-xs`}
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					className="h-5 w-5"
					aria-hidden="true"
				>
					<path
						d="M6.5 18L12 6L17.5 18"
						stroke="#FFFFFF"
						strokeWidth="2.2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
					<path
						d="M8.75 14H15.25"
						stroke="#C7D2FE"
						strokeWidth="2"
						strokeLinecap="round"
					/>
				</svg>
			</span>
			<span className="flex flex-col">
				<span
					className={`${textSize} font-bold tracking-tight text-slate-900 leading-none`}
				>
					Apply<span className="text-indigo-600">Flow</span>
				</span>
				{showTagline && (
					<span className="mt-0.5 text-xs font-medium text-slate-500">
						Your job search, organized.
					</span>
				)}
			</span>
		</Link>
	);
};
