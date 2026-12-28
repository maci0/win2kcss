/** Calendar, date field, combo box, IP address, shortcut key and file fields. */
import { expect, type Page, test } from "@playwright/test";
import { colors, example, show, strict } from "./page.ts";

const plain = (html: string) => html.replace(/ style="[^"]*"/g, "").replaceAll('"icons/', '"/icons/');
/** The events so far, as "type value". */
const log = (page: Page) => page.evaluate(() => (window as unknown as { log: string[] }).log);
const listen = (page: Page, ...names: string[]) =>
  page.evaluate((types) => {
    const log: string[] = [];
    for (const type of types) {
      document.addEventListener(type, (event) => {
        const { target, detail } = event as CustomEvent;
        log.push(`${type.replace("win2k:", "")} ${detail?.value ?? (target as HTMLInputElement).value}`);
      });
    }
    Object.assign(window, { log });
  }, names);

test.describe("calendar", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });
  const start = async (page: Page, options: Record<string, string> = {}) => {
    await page.clock.setFixedTime(new Date("2026-12-26T23:30:00-05:00")); // already the 27th in UTC
    await show(page, '<div class="win2k-calendar"></div>', { csp: strict });
    await page.evaluate(async (given) => {
      const { calendar } = await import(`${location.origin}/js/calendar.js`);
      Object.assign(window, { days: calendar(document.querySelector(".win2k-calendar"), given) });
    }, options);
    await listen(page, "win2k:change", "win2k:activate");
  };
  const title = (page: Page) => page.locator(".win2k-calendar-title span");

  test("shows today's month, with days around it", async ({ page }) => {
    await start(page);
    await expect(title(page)).toHaveText("December 2026");
    await expect(page.locator("th")).toHaveText(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
    const days = await page.locator("td").allTextContents();
    expect(days.slice(0, 3)).toEqual(["29", "30", "1"]);
    expect(days).toHaveLength(42);
    await expect(page.locator('[aria-current="date"]')).toHaveText("26");
    await expect(page.locator('[aria-current="date"]')).toHaveAttribute("aria-label", "Saturday, December 26, 2026");
    await expect(page.locator(".win2k-calendar-today")).toHaveText("Today: 12/26/2026");
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
  });

  test("has the size of Windows 2000", async ({ page }) => {
    await start(page, { value: "2026-12-14" });
    const box = await page.locator(".win2k-calendar").boundingBox();
    expect([box?.width, box?.height]).toEqual([190, 153]);
    const rows = await page.locator("tr").evaluateAll((all) => all.map((row) => row.getBoundingClientRect().height));
    expect(rows).toEqual([15, 15, 15, 15, 15, 15, 15]);
    const day = await page.locator('[aria-selected="true"]').boundingBox();
    if (!day) throw new Error("no day");
    const middle = (await colors(page, day))[2] ?? [];
    expect(middle.slice(12, 14)).toEqual(["10,36,106", "10,36,106"]);
    expect(middle[0]).toBe("255,255,255");
  });

  test("keys move the selection and Enter chooses", async ({ page }) => {
    await start(page, { value: "2000-02-28" });
    await page.locator('[aria-selected="true"]').focus();
    for (const [key, day] of [
      ["ArrowRight", "2000-02-29"],
      ["ArrowRight", "2000-03-01"],
      ["ArrowUp", "2000-02-23"],
      ["End", "2000-02-29"],
      ["Control+PageDown", "2001-02-28"],
      ["Home", "2001-02-01"],
      ["ArrowLeft", "2001-01-31"],
      ["PageDown", "2001-02-28"],
    ] as const) {
      await page.keyboard.press(key);
      await expect(page.locator(":focus")).toHaveAttribute("data-date", day);
      await expect(page.locator(":focus")).toHaveAttribute("aria-selected", "true");
    }
    await page.keyboard.press("Enter");
    expect((await log(page)).slice(-2)).toEqual(["change 2001-02-28", "activate 2001-02-28"]);
  });

  test("the arrows turn the page without selecting, a click selects", async ({ page }) => {
    await start(page, { value: "2026-12-31" });
    await page.getByLabel("Next month").click();
    await page.getByLabel("Next month").click();
    await expect(title(page)).toHaveText("February 2027");
    expect(await log(page)).toEqual([]);
    await page.locator('[data-date="2027-02-09"]').click();
    expect(await log(page)).toEqual(["change 2027-02-09", "activate 2027-02-09"]);
    await page.locator(".win2k-calendar-today").click();
    await expect(title(page)).toHaveText("December 2026");
    expect(await page.evaluate(() => (window as unknown as { days: { value: string } }).days.value)).toBe("2026-12-26");
  });

  test("keeps between min and max", async ({ page }) => {
    await start(page, { value: "2026-12-10", min: "2026-12-05", max: "2026-12-20" });
    await page.locator('[data-date="2026-12-04"]').click({ force: true });
    expect(await log(page)).toEqual([]);
    await expect(page.locator(".win2k-calendar-today")).toBeDisabled();
    await page.locator('[data-date="2026-12-10"]').focus();
    await page.keyboard.press("PageDown");
    await page.keyboard.press("ArrowDown");
    expect(await log(page)).toEqual(["change 2026-12-20"]);
    await page.keyboard.press("PageUp");
    expect((await log(page)).at(-1)).toBe("change 2026-12-05");
  });
});

