import type { StatusTone } from "@/lib/status";

export const TONE_TEXT_CLASS: Record<StatusTone, string> = {
  success: "text-status-success-foreground",
  warning: "text-status-warning-foreground",
  danger: "text-status-danger-foreground",
};

export const TONE_BADGE_CLASS: Record<StatusTone, string> = {
  success: "bg-status-success-subtle text-status-success-foreground",
  warning: "bg-status-warning-subtle text-status-warning-foreground",
  danger: "bg-status-danger-subtle text-status-danger-foreground",
};

export const TONE_FILL_CLASS: Record<StatusTone, string> = {
  success: "bg-status-success-foreground",
  warning: "bg-status-warning-foreground",
  danger: "bg-status-danger-foreground",
};
