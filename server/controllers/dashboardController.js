import {
	APPLICATION_STATUSES,
	JOB_TYPES,
} from "../constants/applicationConstants.js";
import Application from "../models/Application.js";

const computeTodayBoundaryUtc = (tzOffsetMinutes = 0) => {
	const shiftedNow = new Date(Date.now() - tzOffsetMinutes * 60_000);
	return new Date(
		Date.UTC(
			shiftedNow.getUTCFullYear(),
			shiftedNow.getUTCMonth(),
			shiftedNow.getUTCDate()
		)
	);
};

const safePercentage = (numerator, denominator) => {
	if (!denominator || denominator <= 0) return 0;
	const value = (numerator / denominator) * 100;
	return Number.isFinite(value) ? Number(value.toFixed(1)) : 0;
};

export const getDashboardStats = async (req, res) => {
	const userId = req.user._id;
	const tzOffset = Number.isInteger(req.query.tzOffset) ? req.query.tzOffset : 0;
	const todayUtc = computeTodayBoundaryUtc(tzOffset);

	// Six months ago UTC boundary for monthly trend grouping
	const sixMonthsAgo = new Date(
		Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth() - 5, 1)
	);

	const [facetResult] = await Application.aggregate([
		{ $match: { user: userId } },
		{
			$facet: {
				totalCount: [{ $count: "count" }],
				byStatus: [
					{ $group: { _id: "$applicationStatus", count: { $sum: 1 } } },
				],
				byJobType: [
					{ $group: { _id: "$jobType", count: { $sum: 1 } } },
				],
				upcomingDeadlinesCount: [
					{
						$match: {
							deadline: { $ne: null, $gte: todayUtc },
							applicationStatus: { $nin: ["Offer", "Rejected"] },
						},
					},
					{ $count: "count" },
				],
				upcomingDeadlines: [
					{
						$match: {
							deadline: { $ne: null, $gte: todayUtc },
							applicationStatus: { $nin: ["Offer", "Rejected"] },
						},
					},
					{ $sort: { deadline: 1, _id: 1 } },
					{ $limit: 5 },
					{
						$project: {
							companyName: 1,
							jobTitle: 1,
							applicationStatus: 1,
							jobType: 1,
							workMode: 1,
							deadline: 1,
						},
					},
				],
				upcomingInterviewsCount: [
					{
						$match: {
							interviewDate: { $ne: null, $gte: todayUtc },
							applicationStatus: { $ne: "Rejected" },
						},
					},
					{ $count: "count" },
				],
				upcomingInterviews: [
					{
						$match: {
							interviewDate: { $ne: null, $gte: todayUtc },
							applicationStatus: { $ne: "Rejected" },
						},
					},
					{ $sort: { interviewDate: 1, _id: 1 } },
					{ $limit: 5 },
					{
						$project: {
							companyName: 1,
							jobTitle: 1,
							applicationStatus: 1,
							workMode: 1,
							location: 1,
							interviewDate: 1,
						},
					},
				],
				recentApplications: [
					{ $sort: { createdAt: -1, _id: -1 } },
					{ $limit: 5 },
					{
						$project: {
							companyName: 1,
							jobTitle: 1,
							jobType: 1,
							workMode: 1,
							applicationStatus: 1,
							applicationDate: 1,
							deadline: 1,
							createdAt: 1,
						},
					},
				],
				monthlyTrend: [
					{ $match: { applicationDate: { $gte: sixMonthsAgo } } },
					{
						$group: {
							_id: {
								year: { $year: "$applicationDate" },
								month: { $month: "$applicationDate" },
							},
							count: { $sum: 1 },
						},
					},
					{ $sort: { "_id.year": 1, "_id.month": 1 } },
				],
			},
		},
	]);

	const statusMap = new Map(
		(facetResult?.byStatus || []).map((item) => [item._id, item.count])
	);
	const statusBreakdown = APPLICATION_STATUSES.map((status) => ({
		status,
		count: statusMap.get(status) || 0,
	}));

	const jobTypeMap = new Map(
		(facetResult?.byJobType || []).map((item) => [item._id, item.count])
	);
	const jobTypeBreakdown = JOB_TYPES.map((jobType) => ({
		jobType,
		count: jobTypeMap.get(jobType) || 0,
	}));

	const totalApplications = facetResult?.totalCount?.[0]?.count || 0;
	const appliedCount = statusMap.get("Applied") || 0;
	const assessmentCount = statusMap.get("Assessment") || 0;
	const interviewsCount = statusMap.get("Interview") || 0;
	const offersCount = statusMap.get("Offer") || 0;
	const activeApplications = appliedCount + assessmentCount + interviewsCount;
	const respondedCount = totalApplications - appliedCount;

	const upcomingDeadlinesCount =
		facetResult?.upcomingDeadlinesCount?.[0]?.count || 0;
	const upcomingInterviewsCount =
		facetResult?.upcomingInterviewsCount?.[0]?.count || 0;

	const applicationTrend = (facetResult?.monthlyTrend || []).map((entry) => {
		const monthStr = String(entry._id.month).padStart(2, "0");
		return {
			month: `${entry._id.year}-${monthStr}`,
			count: entry.count,
		};
	});

	return res.status(200).json({
		success: true,
		stats: {
			summary: {
				totalApplications,
				activeApplications,
				interviewsCount,
				upcomingInterviewsCount,
				offersCount,
				upcomingDeadlinesCount,
				responseRate: safePercentage(respondedCount, totalApplications),
				interviewRate: safePercentage(
					interviewsCount + offersCount,
					totalApplications
				),
				offerRate: safePercentage(offersCount, totalApplications),
			},
			statusBreakdown,
			jobTypeBreakdown,
			applicationTrend,
			upcomingDeadlines: facetResult?.upcomingDeadlines || [],
			upcomingInterviews: facetResult?.upcomingInterviews || [],
			recentApplications: facetResult?.recentApplications || [],
		},
	});
};
