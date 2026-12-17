import mongoose from "mongoose";
import {
	APPLICATION_STATUSES,
	JOB_TYPES,
	WORK_MODES,
} from "../constants/applicationConstants.js";

const applicationSchema = new mongoose.Schema(
	{
		user: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: [true, "User reference is required"],
			index: true,
		},
		companyName: {
			type: String,
			required: [true, "Company name is required"],
			trim: true,
			minlength: [1, "Company name cannot be empty"],
			maxlength: [120, "Company name cannot exceed 120 characters"],
		},
		jobTitle: {
			type: String,
			required: [true, "Job title is required"],
			trim: true,
			minlength: [1, "Job title cannot be empty"],
			maxlength: [120, "Job title cannot exceed 120 characters"],
		},
		jobType: {
			type: String,
			enum: {
				values: JOB_TYPES,
				message: `Job type must be one of: ${JOB_TYPES.join(", ")}`,
			},
			default: "Internship",
			required: true,
		},
		location: {
			type: String,
			trim: true,
			maxlength: [120, "Location cannot exceed 120 characters"],
			default: "",
		},
		workMode: {
			type: String,
			enum: {
				values: WORK_MODES,
				message: `Work mode must be one of: ${WORK_MODES.join(", ")}`,
			},
			default: "Remote",
			required: true,
		},
		applicationStatus: {
			type: String,
			enum: {
				values: APPLICATION_STATUSES,
				message: `Application status must be one of: ${APPLICATION_STATUSES.join(", ")}`,
			},
			default: "Applied",
			required: true,
		},
		applicationDate: {
			type: Date,
			default: Date.now,
			required: [true, "Application date is required"],
		},
		deadline: {
			type: Date,
			default: null,
		},
		interviewDate: {
			type: Date,
			default: null,
		},
		jobLink: {
			type: String,
			trim: true,
			maxlength: [500, "Job link cannot exceed 500 characters"],
			default: "",
			validate: {
				validator: (value) => {
					if (!value) return true;
					try {
						const parsed = new URL(value);
						return parsed.protocol === "http:" || parsed.protocol === "https:";
					} catch {
						return false;
					}
				},
				message: "Job link must be a valid HTTP or HTTPS URL",
			},
		},
		salary: {
			type: String,
			trim: true,
			maxlength: [100, "Salary/stipend cannot exceed 100 characters"],
			default: "",
		},
		notes: {
			type: String,
			trim: true,
			maxlength: [5000, "Notes cannot exceed 5000 characters"],
			default: "",
		},
	},
	{
		timestamps: true,
		toJSON: {
			transform: (_doc, ret) => {
				delete ret.__v;
				return ret;
			},
		},
		toObject: {
			transform: (_doc, ret) => {
				delete ret.__v;
				return ret;
			},
		},
	}
);

// Compound indexes scoped by user for common queries and sorts
applicationSchema.index({ user: 1, applicationDate: -1 });
applicationSchema.index({ user: 1, deadline: 1 });
applicationSchema.index({ user: 1, applicationStatus: 1, jobType: 1, workMode: 1 });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
