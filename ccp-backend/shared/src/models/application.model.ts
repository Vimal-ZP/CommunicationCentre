import mongoose, { Document, Schema, Types } from "mongoose";

export interface IApplication extends Document {
  tenantId: Types.ObjectId;
  name: string;
  description: string;
  apiKey: string;
  apiSecret: string;
  isActive: boolean;
  rateLimitPerMinute: number;
  allowedChannels: string[];
  webhookUrl?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    apiKey: { type: String, required: true, unique: true, index: true },
    apiSecret: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    rateLimitPerMinute: { type: Number, default: 100 },
    allowedChannels: { type: [String], default: ["email"] },
    webhookUrl: { type: String },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

applicationSchema.index({ tenantId: 1, name: 1 }, { unique: true });

export const Application = mongoose.model<IApplication>("Application", applicationSchema);
