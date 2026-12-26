/** Shared DOM and event helpers for internal modules. Not part of the API. */

/** Creates an element, assigns attributes/properties, and appends children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Record<string, unknown>,
  ...children: (Node | string | false | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === false) continue;
    if (key === "class") node.className = String(value);
    else if (key === "text") node.textContent = String(value);
    else if (key !== "role" && !key.includes("-") && key in node) {
      (node as unknown as Record<string, unknown>)[key] = value;
    } else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children) if (child !== false && child != null) node.append(child);
  return node;
}

let ids = 0;
/** The id of an element, which gets one if it has none. */
export const idOf = (node: Element) => {
  node.id ||= `win2k-${++ids}`;
  return node.id;
};

/** Dispatches a bubbling `win2k:*` CustomEvent. */
export const emit = (target: EventTarget, name: string, detail?: unknown, cancelable: boolean = false) =>
  target.dispatchEvent(new CustomEvent(`win2k:${name}`, { bubbles: true, cancelable, detail }));

/** Finds the closest ancestor matching `selector` from an event's target. */
export const closest = (event: Event, selector: string) =>
  event.target instanceof Element ? event.target.closest(selector) : null;
