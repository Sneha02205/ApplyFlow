import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import { clearCsrfToken, setUnauthorizedHandler } from "../services/api";
import {
	getMeRequest,
	loginRequest,
	logoutRequest,
	registerRequest,
	updateProfileRequest,
} from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
	const [user, setUser] = useState(null);
	const [isAuthLoading, setIsAuthLoading] = useState(true);
	const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

	useEffect(() => {
		setUnauthorizedHandler(() => {
			setUser(null);
			clearCsrfToken();
			setSessionExpiredNotice(true);
		});

		return () => setUnauthorizedHandler(null);
	}, []);

	useEffect(() => {
		let isActive = true;

		const verifySession = async () => {
			try {
				const data = await getMeRequest();
				if (isActive) {
					setUser(data.user || null);
				}
			} catch {
				if (isActive) {
					setUser(null);
				}
			} finally {
				if (isActive) {
					setIsAuthLoading(false);
				}
			}
		};

		verifySession();

		return () => {
			isActive = false;
		};
	}, []);

	const login = useCallback(async (credentials) => {
		const data = await loginRequest(credentials);
		setUser(data.user);
		setSessionExpiredNotice(false);
		return data;
	}, []);

	const register = useCallback(async (payload) => {
		const data = await registerRequest(payload);
		setUser(data.user);
		setSessionExpiredNotice(false);
		return data;
	}, []);

	const logout = useCallback(async () => {
		try {
			await logoutRequest();
		} finally {
			setUser(null);
			setSessionExpiredNotice(false);
		}
	}, []);

	const updateProfile = useCallback(async (payload) => {
		const data = await updateProfileRequest(payload);
		setUser(data.user);
		return data;
	}, []);

	const clearSessionNotice = useCallback(() => {
		setSessionExpiredNotice(false);
	}, []);

	return (
		<AuthContext.Provider
			value={{
				user,
				isAuthenticated: Boolean(user),
				isAuthLoading,
				sessionExpiredNotice,
				clearSessionNotice,
				login,
				register,
				logout,
				updateProfile,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
};

export const useAuth = () => {
	const ctx = useContext(AuthContext);
	if (!ctx) {
		throw new Error("useAuth must be used within an AuthProvider");
	}
	return ctx;
};
