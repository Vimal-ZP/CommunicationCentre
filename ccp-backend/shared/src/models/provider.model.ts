import mongoose, { Document, Schema, Types } from "mongoose";
import { Channel, ProviderStatus } from "../types";

export interface IProvider extends Document {
  tenantId: Types.ObjectId;
  name: string;
  channel: Channel;
  type: string;
  status: ProviderStatus;
  isPrimary: boolean;
  config: Record<string, unknown>;
  rateLimitPerMinute: number;
  priority: number;
  successRate?: number;
  avgLatencyMs?: number;
  createdAt: Date;
  updatedAt: Date;
}

const providerSchema = new Schema<IProvider>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    name: { type: String, required: true, trim: true },
    channel: { type: String, enum: Object.values(Channel), required: true },
    type: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(ProviderStatus),
      default: ProviderStatus.ACTIVE,
    },
    isPrimary: { type: Boolean, default: false },
    config: { type: Schema.Types.Mixed, required: true },
    rateLimitPerMinute: { type: Number, default: 1000 },
    priority: { type: Number, default: 0 },
    successRate: { type: Number },
    avgLatencyMs: { type: Number },
  },
  { timestamps: true }
);

providerSchema.index({ tenantId: 1, channel: 1 });

export const Provider = mongoose.model<IProvider>("Provider", providerSchema);
