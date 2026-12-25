import { messageBox } from "win2kcss";

document.querySelector("#ex-delete").addEventListener("click", async () => {
  const answer = await messageBox({
    title: "Confirm File Delete",
    text: "Are you sure you want to send 'readme.txt' to the trash?",
    icon: "question",
    buttons: ["Yes", "No"],
  });
  document.querySelector("#ex-answer").textContent = answer && `You pressed ${answer}.`;
});