test.describe("weeks", () => {
  test.use({ locale: "de-DE" });
  test("start on the reader's first day", async ({ page }) => {
    await show(page, '<div class="win2k-calendar"></div>', { auto: true });
    await expect(page.locator("th").first()).toHaveAttribute("abbr", "Montag");
  });
});

test.describe("date field", () => {
  test.beforeEach(async ({ page }) => {
    await show(page, plain(example("datefield")), { auto: true, csp: strict });
    await expect(page.locator(".win2k-popup")).toHaveCount(1);
    await listen(page, "input", "change", "win2k:change");
  });
  const popup = (page: Page) => page.locator(".win2k-popup:popover-open");
  const button = (page: Page) => page.locator(".win2k-datefield > button");

  test("drops a calendar and takes the day", async ({ page }) => {
    await button(page).click();
    const [field, box] = [await page.locator(".win2k-datefield").boundingBox(), await popup(page).boundingBox()];
    expect(box?.y).toBe((field?.y ?? 0) + (field?.height ?? 0));
    expect(box?.x).toBe((field?.x ?? 0) + 4);
    expect([Math.round(box?.width ?? 0), Math.round(box?.height ?? 0)]).toEqual([192, 155]);
    await expect(page.locator(":focus")).toHaveAttribute("data-date", "2000-02-17");
    await page.locator('[data-date="2000-02-29"]').click();
    await expect(popup(page)).toHaveCount(0);
    await expect(page.locator("#ex-date")).toBeFocused();
    await expect(page.locator("#ex-date")).toHaveValue("2000-02-29");
    expect(await log(page)).toEqual(["input 2000-02-29", "change 2000-02-29"]);
  });

  test("opens and closes with the keyboard", async ({ page }) => {
    await page.locator("#ex-date").focus();
    await page.keyboard.press("Alt+ArrowDown");
    await expect(popup(page)).toHaveCount(1);
    await expect(page.locator(":focus")).toHaveAttribute("data-date", "2000-02-17");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(popup(page)).toHaveCount(0);
    await expect(page.locator("#ex-date")).toHaveValue("2000-02-17");
    expect(await log(page)).toEqual([]);
    await page.locator("#ex-date").focus();
    await page.keyboard.press("F4");
    await expect(popup(page)).toHaveCount(1);
  });

  test("a second click on the button closes, and a disabled field stays shut", async ({ page }) => {
    await button(page).click();
    await expect(popup(page)).toHaveCount(1);
    await button(page).click();
    await expect(popup(page)).toHaveCount(0);
    await page.locator("#ex-date").evaluate((input: HTMLInputElement) => {
      input.disabled = true;
    });
    await button(page).click();
    await expect(popup(page)).toHaveCount(0);
  });
});

