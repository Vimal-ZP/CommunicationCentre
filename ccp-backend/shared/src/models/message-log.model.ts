import mongoose, { Document, Schema, Types } from "mongoose";

export interface IMessageLog extends Document {
  messageId: Types.ObjectId;
  providerId?: Types.ObjectId;
  channel: string;
  status: string;
  providerResponse?: Record<string, unknown>;
  errorMessage?: string;
  latencyMs?: number;
  createdAt: Date;
}

const messageLogSchema = new Schema<IMessageLog>(
  {
    messageId: { type: Schema.Types.ObjectId, ref: "Message", required: true, index: true },
    providerId: { type: Schema.Types.ObjectId, ref: "Provider" },
    channel: { type: String, required: true },
    status: { type: String, required: true },
    providerResponse: { type: Schema.Types.Mixed },
    errorMessage: { type: String },
    latencyMs: { type: Number },
  },
  { timestamps: true }
);

messageLogSchema.index({ createdAt: -1 });

export const MessageLog = mongoose.model<IMessageLog>("MessageLog", messageLogSchema);
