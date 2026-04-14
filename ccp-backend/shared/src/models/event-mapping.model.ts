import mongoose, { Document, Schema, Types } from "mongoose";
import { Channel } from "../types";

export interface IEventMapping extends Document {
  tenantId: Types.ObjectId;
  eventName: string;
  description: string;
  isActive: boolean;
  mappings: Array<{
    channel: Channel;
    templateId: Types.ObjectId;
    priority: string;
    conditions?: Record<string, unknown>;
  }>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventMappingSchema = new Schema<IEventMapping>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    eventName: { type: String, required: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    mappings: [
      {
        channel: { type: String, enum: Object.values(Channel), required: true },
        templateId: { type: Schema.Types.ObjectId, ref: "Template", required: true },
        priority: { type: String, default: "medium" },
        conditions: { type: Schema.Types.Mixed },
      },
    ],
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

eventMappingSchema.index({ tenantId: 1, eventName: 1 });

export const EventMapping = mongoose.model<IEventMapping>("EventMapping", eventMappingSchema);
