import mongoose from "mongoose";
import { config } from "../config";
import { logger } from "./logger";

mongoose.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform(_doc: unknown, ret: Record<string, unknown>) {
    ret.id = ret._id;
    delete ret._id;
  },
});

export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(config.mongodb.uri);
    logger.info("Connected to MongoDB");

    mongoose.connection.on("error", (err) => {
      logger.error("MongoDB connection error:", { error: err.message });
    });

    mongoose.connection.on("disconnected", () => {
      logger.warn("MongoDB disconnected");
    });
  } catch (error) {
    logger.error("Failed to connect to MongoDB:", { error });
    process.exit(1);
  }
}
