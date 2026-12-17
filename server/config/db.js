import mongoose from "mongoose";

const connectDB = async (uri = process.env.MONGODB_URI) => {
	if (!uri) {
		throw new Error("MONGODB_URI environment variable is not defined");
	}

	const connection = await mongoose.connect(uri);

	if (process.env.NODE_ENV !== "test") {
		console.log(`MongoDB Connected: ${connection.connection.host}`);
	}

	return connection;
};

export default connectDB;
