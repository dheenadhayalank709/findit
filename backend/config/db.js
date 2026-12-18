import mongoose from "mongoose";

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from environment variables.");
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log("MongoDB Connected Successfully");

  } catch (error) {
    console.error("\nMONGODB CONNECTION ERROR");
    console.error("Name:", error.name);
    console.error("Message:", error.message);

    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.error("\nServer:", address);
        console.error("Server type:", server.type);
        console.error("Network error:", server.error?.message);
        console.error("Underlying cause:", server.error?.cause?.message);
      }
    }

    throw error;
  }
};

export default connectDB;