import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";

export function generateApiKey(): string {
  return `ccp_${uuidv4().replace(/-/g, "")}`;
}

export function generateApiSecret(): string {
  return crypto.randomBytes(32).toString("hex");
}
