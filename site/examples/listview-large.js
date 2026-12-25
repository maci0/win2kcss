import { listview } from "../js/listview.js";

const parts = ["Create", "Get", "Set", "Delete"].flatMap((verb) =>
  ["Window", "Menu", "File", "Font", "Region"].map((noun) => verb + noun),
);
const items = Array.from({ length: 2000 }, (_, i) => ({
  name: `${parts[i % parts.length]}${Math.floor(i / parts.length)}`,
  size: ((i * 7919) % 900) + 1,
}));

const box = document.querySelector("#ex-functions");
if (box instanceof HTMLElement) {
  const list = listview(box, {
    columns: [
      {
        id: "name",
        label: "Name",
        width: 200,
        cell: (item) => item.name,
        compare: (a, b) => a.name.localeCompare(b.name),
      },
      {
        id: "size",
        label: "Size",
        width: 90,
        numeric: true,
        cell: (item) => `${item.size} KB`,
        compare: (a, b) => a.size - b.size,
      },
    ],
    sort: { id: "name" },
    compact: (item) => ({ text: "Function", side: `${item.size} KB` }),
    empty: "There are no functions to show.",
  });
  list.setItems(items);
}
