import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationFormModal } from "../components/applications/ApplicationFormModal";
import { ProtectedRoute } from "../components/routes/RouteGuards";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { ApplicationsPage } from "../pages/ApplicationsPage";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import * as applicationService from "../services/applicationService";
import * as authService from "../services/authService";

vi.mock("../services/authService", () => ({
	getMeRequest: vi.fn(),
	loginRequest: vi.fn(),
	registerRequest: vi.fn(),
	logoutRequest: vi.fn(),
	updateProfileRequest: vi.fn(),
}));

vi.mock("../services/applicationService", () => ({
	getApplicationsRequest: vi.fn(),
	getApplicationByIdRequest: vi.fn(),
	createApplicationRequest: vi.fn(),
	updateApplicationRequest: vi.fn(),
	deleteApplicationRequest: vi.fn(),
}));

const renderWithProviders = (ui, { route = "/" } = {}) =>
	render(
		<MemoryRouter initialEntries={[route]}>
			<ToastProvider>
				<AuthProvider>{ui}</AuthProvider>
			</ToastProvider>
		</MemoryRouter>
	);

const typeValue = (element, value) => {
	fireEvent.change(element, { target: { value } });
};

describe("ApplyFlow Frontend", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("renders LandingPage with hero heading and auth CTAs", async () => {
		authService.getMeRequest.mockRejectedValueOnce(new Error("Unauthenticated"));

		renderWithProviders(<LandingPage />);

		expect(
			await screen.findByText("Your job search deserves better organization.")
		).toBeInTheDocument();
		expect(screen.getAllByRole("link", { name: /get started/i }).length).toBeGreaterThan(0);
		expect(screen.getAllByRole("link", { name: /sign in/i }).length).toBeGreaterThan(0);
	});

	it("redirects unauthenticated user from ProtectedRoute to /login", async () => {
		authService.getMeRequest.mockRejectedValueOnce(new Error("Unauthenticated"));

		renderWithProviders(
			<Routes>
				<Route element={<ProtectedRoute />}>
					<Route path="/dashboard" element={<div>Secret Dashboard</div>} />
				</Route>
				<Route path="/login" element={<LoginPage />} />
			</Routes>,
			{ route: "/dashboard" }
		);

		expect(await screen.findByText("Welcome back")).toBeInTheDocument();
		expect(screen.queryByText("Secret Dashboard")).not.toBeInTheDocument();
	});

	it("validates RegisterPage fields and navigates to dashboard on success", async () => {
		authService.getMeRequest.mockRejectedValueOnce(new Error("Unauthenticated"));
		authService.registerRequest.mockResolvedValueOnce({
			success: true,
			user: { id: "u1", name: "Alex Rivera", email: "alex@example.com" },
		});

		renderWithProviders(
			<Routes>
				<Route path="/register" element={<RegisterPage />} />
				<Route path="/dashboard" element={<div>Dashboard Home</div>} />
			</Routes>,
			{ route: "/register" }
		);

		await screen.findByText("Create your account");

		// Submit empty form -> client validation
		fireEvent.click(screen.getByRole("button", { name: /create account/i }));
		expect(await screen.findByText("Full name is required")).toBeInTheDocument();
		expect(screen.getByText("Email address is required")).toBeInTheDocument();

		// Fill mismatched passwords
		typeValue(screen.getByLabelText(/full name/i), "Alex Rivera");
		typeValue(screen.getByLabelText(/email address/i), "alex@example.com");
		typeValue(screen.getByLabelText(/^password$/i), "Password123");
		typeValue(screen.getByLabelText(/^confirm password$/i), "Different123");
		fireEvent.click(screen.getByRole("button", { name: /create account/i }));
		expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();

		// Fix confirm password & submit
		typeValue(screen.getByLabelText(/^confirm password$/i), "Password123");
		fireEvent.click(screen.getByRole("button", { name: /create account/i }));

		expect(await screen.findByText("Dashboard Home")).toBeInTheDocument();
		expect(authService.registerRequest).toHaveBeenCalledWith({
			name: "Alex Rivera",
			email: "alex@example.com",
			password: "Password123",
		});
	});

	it("shows server error on LoginPage for invalid credentials", async () => {
		authService.getMeRequest.mockRejectedValueOnce(new Error("Unauthenticated"));
		authService.loginRequest.mockRejectedValueOnce({
			response: { data: { message: "Invalid email or password" } },
		});

		renderWithProviders(<LoginPage />);

		await screen.findByText("Welcome back");
		typeValue(screen.getByLabelText(/email address/i), "alex@example.com");
		typeValue(screen.getByLabelText(/^password$/i), "WrongPass1");
		fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

		expect(
			await screen.findByText("Invalid email or password")
		).toBeInTheDocument();
	});

	it("validates ApplicationFormModal and submits valid application", async () => {
		const onSuccess = vi.fn();
		const onClose = vi.fn();

		authService.getMeRequest.mockResolvedValueOnce({
			user: { id: "u1", name: "Alex", email: "alex@example.com" },
		});
		applicationService.createApplicationRequest.mockResolvedValueOnce({
			application: { _id: "a1", companyName: "Stripe", jobTitle: "SWE Intern" },
		});

		renderWithProviders(
			<ApplicationFormModal isOpen onClose={onClose} onSuccess={onSuccess} />
		);

		fireEvent.click(screen.getByRole("button", { name: /add application/i }));
		expect(await screen.findByText("Company name is required")).toBeInTheDocument();
		expect(screen.getByText("Job title is required")).toBeInTheDocument();

		typeValue(screen.getByLabelText(/company name/i), "Stripe");
		typeValue(screen.getByLabelText(/job title/i), "SWE Intern");
		typeValue(screen.getByLabelText(/job posting url/i), "not-a-url");
		fireEvent.click(screen.getByRole("button", { name: /add application/i }));
		expect(
			await screen.findByText(/please enter a valid url/i)
		).toBeInTheDocument();

		typeValue(
			screen.getByLabelText(/job posting url/i),
			"https://stripe.com/jobs/1"
		);
		fireEvent.click(screen.getByRole("button", { name: /add application/i }));

		await waitFor(() => {
			expect(applicationService.createApplicationRequest).toHaveBeenCalledTimes(1);
			expect(onSuccess).toHaveBeenCalledTimes(1);
			expect(onClose).toHaveBeenCalledTimes(1);
		});
	});

	it("renders ApplicationsPage empty state and delete confirmation flow", async () => {
		authService.getMeRequest.mockResolvedValueOnce({
			user: { id: "u1", name: "Alex", email: "alex@example.com" },
		});
		applicationService.getApplicationsRequest.mockResolvedValueOnce({
			applications: [
				{
					_id: "app1",
					companyName: "Vercel",
					jobTitle: "Frontend Intern",
					jobType: "Internship",
					workMode: "Remote",
					location: "Remote",
					applicationDate: "2026-12-10T00:00:00.000Z",
					deadline: "2026-12-25T00:00:00.000Z",
					applicationStatus: "Applied",
				},
			],
			pagination: {
				total: 1,
				page: 1,
				limit: 10,
				totalPages: 1,
				hasNextPage: false,
				hasPrevPage: false,
			},
		});
		applicationService.deleteApplicationRequest.mockResolvedValueOnce({
			success: true,
		});
		applicationService.getApplicationsRequest.mockResolvedValueOnce({
			applications: [],
			pagination: {
				total: 0,
				page: 1,
				limit: 10,
				totalPages: 0,
				hasNextPage: false,
				hasPrevPage: false,
			},
		});

		renderWithProviders(<ApplicationsPage />);

		expect(await screen.findAllByText("Vercel")).not.toHaveLength(0);

		const deleteButtons = screen.getAllByRole("button", {
			name: /delete vercel/i,
		});
		fireEvent.click(deleteButtons[0]);

		expect(
			await screen.findByText(/are you sure you want to delete/i)
		).toBeInTheDocument();

		const dialog = screen.getByRole("dialog");
		fireEvent.click(within(dialog).getByRole("button", { name: /^delete$/i }));

		expect(
			await screen.findByText("Your application list is empty")
		).toBeInTheDocument();
	});
});
