import mongoose, { Document, Schema, Types } from "mongoose";
import { Channel, MessageCategory, MessagePriority, MessageStatus } from "../types";

export interface IMessage extends Document {
  tenantId: Types.ObjectId;
  applicationId: Types.ObjectId;
  channel: Channel;
  priority: MessagePriority;
  category: MessageCategory;
  status: MessageStatus;
  templateId?: Types.ObjectId;
  templateVersionId?: Types.ObjectId;
  recipient: {
    to: string;
    name?: string;
    cc?: string[];
    bcc?: string[];
  };
  content: {
    subject?: string;
    body: string;
    metadata?: Record<string, unknown>;
  };
  providerId?: Types.ObjectId;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
  retryCount: number;
  maxRetries: number;
  errorMessage?: string;
  externalId?: string;
  eventName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    channel: { type: String, enum: Object.values(Channel), required: true },
    priority: {
      type: String,
      enum: Object.values(MessagePriority),
      default: MessagePriority.MEDIUM,
    },
    category: {
      type: String,
      enum: Object.values(MessageCategory),
      default: MessageCategory.TRANSACTIONAL,
    },
    status: {
      type: String,
      enum: Object.values(MessageStatus),
      default: MessageStatus.PENDING,
      index: true,
    },
    templateId: { type: Schema.Types.ObjectId, ref: "Template" },
    templateVersionId: { type: Schema.Types.ObjectId, ref: "TemplateVersion" },
    recipient: {
      to: { type: String, required: true },
      name: { type: String },
      cc: { type: [String] },
      bcc: { type: [String] },
    },
    content: {
      subject: { type: String },
      body: { type: String, required: true },
      metadata: { type: Schema.Types.Mixed },
    },
    providerId: { type: Schema.Types.ObjectId, ref: "Provider" },
    scheduledAt: { type: Date },
    sentAt: { type: Date },
    deliveredAt: { type: Date },
    failedAt: { type: Date },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    errorMessage: { type: String },
    externalId: { type: String },
    eventName: { type: String },
  },
  { timestamps: true }
);

messageSchema.index({ tenantId: 1, createdAt: -1 });
messageSchema.index({ status: 1, priority: 1 });
messageSchema.index({ applicationId: 1, createdAt: -1 });

export const Message = mongoose.model<IMessage>("Message", messageSchema);
