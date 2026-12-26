import { screenSaver } from "win2kcss";

const canvas = document.querySelector("#ex-saver");
const pick = document.querySelector("#ex-saver-kind");
const saver = screenSaver(canvas, { kind: "starfield" });
pick.addEventListener("change", () => saver.setKind(pick.value));
document.querySelector("#ex-saver-preview").addEventListener("click", () => saver.preview());
