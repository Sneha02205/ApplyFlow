import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import {
	ProtectedRoute,
	PublicOnlyRoute,
} from "./components/routes/RouteGuards";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ApplicationDetailsPage } from "./pages/ApplicationDetailsPage";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { CalendarPage } from "./pages/CalendarPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";

function App() {
	return (
		<BrowserRouter>
			<ToastProvider>
				<AuthProvider>
					<Routes>
						<Route path="/" element={<LandingPage />} />

						<Route element={<PublicOnlyRoute />}>
							<Route path="/login" element={<LoginPage />} />
							<Route path="/register" element={<RegisterPage />} />
						</Route>

						<Route element={<ProtectedRoute />}>
							<Route element={<AppLayout />}>
								<Route path="/dashboard" element={<DashboardPage />} />
								<Route path="/applications" element={<ApplicationsPage />} />
								<Route
									path="/applications/:id"
									element={<ApplicationDetailsPage />}
								/>
								<Route path="/calendar" element={<CalendarPage />} />
								<Route path="/profile" element={<ProfilePage />} />
							</Route>
						</Route>

						<Route path="*" element={<NotFoundPage />} />
					</Routes>
				</AuthProvider>
			</ToastProvider>
		</BrowserRouter>
	);
}

export default App;
