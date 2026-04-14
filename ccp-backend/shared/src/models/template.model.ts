import mongoose, { Document, Schema, Types } from "mongoose";
import { Channel, TemplateStatus } from "../types";

export interface ITemplate extends Document {
  tenantId: Types.ObjectId;
  name: string;
  description: string;
  channel: Channel;
  category: string;
  status: TemplateStatus;
  activeVersionId?: Types.ObjectId;
  tags: string[];
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const templateSchema = new Schema<ITemplate>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    channel: { type: String, enum: Object.values(Channel), required: true },
    category: { type: String, default: "general" },
    status: {
      type: String,
      enum: Object.values(TemplateStatus),
      default: TemplateStatus.DRAFT,
    },
    activeVersionId: { type: Schema.Types.ObjectId, ref: "TemplateVersion" },
    tags: { type: [String], default: [] },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

templateSchema.index({ tenantId: 1, name: 1, channel: 1 });

export const Template = mongoose.model<ITemplate>("Template", templateSchema);
