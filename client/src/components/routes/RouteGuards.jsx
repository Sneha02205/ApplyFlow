import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LoadingSpinner } from "../common/LoadingSpinner";

export const ProtectedRoute = () => {
	const { isAuthenticated, isAuthLoading } = useAuth();
	const location = useLocation();

	if (isAuthLoading) {
		return <LoadingSpinner fullScreen label="Checking your session..." />;
	}

	if (!isAuthenticated) {
		return <Navigate to="/login" replace state={{ from: location }} />;
	}

	return <Outlet />;
};

export const PublicOnlyRoute = () => {
	const { isAuthenticated, isAuthLoading } = useAuth();

	if (isAuthLoading) {
		return <LoadingSpinner fullScreen label="Loading ApplyFlow..." />;
	}

	if (isAuthenticated) {
		return <Navigate to="/dashboard" replace />;
	}

	return <Outlet />;
};
