import { openDialog } from "win2kcss";

const dialog = document.querySelector("#ex-run");
document.querySelector("#ex-open").addEventListener("click", async () => {
  const answer = await openDialog(dialog); // "ok", or "" when cancelled
  if (answer) console.log("Run", dialog.querySelector("input").value);
});
