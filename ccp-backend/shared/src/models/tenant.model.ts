import mongoose, { Document, Schema } from "mongoose";
import { TenantStatus } from "../types";

export interface ITenant extends Document {
  name: string;
  slug: string;
  status: TenantStatus;
  settings: {
    maxApplications: number;
    maxMessagesPerDay: number;
    retryPolicy: {
      maxRetries: number;
      intervals: number[];
    };
  };
  contactEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

const tenantSchema = new Schema<ITenant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    status: {
      type: String,
      enum: Object.values(TenantStatus),
      default: TenantStatus.ACTIVE,
    },
    settings: {
      maxApplications: { type: Number, default: 10 },
      maxMessagesPerDay: { type: Number, default: 100000 },
      retryPolicy: {
        maxRetries: { type: Number, default: 3 },
        intervals: { type: [Number], default: [60, 300, 1800] },
      },
    },
    contactEmail: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Tenant = mongoose.model<ITenant>("Tenant", tenantSchema);
