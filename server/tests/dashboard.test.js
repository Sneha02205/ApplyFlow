import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import dotenv from "dotenv";
import mongoose from "mongoose";
import createApp from "../app.js";
import connectDB from "../config/db.js";
import Application from "../models/Application.js";
import User from "../models/User.js";

dotenv.config({ quiet: true });
process.env.NODE_ENV = "test";
if (!process.env.CLIENT_URL) {
	process.env.CLIENT_URL = "http://localhost:5173";
}
if (!process.env.JWT_SECRET) {
	process.env.JWT_SECRET = "test-jwt-secret-key-for-applyflow";
}

class CookieJar {
	constructor() {
		this.cookies = new Map();
	}

	updateFromResponse(res) {
		const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
		for (const header of setCookies) {
			const [nameValue, ...attrs] = header.split(";").map((p) => p.trim());
			const eqIdx = nameValue.indexOf("=");
			if (eqIdx === -1) continue;
			const name = nameValue.slice(0, eqIdx);
			const value = nameValue.slice(eqIdx + 1);
			const isCleared =
				value === "" ||
				attrs.some((a) => a.toLowerCase() === "max-age=0") ||
				attrs.some((a) => a.toLowerCase().startsWith("expires=thu, 01 jan 1970"));
			if (isCleared) {
				this.cookies.delete(name);
			} else {
				this.cookies.set(name, value);
			}
		}
	}

	toHeader() {
		return Array.from(this.cookies.entries())
			.map(([k, v]) => `${k}=${v}`)
			.join("; ");
	}
}

