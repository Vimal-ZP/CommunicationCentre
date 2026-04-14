import mongoose, { Document, Schema, Types } from "mongoose";
import { TemplateStatus } from "../types";

export interface ITemplateVersion extends Document {
  templateId: Types.ObjectId;
  version: number;
  subject?: string;
  body: string;
  variables: string[];
  status: TemplateStatus;
  approvedBy?: string;
  approvedAt?: Date;
  changelog: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const templateVersionSchema = new Schema<ITemplateVersion>(
  {
    templateId: { type: Schema.Types.ObjectId, ref: "Template", required: true, index: true },
    version: { type: Number, required: true },
    subject: { type: String },
    body: { type: String, required: true },
    variables: { type: [String], default: [] },
    status: {
      type: String,
      enum: Object.values(TemplateStatus),
      default: TemplateStatus.DRAFT,
    },
    approvedBy: { type: String },
    approvedAt: { type: Date },
    changelog: { type: String, default: "" },
    createdBy: { type: String, required: true },
  },
  { timestamps: true }
);

templateVersionSchema.index({ templateId: 1, version: -1 });

export const TemplateVersion = mongoose.model<ITemplateVersion>(
  "TemplateVersion",
  templateVersionSchema
);
