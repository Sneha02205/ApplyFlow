import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import createApp from "../app.js";
import connectDB from "../config/db.js";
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
		this.rawSetCookies = [];
	}

	updateFromResponse(res) {
		const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
		this.rawSetCookies = setCookies;

		for (const header of setCookies) {
			const [nameValue, ...attrs] = header.split(";").map((part) => part.trim());
			const eqIdx = nameValue.indexOf("=");
			if (eqIdx === -1) continue;

			const name = nameValue.slice(0, eqIdx);
			const value = nameValue.slice(eqIdx + 1);

			const isCleared =
				value === "" ||
				attrs.some((attr) => attr.toLowerCase() === "max-age=0") ||
				attrs.some((attr) =>
					attr.toLowerCase().startsWith("expires=thu, 01 jan 1970")
				);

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

	getSetCookieHeader(cookieName) {
		return this.rawSetCookies.find((h) => h.startsWith(`${cookieName}=`));
	}
}

describe("ApplyFlow Authentication API", () => {
	let server;
	let baseUrl;
	const createdEmails = [];
	const allowedOrigin = process.env.CLIENT_URL.split(",")[0].trim();

	const makeUniqueEmail = (prefix = "user") => {
		const email = `${prefix}.${crypto.randomUUID()}@applyflow.test`;
		createdEmails.push(email.toLowerCase());
		return email;
	};

	const request = async (path, { method = "GET", body, headers = {}, jar } = {}) => {
		const finalHeaders = { ...headers };
		if (jar && jar.toHeader()) {
			finalHeaders.Cookie = jar.toHeader();
		}

		let payload;
		if (body !== undefined) {
			if (typeof body === "string") {
				payload = body;
			} else {
				payload = JSON.stringify(body);
			}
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

	const fetchCsrfToken = async (jar) => {
		const { res, data } = await request("/api/auth/csrf-token", { jar });
		assert.equal(res.status, 200);
		assert.equal(data.success, true);
		assert.ok(data.csrfToken);
		return data.csrfToken;
	};

	before(async () => {
		await connectDB();
		const app = createApp();
		server = http.createServer(app);
		await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
		const address = server.address();
		baseUrl = `http://127.0.0.1:${address.port}`;
	});

	after(async () => {
		if (createdEmails.length > 0) {
			await User.deleteMany({ email: { $in: createdEmails } });
		}
		if (server) {
			await new Promise((resolve) => server.close(resolve));
		}
		await mongoose.connection.close();
	});

	it("preserves health endpoint, sets Helmet security headers, and returns 404 JSON for unknown routes", async () => {
		const health = await request("/api/health");
		assert.equal(health.res.status, 200);
		assert.deepEqual(health.data, {
			success: true,
			message: "ApplyFlow API is running!",
		});
		assert.equal(health.res.headers.get("x-content-type-options"), "nosniff");
		assert.equal(
			health.res.headers.get("cross-origin-resource-policy"),
			"cross-origin"
		);

		const missing = await request("/api/does-not-exist");
		assert.equal(missing.res.status, 404);
		assert.equal(missing.data.success, false);
	});

	it("configures CORS with exact CLIENT_URL and credentials and blocks untrusted origins", async () => {
		const allowed = await request("/api/health", {
			headers: { Origin: allowedOrigin },
		});
		assert.equal(allowed.res.status, 200);
		assert.equal(
			allowed.res.headers.get("access-control-allow-origin"),
			allowedOrigin
		);
		assert.equal(
			allowed.res.headers.get("access-control-allow-credentials"),
			"true"
		);

		const disallowed = await request("/api/health", {
			headers: { Origin: "https://evil-site.example" },
		});
		assert.equal(disallowed.res.status, 403);
		assert.equal(disallowed.data.success, false);
	});

	it("enforces CSRF protection on state-changing auth requests", async () => {
		const jar = new CookieJar();
		const csrfToken = await fetchCsrfToken(jar);
		const csrfCookieHeader = jar.getSetCookieHeader("af_csrf");
		assert.ok(csrfCookieHeader.includes("HttpOnly"));
		assert.ok(csrfCookieHeader.includes("Path=/"));
		assert.ok(csrfCookieHeader.includes("SameSite=Lax"));

		// Missing X-CSRF-Token header
		const missingHeader = await request("/api/auth/register", {
			method: "POST",
			jar,
			body: {
				name: "No CSRF",
				email: makeUniqueEmail("nocsrf"),
				password: "Password1",
			},
		});
		assert.equal(missingHeader.res.status, 403);

		// Mismatched X-CSRF-Token header
		const mismatchedHeader = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": "0".repeat(csrfToken.length) },
			body: {
				name: "Bad CSRF",
				email: makeUniqueEmail("badcsrf"),
				password: "Password1",
			},
		});
		assert.equal(mismatchedHeader.res.status, 403);

		// Disallowed Origin on state-changing request even with CSRF token
		const badOrigin = await request("/api/auth/login", {
			method: "POST",
			jar,
			headers: {
				"X-CSRF-Token": csrfToken,
				Origin: "https://attacker.example",
			},
			body: {
				email: "someone@example.com",
				password: "Password1",
			},
		});
		assert.equal(badOrigin.res.status, 403);
	});

	it("validates registration inputs (missing, whitespace, non-string, invalid email, weak password, bad JSON)", async () => {
		const jar = new CookieJar();
		const csrfToken = await fetchCsrfToken(jar);

		// Missing fields
		const missing = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {},
		});
		assert.equal(missing.res.status, 400);
		assert.equal(missing.data.success, false);

		// Whitespace-only name (previously caused 500)
		const whitespaceName = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {
				name: "    ",
				email: makeUniqueEmail("whitespace"),
				password: "Password1",
			},
		});
		assert.equal(whitespaceName.res.status, 400);

		// Non-string NoSQL-style object payload (previously caused 500 TypeError)
		const nonStringPayload = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {
				name: "Test User",
				email: { $ne: "" },
				password: { $gt: "" },
			},
		});
		assert.equal(nonStringPayload.res.status, 400);

		// Invalid email
		const invalidEmail = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {
				name: "Test User",
				email: "not-an-email",
				password: "Password1",
			},
		});
		assert.equal(invalidEmail.res.status, 400);

		// Weak passwords
		for (const weak of ["123", "onlyletters", "12345678", "        "]) {
			const weakRes = await request("/api/auth/register", {
				method: "POST",
				jar,
				headers: { "X-CSRF-Token": csrfToken },
				body: {
					name: "Test User",
					email: makeUniqueEmail("weak"),
					password: weak,
				},
			});
			assert.equal(weakRes.res.status, 400);
		}

		// Malformed JSON
		const badJson = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: {
				"X-CSRF-Token": csrfToken,
				"Content-Type": "application/json",
			},
			body: "{invalid-json",
		});
		assert.equal(badJson.res.status, 400);
		assert.equal(badJson.data.message, "Invalid JSON payload");
	});

	it("registers a user with HttpOnly JWT cookie, prevents duplicate emails, and protects /me", async () => {
		const jar = new CookieJar();
		let csrfToken = await fetchCsrfToken(jar);
		const rawEmail = makeUniqueEmail("Register");
		const paddedEmail = `  ${rawEmail.toUpperCase()}  `;

		const registerRes = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {
				name: "  Alex Rivera  ",
				email: paddedEmail,
				password: "Password123",
			},
		});

		assert.equal(registerRes.res.status, 201);
		assert.equal(registerRes.data.success, true);
		assert.equal(registerRes.data.user.name, "Alex Rivera");
		assert.equal(registerRes.data.user.email, rawEmail.toLowerCase());
		assert.equal(registerRes.data.token, undefined);
		assert.equal(registerRes.data.user.password, undefined);
		assert.ok(registerRes.data.csrfToken);
		csrfToken = registerRes.data.csrfToken;

		const tokenCookieHeader = jar.getSetCookieHeader("token");
		assert.ok(tokenCookieHeader);
		assert.ok(tokenCookieHeader.includes("HttpOnly"));
		assert.ok(tokenCookieHeader.includes("Path=/"));
		assert.ok(tokenCookieHeader.includes("SameSite=Lax"));

		// Duplicate email (case-insensitive)
		const dupRes = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: {
				name: "Alex Clone",
				email: rawEmail.toUpperCase(),
				password: "Password123",
			},
		});
		assert.equal(dupRes.res.status, 409);
		assert.equal(dupRes.data.success, false);

		// Access /api/auth/me with valid cookie
		const meRes = await request("/api/auth/me", { jar });
		assert.equal(meRes.res.status, 200);
		assert.equal(meRes.data.success, true);
		assert.equal(meRes.data.user.email, rawEmail.toLowerCase());
		assert.equal(meRes.data.user.password, undefined);
	});

	it("rejects unauthenticated, invalid, expired, and orphaned JWT cookies on /api/auth/me", async () => {
		// No cookie
		const noCookie = await request("/api/auth/me");
		assert.equal(noCookie.res.status, 401);

		// Invalid JWT
		const invalidCookie = await request("/api/auth/me", {
			headers: { Cookie: "token=not.a.valid.jwt" },
		});
		assert.equal(invalidCookie.res.status, 401);
		assert.equal(invalidCookie.data.message, "Invalid authentication token");

		// Expired JWT
		const expiredToken = jwt.sign(
			{ id: new mongoose.Types.ObjectId().toString() },
			process.env.JWT_SECRET,
			{ expiresIn: "-1s" }
		);
		const expiredCookie = await request("/api/auth/me", {
			headers: { Cookie: `token=${expiredToken}` },
		});
		assert.equal(expiredCookie.res.status, 401);
		assert.equal(expiredCookie.data.message, "Authentication token has expired");

		// Valid JWT with malformed (non-ObjectId) user id
		const malformedIdToken = jwt.sign(
			{ id: "not-a-valid-objectid" },
			process.env.JWT_SECRET,
			{ expiresIn: "1h" }
		);
		const malformedIdCookie = await request("/api/auth/me", {
			headers: { Cookie: `token=${malformedIdToken}` },
		});
		assert.equal(malformedIdCookie.res.status, 401);
		assert.equal(malformedIdCookie.data.message, "Invalid token payload");

		// Valid JWT for non-existent user
		const orphanToken = jwt.sign(
			{ id: new mongoose.Types.ObjectId().toString() },
			process.env.JWT_SECRET,
			{ expiresIn: "1h" }
		);
		const orphanCookie = await request("/api/auth/me", {
			headers: { Cookie: `token=${orphanToken}` },
		});
		assert.equal(orphanCookie.res.status, 401);
	});

	it("logs in with valid credentials, rejects wrong password, and clears cookies on logout", async () => {
		const jar = new CookieJar();
		let csrfToken = await fetchCsrfToken(jar);
		const email = makeUniqueEmail("login");
		const password = "StrongPass1";

		// Create user
		const reg = await request("/api/auth/register", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: { name: "Jordan Lee", email, password },
		});
		assert.equal(reg.res.status, 201);
		csrfToken = reg.data.csrfToken;

		// Logout first
		const logout1 = await request("/api/auth/logout", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
		});
		assert.equal(logout1.res.status, 200);
		assert.equal(logout1.data.success, true);

		// After logout, /me must fail
		const meAfterLogout = await request("/api/auth/me", { jar });
		assert.equal(meAfterLogout.res.status, 401);

		// Fetch fresh CSRF token for login
		csrfToken = await fetchCsrfToken(jar);

		// Wrong password
		const wrongPass = await request("/api/auth/login", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: { email, password: "WrongPassword1" },
		});
		assert.equal(wrongPass.res.status, 401);
		assert.equal(wrongPass.data.message, "Invalid email or password");

		// Non-existent user
		const wrongEmail = await request("/api/auth/login", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: { email: `missing.${crypto.randomUUID()}@applyflow.test`, password },
		});
		assert.equal(wrongEmail.res.status, 401);
		assert.equal(wrongEmail.data.message, "Invalid email or password");

		// Successful login
		const loginRes = await request("/api/auth/login", {
			method: "POST",
			jar,
			headers: { "X-CSRF-Token": csrfToken },
			body: { email: `  ${email.toUpperCase()}  `, password },
		});
		assert.equal(loginRes.res.status, 200);
		assert.ok(loginRes.res.headers.get("ratelimit-limit"));
		assert.equal(loginRes.data.success, true);
		assert.equal(loginRes.data.user.email, email.toLowerCase());
		assert.equal(loginRes.data.token, undefined);
		assert.equal(loginRes.data.user.password, undefined);

		const meAfterLogin = await request("/api/auth/me", { jar });
		assert.equal(meAfterLogin.res.status, 200);
		assert.equal(meAfterLogin.data.user.email, email.toLowerCase());
	});
});
