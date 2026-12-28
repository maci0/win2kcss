/** Task Manager Performance tab measuring this page. */
import { graph } from "win2kcss";

/** Milliseconds between two values. */
const EVERY = 500;

export function fill(list: HTMLElement, rows: [string, number | string][]) {
  list.replaceChildren(
    ...rows.flatMap(([name, value]) => {
      const [term, detail] = [document.createElement("dt"), document.createElement("dd")];
      term.textContent = name;
      detail.textContent = String(typeof value === "number" ? Math.round(value) : value);
      return [term, detail];
    }),
  );
}

/** Unpacked KiB of resources matching `ending`. */
const loaded = (ending: RegExp) =>
  performance
    .getEntriesByType("resource")
    .filter((entry) => ending.test(new URL(entry.name).pathname))
    .reduce((sum, entry) => sum + (entry as PerformanceResourceTiming).decodedBodySize / 1024, 0);

/** Measures only while `page` can be seen. */
export function performancePage(
  page: HTMLElement,
  { totals, loaded: files, windows }: { totals: HTMLElement; loaded: HTMLElement; windows: () => number },
) {
  /** Within `jitter` of the highest value counts as full. */
  const display = (id: string, unit: string, jitter = 0) => {
    const meter = page.querySelector(`#${id}`) as HTMLMeterElement;
    const text = page.querySelector(`#${id}-text`) as HTMLElement;
    const history = graph(page.querySelector(`#${id}-history`) as HTMLElement);
    return (value: number) => {
      const whole = Math.round(value);
      meter.max = Math.max(meter.max, whole);
      meter.value = whole < meter.max * (1 - jitter) ? whole : meter.max;
      text.textContent = `${whole}${unit}`;
      history.push(Math.round((meter.value / meter.max) * 100));
    };
  };
  const cpu = display("cpu", "%");
  const fps = display("fps", " fps", 0.05);

  const updateStats = () => {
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
  };

  let [frame, since, began, busy, frames] = [0, 0, 0, 0, 0];
  // Posted during rAF; delivered right after layout and paint complete.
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
      updateStats();
      [since, busy, frames] = [began, 0, 0];
    }
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    if (!entries.at(-1)?.isIntersecting) return;
    updateStats();
    [since, busy, frames] = [performance.now(), 0, 0];
    frame = requestAnimationFrame(tick);
  }).observe(page);
}
