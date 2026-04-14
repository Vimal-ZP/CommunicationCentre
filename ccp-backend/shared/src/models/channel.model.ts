import mongoose, { Document, Schema } from "mongoose";

export interface IChannelConfig extends Document {
  name: string;
  displayName: string;
  isActive: boolean;
  description?: string;
  icon?: string;
  createdAt: Date;
  updatedAt: Date;
}

const channelConfigSchema = new Schema<IChannelConfig>(
  {
    name: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    description: { type: String },
    icon: { type: String },
  },
  { timestamps: true }
);

export const ChannelConfig = mongoose.model<IChannelConfig>("ChannelConfig", channelConfigSchema);
