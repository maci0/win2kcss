import { renamable } from "win2kcss";

const folders = document.querySelector("#ex-rename");
renamable(folders);
folders.addEventListener("win2k:rename", (event) => {
  if (event.detail.name.includes("/")) event.preventDefault();
});
