import { balloon } from "win2kcss";

const button = document.querySelector("#ex-notify");
button.addEventListener("click", () => {
  balloon(button, { title: "Local Area Connection", text: "Speed: 100.0 Mbps", timeout: 8000 });
});
