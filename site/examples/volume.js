import { volume } from "../js/volume.js";

const button = document.querySelector("#ex-volume-button");
const flyout = document.querySelector("#ex-volume");
if (button instanceof HTMLElement && flyout instanceof HTMLElement) volume(button, flyout);
