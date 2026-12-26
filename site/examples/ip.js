import { shortcutKey, shortcutOf } from "win2kcss";

const field = document.querySelector("#ex-shortcut");
shortcutKey(field);

addEventListener("keydown", (event) => {
  if (event.target !== field && shortcutOf(event) === field.value) field.focus();
});