describe("ApplyFlow Dashboard Stats & Profile API", () => {
	let server;
	let baseUrl;
	const createdUserIds = [];
	const createdEmails = [];

	let userA;
	let userB;

	const request = async (path, { method = "GET", body, headers = {}, jar } = {}) => {
		const finalHeaders = { ...headers };
		if (jar && jar.toHeader()) {
			finalHeaders.Cookie = jar.toHeader();
		}

		let payload;
		if (body !== undefined) {
			payload = typeof body === "string" ? body : JSON.stringify(body);
			if (!finalHeaders["Content-Type"]) {
				finalHeaders["Content-Type"] = "application/json";
			}
		}

		const res = await fetch(`${baseUrl}${path}`, {
			method,
			headers: finalHeaders,
			body: payload,
		});

		if (jar) {
			jar.updateFromResponse(res);
		}

		const data = await res.json();
		return { res, data };
	};

	const createAuthenticatedUser = async (prefix) => {
		const jar = new CookieJar();
		const csrfRes = await request("/api/auth/csrf-token", { jar });
		assert.equal(csrfRes.res.status, 200);

		const email = `${prefix}.${crypto.randomUUID()}@applyflow.test`;
		createdEmails.push(email.toLowerCase());

		const regRes = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfRes.data.csrfToken },
			body: {
				name: `${prefix} Tester`,
				email,
				password: "Password123",
			},
		});

		assert.equal(regRes.res.status, 201);
		createdUserIds.push(regRes.data.user.id);

		return {
			id: regRes.data.user.id,
			email,
			jar,
			csrfToken: regRes.data.csrfToken,
		};
	};

	const isoDateDaysFromNow = (days) => {
		const now = new Date();
		const target = new Date(
			Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)
		);
		return target.toISOString().slice(0, 10);
	};

	before(async () => {
		await connectDB();
		const app = createApp();
		server = http.createServer(app);
		await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
		const address = server.address();
		baseUrl = `http://127.0.0.1:${address.port}`;

		userA = await createAuthenticatedUser("dasha");
		userB = await createAuthenticatedUser("dashb");
	});

	after(async () => {
		if (createdUserIds.length > 0) {
			await Application.deleteMany({ user: { $in: createdUserIds } });
		}
		if (createdEmails.length > 0) {
			await User.deleteMany({ email: { $in: createdEmails } });
		}
		if (server) {
			await new Promise((resolve) => server.close(resolve));
		}
		await mongoose.connection.close();
	});

	it("blocks unauthenticated requests and validates tzOffset on /api/dashboard/stats", async () => {
		const unauth = await request("/api/dashboard/stats");
		assert.equal(unauth.res.status, 401);

		const badTz = await request("/api/dashboard/stats?tzOffset=9999", {
			jar: userA.jar,
		});
		assert.equal(badTz.res.status, 400);
	});

	it("returns zeroed stats without NaN or Infinity for a user with empty dataset", async () => {
		const { res, data } = await request("/api/dashboard/stats", {
			jar: userA.jar,
		});

		assert.equal(res.status, 200);
		assert.equal(data.success, true);
		assert.deepEqual(data.stats.summary, {
			totalApplications: 0,
			activeApplications: 0,
			interviewsCount: 0,
			upcomingInterviewsCount: 0,
			offersCount: 0,
			upcomingDeadlinesCount: 0,
			responseRate: 0,
			interviewRate: 0,
			offerRate: 0,
		});
		assert.deepEqual(data.stats.statusBreakdown, [
			{ status: "Applied", count: 0 },
			{ status: "Assessment", count: 0 },
			{ status: "Interview", count: 0 },
			{ status: "Offer", count: 0 },
			{ status: "Rejected", count: 0 },
		]);
		assert.deepEqual(data.stats.upcomingDeadlines, []);
		assert.deepEqual(data.stats.upcomingInterviews, []);
		assert.deepEqual(data.stats.recentApplications, []);
		assert.deepEqual(data.stats.applicationTrend, []);
	});

	it("computes accurate aggregations, upcoming date boundaries, and isolates users", async () => {
		const todayStr = isoDateDaysFromNow(0);
		const tomorrowStr = isoDateDaysFromNow(1);
		const nextWeekStr = isoDateDaysFromNow(7);
		const yesterdayStr = isoDateDaysFromNow(-1);

		const seedA = [
			{
				companyName: "TodayDeadlineCo",
				jobTitle: "SWE Intern",
				jobType: "Internship",
				applicationStatus: "Applied",
				applicationDate: todayStr,
				deadline: todayStr,
			},
			{
				companyName: "InterviewSoonCo",
				jobTitle: "Frontend Intern",
				jobType: "Internship",
				applicationStatus: "Interview",
				applicationDate: todayStr,
				deadline: nextWeekStr,
				interviewDate: tomorrowStr,
			},
			{
				companyName: "PastDeadlineCo",
				jobTitle: "Backend Developer",
				jobType: "Full-time",
				applicationStatus: "Assessment",
				applicationDate: yesterdayStr,
				deadline: yesterdayStr,
				interviewDate: yesterdayStr,
			},
			{
				companyName: "OfferCo",
				jobTitle: "Cloud Intern",
				jobType: "Internship",
				applicationStatus: "Offer",
				applicationDate: todayStr,
				deadline: nextWeekStr, // Should NOT count as upcoming deadline because status is Offer
			},
			{
				companyName: "RejectedCo",
				jobTitle: "QA Intern",
				jobType: "Part-time",
				applicationStatus: "Rejected",
				applicationDate: yesterdayStr,
				deadline: nextWeekStr, // Should NOT count as upcoming deadline because status is Rejected
				interviewDate: tomorrowStr, // Should NOT count as upcoming interview because status is Rejected
			},
		];

		for (const item of seedA) {
			const res = await request("/api/applications", {
				method: "POST",
				jar: userA.jar,
				headers: { "X-CSRF-Token": userA.csrfToken },
				body: item,
			});
			assert.equal(res.res.status, 201);
		}

		// Seed data for userB to verify strict isolation
		const resB = await request("/api/applications", {
			method: "POST",
			jar: userB.jar,
			headers: { "X-CSRF-Token": userB.csrfToken },
			body: {
				companyName: "UserBOnlyCo",
				jobTitle: "Staff Engineer",
				applicationStatus: "Offer",
				deadline: tomorrowStr,
				interviewDate: tomorrowStr,
			},
		});
		assert.equal(resB.res.status, 201);

		const { res, data } = await request("/api/dashboard/stats?tzOffset=0", {
			jar: userA.jar,
		});
		assert.equal(res.status, 200);

		const { summary, statusBreakdown, upcomingDeadlines, upcomingInterviews, recentApplications, applicationTrend } =
			data.stats;

		// 5 apps for userA: 1 Applied, 1 Assessment, 1 Interview, 1 Offer, 1 Rejected
		assert.equal(summary.totalApplications, 5);
		assert.equal(summary.activeApplications, 3);
		assert.equal(summary.interviewsCount, 1);
		assert.equal(summary.upcomingInterviewsCount, 1);
		assert.equal(summary.offersCount, 1);
		assert.equal(summary.upcomingDeadlinesCount, 2); // TodayDeadlineCo + InterviewSoonCo
		assert.equal(summary.responseRate, 80); // 4/5 beyond Applied
		assert.equal(summary.interviewRate, 40); // (1 Interview + 1 Offer)/5
		assert.equal(summary.offerRate, 20); // 1/5

		assert.deepEqual(statusBreakdown, [
			{ status: "Applied", count: 1 },
			{ status: "Assessment", count: 1 },
			{ status: "Interview", count: 1 },
			{ status: "Offer", count: 1 },
			{ status: "Rejected", count: 1 },
		]);

		assert.deepEqual(
			upcomingDeadlines.map((d) => d.companyName),
			["TodayDeadlineCo", "InterviewSoonCo"]
		);
		assert.deepEqual(
			upcomingInterviews.map((i) => i.companyName),
			["InterviewSoonCo"]
		);
		assert.equal(recentApplications.length, 5);
		assert.ok(
			recentApplications.every((app) => app.companyName !== "UserBOnlyCo")
		);
		assert.ok(applicationTrend.length >= 1);

		// Verify userB sees only userB's 1 application
		const statsB = await request("/api/dashboard/stats?tzOffset=0", {
			jar: userB.jar,
		});
		assert.equal(statsB.res.status, 200);
		assert.equal(statsB.data.stats.summary.totalApplications, 1);
		assert.equal(statsB.data.stats.summary.offersCount, 1);
	});

	it("allows authenticated profile name update via PATCH /api/auth/me", async () => {
		const badUpdate = await request("/api/auth/me", {
			method: "PATCH",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: { name: "   " },
		});
		assert.equal(badUpdate.res.status, 400);

		const updateRes = await request("/api/auth/me", {
			method: "PATCH",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: { name: "  Updated Name  " },
		});
		assert.equal(updateRes.res.status, 200);
		assert.equal(updateRes.data.user.name, "Updated Name");
		assert.equal(updateRes.data.user.email, userA.email);
	});
});
