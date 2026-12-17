import { APPLICATION_UPDATABLE_FIELDS } from "../constants/applicationConstants.js";
import Application from "../models/Application.js";
import AppError from "../utils/AppError.js";
import { escapeRegex, pickAllowedFields } from "../utils/objectHelpers.js";

export const createApplication = async (req, res) => {
	const payload = pickAllowedFields(req.body, APPLICATION_UPDATABLE_FIELDS);

	const application = await Application.create({
		...payload,
		user: req.user._id,
	});

	return res.status(201).json({
		success: true,
		message: "Application created successfully",
		application,
	});
};

export const getApplications = async (req, res) => {
	const filter = { user: req.user._id };

	if (req.query.search) {
		const escaped = escapeRegex(req.query.search);
		filter.$or = [
			{ companyName: { $regex: escaped, $options: "i" } },
			{ jobTitle: { $regex: escaped, $options: "i" } },
		];
	}

	if (req.query.status) {
		filter.applicationStatus = req.query.status;
	}

	if (req.query.jobType) {
		filter.jobType = req.query.jobType;
	}

	if (req.query.workMode) {
		filter.workMode = req.query.workMode;
	}

	const sortBy = req.query.sortBy || "applicationDate";
	const sortDirection = req.query.sortOrder === "asc" ? 1 : -1;
	const sort = { [sortBy]: sortDirection, _id: -1 };

	const page = Number(req.query.page) || 1;
	const limit = Number(req.query.limit) || 10;
	const skip = (page - 1) * limit;

	const [applications, total] = await Promise.all([
		Application.find(filter).sort(sort).skip(skip).limit(limit),
		Application.countDocuments(filter),
	]);

	const totalPages = Math.ceil(total / limit);

	return res.status(200).json({
		success: true,
		applications,
		pagination: {
			total,
			page,
			limit,
			totalPages,
			hasNextPage: page < totalPages,
			hasPrevPage: page > 1,
		},
	});
};

export const getApplicationById = async (req, res) => {
	const application = await Application.findOne({
		_id: req.params.id,
		user: req.user._id,
	});

	if (!application) {
		throw new AppError("Application not found", 404);
	}

	return res.status(200).json({
		success: true,
		application,
	});
};

export const replaceApplication = async (req, res) => {
	const payload = pickAllowedFields(req.body, APPLICATION_UPDATABLE_FIELDS);

	const application = await Application.findOne({
		_id: req.params.id,
		user: req.user._id,
	});

	if (!application) {
		throw new AppError("Application not found", 404);
	}

	application.companyName = payload.companyName;
	application.jobTitle = payload.jobTitle;
	application.jobType = payload.jobType ?? "Internship";
	application.location = payload.location ?? "";
	application.workMode = payload.workMode ?? "Remote";
	application.applicationStatus = payload.applicationStatus ?? "Applied";
	application.applicationDate =
		payload.applicationDate ?? application.applicationDate;
	application.deadline = payload.deadline ?? null;
	application.interviewDate = payload.interviewDate ?? null;
	application.jobLink = payload.jobLink ?? "";
	application.salary = payload.salary ?? "";
	application.notes = payload.notes ?? "";

	await application.save();

	return res.status(200).json({
		success: true,
		message: "Application updated successfully",
		application,
	});
};

export const updateApplication = async (req, res) => {
	const updates = pickAllowedFields(req.body, APPLICATION_UPDATABLE_FIELDS);

	const application = await Application.findOneAndUpdate(
		{ _id: req.params.id, user: req.user._id },
		{ $set: updates },
		{ returnDocument: "after", runValidators: true }
	);

	if (!application) {
		throw new AppError("Application not found", 404);
	}

	return res.status(200).json({
		success: true,
		message: "Application updated successfully",
		application,
	});
};

export const deleteApplication = async (req, res) => {
	const application = await Application.findOneAndDelete({
		_id: req.params.id,
		user: req.user._id,
	});

	if (!application) {
		throw new AppError("Application not found", 404);
	}

	return res.status(200).json({
		success: true,
		message: "Application deleted successfully",
	});
};
