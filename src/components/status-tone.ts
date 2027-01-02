import type { StatusTone } from "@/lib/status";

export const TONE_TEXT_CLASS: Record<StatusTone, string> = {
  success: "text-status-success-foreground",
  warning: "text-status-warning-foreground",
  danger: "text-status-danger-foreground",
};
