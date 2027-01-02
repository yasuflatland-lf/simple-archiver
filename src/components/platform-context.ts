import { createContext, useContext } from "react";

import type { Platform } from "@/lib/platform";

export const PlatformContext = createContext<Platform>("other");

export function usePlatform(): Platform {
  return useContext(PlatformContext);
}