test.describe("combo box", () => {
  const input = (page: Page) => page.locator("#ex-combo-open");
  const list = (page: Page) => page.locator(".win2k-popup:popover-open");
  const marked = (page: Page) => list(page).locator('[aria-selected="true"]');
  test.beforeEach(async ({ page }) => {
    await show(page, `<form>${plain(example("combo-list"))}</form>`, { auto: true, csp: strict });
    await expect(input(page)).toHaveRole("combobox");
    await listen(page, "input", "change", "submit");
  });

  test("the arrow drops all options, as wide as the field", async ({ page }) => {
    const field = await input(page).boundingBox();
    if (!field) throw new Error("no field");
    await page.mouse.click(field.x + field.width - 8, field.y + 10);
    await expect(input(page)).toHaveAttribute("aria-expanded", "true");
    const box = await list(page).boundingBox();
    expect([box?.x, box?.y, box?.width]).toEqual([field.x, field.y + field.height, field.width]);
    await expect(marked(page)).toHaveText("regedit");
    // Under the text of the field: a 2px edge and 3px of padding.
    const text = await marked(page).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().left;
    });
    expect(text).toBeCloseTo(field.x + 5, 1);
    await list(page).getByText("mspaint").click();
    await expect(list(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveValue("mspaint");
    expect(await log(page)).toEqual(["input mspaint", "change mspaint"]);
  });

  test("typing keeps what starts with the text", async ({ page }) => {
    await input(page).fill("");
    await input(page).pressSequentially("C");
    await expect(list(page).locator("li")).toHaveText(["cmd", "control"]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(marked(page)).toHaveText("control");
    await expect(input(page)).toHaveAttribute("aria-activedescendant", (await marked(page).getAttribute("id")) ?? "");
    await page.keyboard.press("Enter");
    await expect(input(page)).toHaveValue("control");
    await expect(list(page)).toHaveCount(0);
    expect((await log(page)).filter((line) => line.startsWith("submit"))).toEqual([]);
    await input(page).fill("xyz");
    await expect(list(page)).toHaveCount(0);
  });

  test("Escape closes the list and nothing around it", async ({ page }) => {
    await page.evaluate(() => {
      document.addEventListener("keydown", (event) => event.key === "Escape" && document.body.append("escaped"));
    });
    await input(page).focus();
    await page.keyboard.press("F4");
    await expect(list(page)).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(list(page)).toHaveCount(0);
    await expect(page.getByText("escaped")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByText("escaped")).toHaveCount(1);
  });

  test("closes when the focus leaves", async ({ page }) => {
    await input(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(list(page)).toHaveCount(1);
    await input(page).blur();
    await expect(list(page)).toHaveCount(0);
  });
});

test("an aborted combo box is the browser's again", async ({ page }) => {
  await show(page, plain(example("combo-list")));
  const before = await page.locator("#ex-combo-open").evaluate((el) => el.outerHTML);
  await page.evaluate(async () => {
    const { combo } = await import(`${location.origin}/js/combo.js`);
    const controller = new AbortController();
    combo(document.querySelector("#ex-combo-open"), { signal: controller.signal });
    controller.abort();
  });
  const attributes = (html: string) =>
    (html.match(/[\w-]+="[^"]*"/g) ?? []).filter((a) => a !== 'autocomplete=""').sort();
  expect(attributes(await page.locator("#ex-combo-open").evaluate((el) => el.outerHTML))).toEqual(attributes(before));
  await expect(page.locator(".win2k-popup")).toHaveCount(0);
});

test.describe("IP address", () => {
  const values = (page: Page) =>
    page.locator(".win2k-ip input").evaluateAll((all) => all.map((el) => (el as HTMLInputElement).value).join("."));
  const at = (page: Page) =>
    page.evaluate(() => [...document.querySelectorAll(".win2k-ip input")].indexOf(document.activeElement as Element));
  test.beforeEach(async ({ page }) => {
    await show(page, plain(example("ip")), { auto: true, csp: strict });
    await expect(page.locator(".win2k-ip input").first()).toHaveAttribute("maxlength", "3");
    await listen(page, "win2k:change");
    await page.locator(".win2k-ip input").first().focus();
    await page.keyboard.press("ControlOrMeta+a");
  });

  test("goes on after three digits, a dot and a space", async ({ page }) => {
    await page.keyboard.type("10.300");
    expect(await values(page)).toBe("10.255.0.1");
    expect(await at(page)).toBe(2);
    await page.keyboard.type("7 x");
    expect(await values(page)).toBe("10.255.7.");
    await page.keyboard.type("9");
    await page.locator("#ex-shortcut").focus();
    expect(await log(page)).toEqual(["change 10.255.7.9"]);
  });

  test("arrow keys and Backspace cross the dots", async ({ page }) => {
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowRight");
    expect(await at(page)).toBe(1);
    await page.keyboard.press("ArrowLeft");
    expect(await at(page)).toBe(0);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Backspace");
    expect(await at(page)).toBe(0);
    await page.keyboard.press("Backspace");
    expect(await values(page)).toBe("19.168.0.1");
  });

  test("a pasted address fills all four", async ({ page }) => {
    const paste = (text: string) =>
      page
        .locator(".win2k-ip input")
        .first()
        .evaluate((input, value) => {
          const data = new DataTransfer();
          data.setData("text/plain", value);
          const event = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
          // Firefox makes a copy of its own that is empty.
          if (!event.clipboardData?.getData("text")) Object.defineProperty(event, "clipboardData", { value: data });
          return input.dispatchEvent(event);
        }, text);
    expect(await paste(" 172.16.254.3 ")).toBe(false);
    expect(await values(page)).toBe("172.16.254.3");
    expect(await paste("not an address")).toBe(true);
  });
});

test("the shortcut key field records combinations", async ({ page }) => {
  await show(page, '<input class="win2k-edit" aria-label="Shortcut" readonly><button>Next</button>', { csp: strict });
  await page.evaluate(async () => {
    const { shortcutKey, shortcutOf } = await import(`${location.origin}/js/shortcut.js`);
    shortcutKey(document.querySelector("input"));
    document.addEventListener("keydown", (event) => {
      document.title = shortcutOf(event);
    });
  });
  await listen(page, "change");
  const field = page.locator("input");
  await field.focus();
  await expect(field).toHaveValue("None");
  for (const [keys, name] of [
    ["k", "Ctrl + Alt + K"],
    ["Control+Shift+7", "Ctrl + Shift + 7"],
    ["Backspace", "None"],
    ["F6", "F6"],
    ["Alt+Shift+ArrowUp", "Shift + Alt + Up"],
  ] as const) {
    await page.keyboard.press(keys);
    await expect(field).toHaveValue(name);
  }
  expect((await log(page)).at(-1)).toBe("change Shift + Alt + Up");
  await page.keyboard.press("Tab");
  await expect(page.locator("button")).toBeFocused();
  await page.keyboard.press("Alt+Shift+ArrowUp");
  expect(await page.title()).toBe("Shift + Alt + Up");
});

test("file fields show the names of their files", async ({ page }) => {
  await show(page, `<form>${plain(example("file"))}<button type="reset">Reset</button></form>`, {
    auto: true,
    csp: strict,
  });
  const files = ["letter.txt", "<b>.txt"].map((name) => ({ name, mimeType: "text/plain", buffer: Buffer.from("x") }));
  const [field, area] = [page.locator(".win2k-file .win2k-edit"), page.locator(".win2k-drop span")];
  await expect(page.locator(".win2k-file > input")).toHaveCSS("opacity", "0");
  await page.waitForFunction(() => performance.getEntriesByName(`${location.origin}/js/file.js`).length > 0);
  await page.locator(".win2k-file input").setInputFiles(files.slice(0, 1));
  await expect(field).toHaveText("letter.txt");
  await page.locator(".win2k-drop input").setInputFiles(files);
  await expect(area).toHaveText("letter.txt; <b>.txt");
  await page.getByText("Reset").click();
  await expect(area).toHaveText("Drag files here, or click to look for them.");
  await expect(field).toHaveText("");

  const drop = page.locator(".win2k-drop");
  await drop.locator("input").dispatchEvent("dragenter");
  await expect(drop).toHaveClass(/win2k-over/);
  await drop.locator("input").dispatchEvent("dragleave");
  await expect(drop).not.toHaveClass(/win2k-over/);

  const chooser = page.waitForEvent("filechooser");
  await page.locator(".win2k-file").click({ position: { x: 20, y: 10 } });
  expect((await chooser).isMultiple()).toBe(false);
});
