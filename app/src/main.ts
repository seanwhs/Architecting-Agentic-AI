// AgentLab Console - entry point.
// License: MIT. Part of the "Architecting Agentic AI" reference application.

import "./styles.css";
import { bootConsole } from "./ui/console.js";

const root = document.getElementById("app");
if (!root) {
  throw new Error("AgentLab Console: missing #app mount point");
}
bootConsole(root);

const footer = document.createElement("footer");
footer.className = "app-footer";
footer.textContent =
  "AgentLab Console - deterministic sandbox runtime. MIT licensed. No network calls, no API keys.";
document.getElementById("app")?.appendChild(footer);
