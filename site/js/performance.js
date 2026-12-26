/** The Performance page of Task Manager, with measurements of this page. */
import { graph } from "win2kcss";

/** Milliseconds between two values. */
const EVERY = 500;

/** @param {HTMLElement} list A `<dl>`. @param {[string, number | string][]} rows */
export function fill(list, rows) {
  list.replaceChildren(
    ...rows.flatMap(([name, value]) => {
      const [term, detail] = [document.createElement("dt"), document.createElement("dd")];
      term.textContent = name;
      detail.textContent = String(typeof value === "number" ? Math.round(value) : value);
      return [term, detail];
    }),
  );
}

/** KiB of the files with one of these endings, unpacked. @param {RegExp} ending */
const loaded = (ending) =>
  performance
    .getEntriesByType("resource")
    .filter((entry) => ending.test(new URL(entry.name).pathname))
    .reduce((sum, entry) => sum + /** @type {PerformanceResourceTiming} */ (entry).decodedBodySize / 1024, 0);

/**
 * Measures only while `page` can be seen.
 * @param {HTMLElement} page
 * @param {{ totals: HTMLElement, loaded: HTMLElement, windows: () => number }} parts
 */
export function performancePage(page, { totals, loaded: files, windows }) {
  /** @param {string} id @param {string} unit */
  const display = (id, unit) => {
    const meter = /** @type {HTMLMeterElement} */ (page.querySelector(`#${id}`));
    const text = /** @type {HTMLElement} */ (page.querySelector(`#${id}-text`));
    const history = graph(/** @type {HTMLElement} */ (page.querySelector(`#${id}-history`)));
    return (/** @type {number} */ value) => {
      const whole = Math.round(value);
      meter.max = Math.max(meter.max, whole);
      meter.value = whole;
      text.textContent = `${whole}${unit}`;
      history.push(Math.round((whole / meter.max) * 100));
    };
  };
  const cpu = display("cpu", "%");
  const fps = display("fps", " fps");

  let [frame, since, began, busy, frames] = [0, 0, 0, 0, 0];
  // A message sent during a frame arrives when its layout and painting are done.
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    busy += performance.now() - began;
  };
  const tick = () => {
    began = performance.now();
    port2.postMessage(0);
    frames++;
    const time = began - since;
    if (time >= EVERY) {
      cpu(Math.min(100, (busy / time) * 100));
      fps((frames / time) * 1000);
      fill(totals, [
        ["Elements", document.getElementsByTagName("*").length],
        ["Windows", windows()],
        ["Files", performance.getEntriesByType("resource").length],
      ]);
      fill(files, [
        ["Styles", loaded(/\.css$/)],
        ["Scripts", loaded(/\.js$/)],
        ["Pictures", loaded(/\.(svg|png)$/)],
      ]);
      [since, busy, frames] = [began, 0, 0];
    }
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    if (!entries.at(-1)?.isIntersecting) return;
    [since, busy, frames] = [performance.now(), 0, 0];
    frame = requestAnimationFrame(tick);
  }).observe(page);
}
