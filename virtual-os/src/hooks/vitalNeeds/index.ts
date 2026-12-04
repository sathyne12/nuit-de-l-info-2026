import { useKernel } from "@/sdk/context";
import { useVitalNeedsRuntime } from "./store";
export * from "./types";
export * from "./config";
export { statusOf } from "./engine";
export function useVitalNeeds() { return useVitalNeedsRuntime(useKernel()); }
