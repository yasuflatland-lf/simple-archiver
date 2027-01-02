export type Platform = "mac" | "other";

/** Pure: "mac" when the user agent contains "Mac" (case-sensitive), otherwise "other". */
export function detectPlatform(userAgent: string): Platform {
  return userAgent.includes("Mac") ? "mac" : "other";
}

/** Reads `navigator.userAgent`. Returns "other" when `navigator` is undefined. */
export function currentPlatform(): Platform {
  return typeof navigator === "undefined"
    ? "other"
    : detectPlatform(navigator.userAgent);
}
