import { STATUS_STYLES } from "../../constants/applicationOptions";

export const StatusBadge = ({ status }) => {
	const style = STATUS_STYLES[status] || STATUS_STYLES.Applied;

	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.badge}`}
		>
			<span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
			{status}
		</span>
	);
};
