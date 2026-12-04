import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DemoHarness } from "@/integrations/demo/DemoHarness";
import "@/themes/harness.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoHarness />
  </StrictMode>,
);
