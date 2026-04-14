import mongoose, { Document, Schema, Types } from "mongoose";

export interface IRetryQueue extends Document {
  messageId: Types.ObjectId;
  tenantId: Types.ObjectId;
  channel: string;
  retryCount: number;
  maxRetries: number;
  nextRetryAt: Date;
  lastError: string;
  status: "pending" | "retrying" | "exhausted" | "resolved";
  createdAt: Date;
  updatedAt: Date;
}

const retryQueueSchema = new Schema<IRetryQueue>(
  {
    messageId: { type: Schema.Types.ObjectId, ref: "Message", required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    channel: { type: String, required: true },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    nextRetryAt: { type: Date, required: true, index: true },
    lastError: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "retrying", "exhausted", "resolved"],
      default: "pending",
    },
  },
  { timestamps: true }
);

retryQueueSchema.index({ nextRetryAt: 1, status: 1 });

export const RetryQueue = mongoose.model<IRetryQueue>("RetryQueue", retryQueueSchema);
