import mongoose from "mongoose";
import dns from "dns";

let connectionPromise = null;

const connectWithUri = async (uri) => {
    return mongoose.connect(uri, {
        dbName: "e-commerce",
        serverSelectionTimeoutMS: 8000,
    });
};

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const mongoUri = process.env.MONGODB_URL?.trim();
    if (!mongoUri) {
        throw new Error("MONGODB_URL is not defined in environment variables");
    }

    connectionPromise = (async () => {
        try {
            await connectWithUri(mongoUri);
            console.log("DB Connected:", mongoose.connection.name);
            return mongoose.connection;
        } catch (error) {
            // Fallback for Windows/ISP local DNS resolvers that fail SRV lookups (querySrv ECONNREFUSED/ETIMEOUT)
            const isSrvDnsError =
                mongoUri.startsWith("mongodb+srv://") &&
                /querySrv|ECONNREFUSED|ETIMEOUT|ENOTFOUND/i.test(error?.message || "");

            if (isSrvDnsError) {
                console.warn("Local SRV DNS lookup failed, retrying with public DNS (8.8.8.8, 1.1.1.1)...");
                dns.setServers(["8.8.8.8", "1.1.1.1"]);
                await connectWithUri(mongoUri);
                console.log("DB Connected (via public DNS):", mongoose.connection.name);
                return mongoose.connection;
            }

            throw error;
        } finally {
            connectionPromise = null;
        }
    })();

    return connectionPromise;
};

export default connectDB;
