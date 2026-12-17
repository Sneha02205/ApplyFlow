import dotenv from "dotenv";
import createApp from "./app.js";
import connectDB from "./config/db.js";

dotenv.config({ quiet: true });

const REQUIRED_ENV_VARS = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"];

const validateEnv = () => {
	const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]?.trim());
	if (missing.length > 0) {
		throw new Error(
			`Missing required environment variables: ${missing.join(", ")}`
		);
	}
};

const startServer = async () => {
	try {
		validateEnv();
		await connectDB();

		const app = createApp();
		const PORT = process.env.PORT || 5000;

		app.listen(PORT, () => {
			console.log(`Server running on port ${PORT}`);
		});
	} catch (error) {
		console.error("Server startup failed:", error.message);
		process.exit(1);
	}
};

startServer();
