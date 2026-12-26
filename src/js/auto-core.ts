/** Runs `enhanceCore()` on the page. Load it with `<script type="module" src="...">`. */
import { enhanceCore } from "./enhance-core.js";

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => enhanceCore(), { once: true });
} else enhanceCore();
