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

describe("ApplyFlow Applications CRUD API", () => {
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

	before(async () => {
		await connectDB();
		const app = createApp();
		server = http.createServer(app);
		await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
		const address = server.address();
		baseUrl = `http://127.0.0.1:${address.port}`;

		userA = await createAuthenticatedUser("usera");
		userB = await createAuthenticatedUser("userb");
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

	it("blocks unauthenticated requests and missing CSRF tokens on application endpoints", async () => {
		const fakeId = new mongoose.Types.ObjectId().toString();

		const unauthGet = await request("/api/applications");
		assert.equal(unauthGet.res.status, 401);

		const unauthPost = await request("/api/applications", {
			method: "POST",
			body: { companyName: "Acme", jobTitle: "Intern" },
		});
		assert.equal(unauthPost.res.status, 401);

		const unauthGetOne = await request(`/api/applications/${fakeId}`);
		assert.equal(unauthGetOne.res.status, 401);

		const unauthPatch = await request(`/api/applications/${fakeId}`, {
			method: "PATCH",
			body: { applicationStatus: "Interview" },
		});
		assert.equal(unauthPatch.res.status, 401);

		const unauthDelete = await request(`/api/applications/${fakeId}`, {
			method: "DELETE",
		});
		assert.equal(unauthDelete.res.status, 401);

		// Authenticated without CSRF token on state-changing request
		const noCsrfPost = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			body: { companyName: "Acme", jobTitle: "Intern" },
		});
		assert.equal(noCsrfPost.res.status, 403);
	});

	it("validates application inputs and invalid MongoDB ObjectIds", async () => {
		// Missing required fields
		const missing = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: { companyName: "   " },
		});
		assert.equal(missing.res.status, 400);

		// Invalid enums, URL, and calendar rollover date
		const invalidEnum = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				companyName: "Stripe",
				jobTitle: "SWE Intern",
				applicationStatus: "Accepted",
			},
		});
		assert.equal(invalidEnum.res.status, 400);

		const invalidLink = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				companyName: "Stripe",
				jobTitle: "SWE Intern",
				jobLink: "javascript:alert(1)",
			},
		});
		assert.equal(invalidLink.res.status, 400);

		const invalidDate = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				companyName: "Stripe",
				jobTitle: "SWE Intern",
				deadline: "2026-02-30",
			},
		});
		assert.equal(invalidDate.res.status, 400);

		// Invalid ObjectId
		const badIdGet = await request("/api/applications/not-a-valid-id", {
			jar: userA.jar,
		});
		assert.equal(badIdGet.res.status, 400);
		assert.equal(badIdGet.data.message, "Invalid application ID");

		const badIdPatch = await request("/api/applications/12345", {
			method: "PATCH",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: { applicationStatus: "Offer" },
		});
		assert.equal(badIdPatch.res.status, 400);

		const badIdDelete = await request("/api/applications/12345", {
			method: "DELETE",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
		});
		assert.equal(badIdDelete.res.status, 400);
	});

	it("creates, reads, updates (PUT & PATCH), prevents ownership tampering, and deletes applications", async () => {
		// Create with attempt to spoof user ownership to userB
		const createRes = await request("/api/applications", {
			method: "POST",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				user: userB.id,
				companyName: "  Google  ",
				jobTitle: "  Software Engineering Intern  ",
				jobType: "Internship",
				location: "Bengaluru",
				workMode: "Hybrid",
				applicationStatus: "Applied",
				applicationDate: "2026-12-01",
				deadline: "2026-12-30",
				interviewDate: "2026-12-22T10:00:00.000Z",
				jobLink: "https://careers.google.com/jobs/123",
				salary: "₹1,00,000/month",
				notes: "Referral submitted via alumni.",
			},
		});

		assert.equal(createRes.res.status, 201);
		assert.equal(createRes.data.success, true);
		const app = createRes.data.application;
		assert.equal(app.user, userA.id);
		assert.equal(app.companyName, "Google");
		assert.equal(app.jobTitle, "Software Engineering Intern");
		assert.equal(app.salary, "₹1,00,000/month");

		// Retrieve by ID
		const getOne = await request(`/api/applications/${app._id}`, {
			jar: userA.jar,
		});
		assert.equal(getOne.res.status, 200);
		assert.equal(getOne.data.application._id, app._id);

		// PATCH only applicationStatus + attempt ownership change in PATCH
		const patchRes = await request(`/api/applications/${app._id}`, {
			method: "PATCH",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				user: userB.id,
				applicationStatus: "Interview",
				deadline: null,
			},
		});
		assert.equal(patchRes.res.status, 200);
		assert.equal(patchRes.data.application.applicationStatus, "Interview");
		assert.equal(patchRes.data.application.deadline, null);
		assert.equal(patchRes.data.application.user, userA.id);
		// Unmodified fields must stay intact
		assert.equal(patchRes.data.application.notes, "Referral submitted via alumni.");
		assert.equal(patchRes.data.application.salary, "₹1,00,000/month");

		// PATCH with ONLY disallowed ownership field must be rejected
		const ownerOnlyPatch = await request(`/api/applications/${app._id}`, {
			method: "PATCH",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: { user: userB.id },
		});
		assert.equal(ownerOnlyPatch.res.status, 400);

		// PUT full replacement (resets omitted optional fields, keeps ownership)
		const putRes = await request(`/api/applications/${app._id}`, {
			method: "PUT",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
			body: {
				user: userB.id,
				companyName: "Alphabet",
				jobTitle: "STEP Intern",
				jobType: "Internship",
				workMode: "Onsite",
				applicationStatus: "Offer",
			},
		});
		assert.equal(putRes.res.status, 200);
		assert.equal(putRes.data.application.companyName, "Alphabet");
		assert.equal(putRes.data.application.workMode, "Onsite");
		assert.equal(putRes.data.application.applicationStatus, "Offer");
		assert.equal(putRes.data.application.notes, "");
		assert.equal(putRes.data.application.salary, "");
		assert.equal(putRes.data.application.user, userA.id);

		// Cross-user access prevention (userB cannot read, update, or delete userA's app)
		const crossGet = await request(`/api/applications/${app._id}`, {
			jar: userB.jar,
		});
		assert.equal(crossGet.res.status, 404);

		const crossPatch = await request(`/api/applications/${app._id}`, {
			method: "PATCH",
			jar: userB.jar,
			headers: { "X-CSRF-Token": userB.csrfToken },
			body: { applicationStatus: "Rejected" },
		});
		assert.equal(crossPatch.res.status, 404);

		const crossPut = await request(`/api/applications/${app._id}`, {
			method: "PUT",
			jar: userB.jar,
			headers: { "X-CSRF-Token": userB.csrfToken },
			body: { companyName: "Hacked", jobTitle: "Hacked" },
		});
		assert.equal(crossPut.res.status, 404);

		const crossDelete = await request(`/api/applications/${app._id}`, {
			method: "DELETE",
			jar: userB.jar,
			headers: { "X-CSRF-Token": userB.csrfToken },
		});
		assert.equal(crossDelete.res.status, 404);

		// Verify userA's application was untouched after cross-user attempts
		const verifyStillExists = await request(`/api/applications/${app._id}`, {
			jar: userA.jar,
		});
		assert.equal(verifyStillExists.res.status, 200);
		assert.equal(verifyStillExists.data.application.companyName, "Alphabet");

		// Owner delete
		const deleteRes = await request(`/api/applications/${app._id}`, {
			method: "DELETE",
			jar: userA.jar,
			headers: { "X-CSRF-Token": userA.csrfToken },
		});
		assert.equal(deleteRes.res.status, 200);

		const afterDelete = await request(`/api/applications/${app._id}`, {
			jar: userA.jar,
		});
		assert.equal(afterDelete.res.status, 404);
	});

	it("supports search, filtering, sorting, and pagination scoped to authenticated user", async () => {
		const seedForA = [
			{
				companyName: "Stripe",
				jobTitle: "Backend Intern (C++)",
				jobType: "Internship",
				workMode: "Remote",
				applicationStatus: "Applied",
				applicationDate: "2026-12-05",
				deadline: "2026-12-28",
			},
			{
				companyName: "Vercel",
				jobTitle: "Frontend Developer",
				jobType: "Full-time",
				workMode: "Remote",
				applicationStatus: "Assessment",
				applicationDate: "2026-12-10",
				deadline: "2026-12-20",
			},
			{
				companyName: "Linear",
				jobTitle: "Product Engineer",
				jobType: "Full-time",
				workMode: "Hybrid",
				applicationStatus: "Interview",
				applicationDate: "2026-12-08",
				deadline: "2026-12-24",
			},
			{
				companyName: "Figma",
				jobTitle: "Design Systems Intern",
				jobType: "Internship",
				workMode: "Onsite",
				applicationStatus: "Applied",
				applicationDate: "2026-12-12",
				deadline: "2027-01-05",
			},
		];

		for (const item of seedForA) {
			const res = await request("/api/applications", {
				method: "POST",
				jar: userA.jar,
				headers: { "X-CSRF-Token": userA.csrfToken },
				body: item,
			});
			assert.equal(res.res.status, 201);
		}

		// Create an application for userB that must never appear in userA's results
		const userBCreate = await request("/api/applications", {
			method: "POST",
			jar: userB.jar,
			headers: { "X-CSRF-Token": userB.csrfToken },
			body: {
				companyName: "Stripe",
				jobTitle: "Secret UserB Role",
				applicationStatus: "Offer",
			},
		});
		assert.equal(userBCreate.res.status, 201);

		// Search with regex special characters ("C++")
		const searchRegex = await request(
			"/api/applications?search=" + encodeURIComponent("C++"),
			{ jar: userA.jar }
		);
		assert.equal(searchRegex.res.status, 200);
		assert.equal(searchRegex.data.applications.length, 1);
		assert.equal(searchRegex.data.applications[0].companyName, "Stripe");

		// Search "Stripe" must only return userA's Stripe app, not userB's
		const searchStripe = await request("/api/applications?search=stripe", {
			jar: userA.jar,
		});
		assert.equal(searchStripe.res.status, 200);
		assert.equal(searchStripe.data.applications.length, 1);
		assert.equal(searchStripe.data.applications[0].user, userA.id);

		// Filter by status + jobType + workMode
		const filtered = await request(
			"/api/applications?status=Applied&jobType=Internship&workMode=Onsite",
			{ jar: userA.jar }
		);
		assert.equal(filtered.res.status, 200);
		assert.equal(filtered.data.applications.length, 1);
		assert.equal(filtered.data.applications[0].companyName, "Figma");

		// Sort by deadline ascending
		const sortedDeadline = await request(
			"/api/applications?sortBy=deadline&sortOrder=asc",
			{ jar: userA.jar }
		);
		assert.equal(sortedDeadline.res.status, 200);
		assert.deepEqual(
			sortedDeadline.data.applications.map((a) => a.companyName),
			["Vercel", "Linear", "Stripe", "Figma"]
		);

		// Pagination (page 1 and page 2, limit 2, sorted by applicationDate desc)
		const page1 = await request(
			"/api/applications?sortBy=applicationDate&sortOrder=desc&page=1&limit=2",
			{ jar: userA.jar }
		);
		assert.equal(page1.res.status, 200);
		assert.deepEqual(
			page1.data.applications.map((a) => a.companyName),
			["Figma", "Vercel"]
		);
		assert.deepEqual(page1.data.pagination, {
			total: 4,
			page: 1,
			limit: 2,
			totalPages: 2,
			hasNextPage: true,
			hasPrevPage: false,
		});

		const page2 = await request(
			"/api/applications?sortBy=applicationDate&sortOrder=desc&page=2&limit=2",
			{ jar: userA.jar }
		);
		assert.equal(page2.res.status, 200);
		assert.deepEqual(
			page2.data.applications.map((a) => a.companyName),
			["Linear", "Stripe"]
		);
		assert.deepEqual(page2.data.pagination, {
			total: 4,
			page: 2,
			limit: 2,
			totalPages: 2,
			hasNextPage: false,
			hasPrevPage: true,
		});

		// Invalid query parameters rejected with 400
		for (const badQuery of [
			"status=Unknown",
			"jobType=Contract",
			"workMode=Anywhere",
			"sortBy=user",
			"sortOrder=random",
			"page=0",
			"limit=100",
		]) {
			const badRes = await request(`/api/applications?${badQuery}`, {
				jar: userA.jar,
			});
			assert.equal(badRes.res.status, 400);
		}
	});
});
