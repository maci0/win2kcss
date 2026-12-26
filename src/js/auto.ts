/** Runs `enhance()` on the page. Load it with `<script type="module" src="...">`. */
import { enhance } from "./enhance.js";

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => enhance(), { once: true });
} else enhance();
