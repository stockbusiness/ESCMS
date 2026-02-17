import { createContext, useContext } from "react";

export type BrandMode = "escms" | "os" | "both";

export interface BrandConfig {
  mode: BrandMode;
  isOsPage: (path: string) => boolean;
}

const OS_PATHS = new Set([
  "/decision-os",
  "/ai-analysis",
  "/inventory-optimization",
  "/engine-config",
  "/reports",
  "/os-manual",
]);

const OS_PATH_PREFIXES = ["/decision-os/", "/engine-config/"];

function isOsPage(path: string): boolean {
  if (OS_PATHS.has(path)) return true;
  return OS_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

function detectBrandMode(): BrandMode {
  const hostname = window.location.hostname;

  const escmsDomain = import.meta.env.VITE_ESCMS_DOMAIN || "";
  const osDomain = import.meta.env.VITE_OS_DOMAIN || "";

  if (escmsDomain && osDomain) {
    if (hostname === osDomain || hostname.endsWith(`.${osDomain}`)) {
      return "os";
    }
    if (hostname === escmsDomain || hostname.endsWith(`.${escmsDomain}`)) {
      return "escms";
    }
  }

  return "both";
}

export const BrandContext = createContext<BrandConfig>({
  mode: "both",
  isOsPage,
});

export function useBrand(): BrandConfig {
  return useContext(BrandContext);
}

export function createBrandConfig(): BrandConfig {
  return {
    mode: detectBrandMode(),
    isOsPage,
  };
}
