/** Windows 2000 Paint demo program. */

const PALETTE = [
  "#000000",
  "#808080",
  "#800000",
  "#808000",
  "#008000",
  "#008080",
  "#000080",
  "#800080",
  "#808040",
  "#004040",
  "#0080ff",
  "#004080",
  "#4000ff",
  "#804000",
  "#ffffff",
  "#c0c0c0",
  "#ff0000",
  "#ffff00",
  "#00ff00",
  "#00ffff",
  "#0000ff",
  "#ff00ff",
  "#ffff80",
  "#00ff80",
  "#80ffff",
  "#8080ff",
  "#ff0080",
  "#ff8040",
];

function hexToRgba(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Scanline flood fill over a flat RGBA pixel buffer (exported for tests). */
export function floodFillBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sx: number,
  sy: number,
  fillHex: string,
) {
  if (sx < 0 || sx >= width || sy < 0 || sy >= height) return;
  const px = new Uint32Array(data.buffer, data.byteOffset, width * height);
  const [fr = 0, fg = 0, fb = 0, fa = 255] = hexToRgba(fillHex);
  const target = px[sy * width + sx];
  // Match host endianness via a 1-pixel probe.
  const tmp = new Uint8ClampedArray([fr, fg, fb, fa]);
  const fill = new Uint32Array(tmp.buffer)[0] ?? 0;
  if (target === fill) return;

  // Flat typed stack of (x, y) seed pairs avoids per-pixel array allocations.
  let stack = new Int32Array(Math.max(256, width * 2));
  let top = 0;
  const push = (x: number, y: number) => {
    if (top + 2 > stack.length) {
      const grown = new Int32Array(stack.length * 2);
      grown.set(stack);
      stack = grown;
    }
    stack[top++] = x;
    stack[top++] = y;
  };
  push(sx, sy);

  while (top > 0) {
    const y = stack[--top] as number;
    let x = stack[--top] as number;
    const row = y * width;
    if (px[row + x] !== target) continue;
    while (x > 0 && px[row + x - 1] === target) x--;
    let up = false;
    let down = false;
    while (x < width && px[row + x] === target) {
      px[row + x] = fill;
      if (y > 0) {
        const match = px[row - width + x] === target;
        if (match && !up) push(x, y - 1);
        up = match;
      }
      if (y + 1 < height) {
        const match = px[row + width + x] === target;
        if (match && !down) push(x, y + 1);
        down = match;
      }
      x++;
    }
  }
}

function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, fillHex: string) {
  const { width, height } = ctx.canvas;
  const img = ctx.getImageData(0, 0, width, height);
  floodFillBuffer(img.data, width, height, sx, sy, fillHex);
  ctx.putImageData(img, 0, 0);
}

/** Wires the Paint window in the demo desktop. */
export function paint(win: HTMLElement, helpers: { about: () => unknown; close: () => unknown }) {
  const canvas = win.querySelector("#paint-canvas");
  const paletteEl = win.querySelector("#paint-palette");
  const fgEl = win.querySelector("#paint-fg");
  const bgEl = win.querySelector("#paint-bg");
  const coordsEl = win.querySelector("#paint-coords");
  if (
    !(canvas instanceof HTMLCanvasElement) ||
    !(paletteEl instanceof HTMLElement) ||
    !(fgEl instanceof HTMLElement) ||
    !(bgEl instanceof HTMLElement) ||
    !(coordsEl instanceof HTMLElement)
  ) {
    return;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  let tool = "pencil";
  let fg = "#000000";
  let bg = "#ffffff";
  let brushSize = 4;
  const history: ImageData[] = [];

  const syncSwatches = () => {
    fgEl.style.backgroundColor = fg;
    bgEl.style.backgroundColor = bg;
  };

  const pushUndo = () => {
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 20) history.shift();
  };

  const clear = () => {
    pushUndo();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  syncSwatches();

  // Build 28-color palette.
  for (const hex of PALETTE) {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "win2k-sunken paint-swatch";
    swatch.style.backgroundColor = hex;
    swatch.setAttribute("aria-label", `Color ${hex}`);
    swatch.addEventListener("click", () => {
      fg = hex;
      syncSwatches();
    });
    swatch.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      bg = hex;
      syncSwatches();
    });
    paletteEl.append(swatch);
  }

  // Tool & size selection.
  win.addEventListener("click", (event) => {
    const btn = event.target instanceof Element ? event.target.closest("[data-paint-tool]") : null;
    if (btn instanceof HTMLButtonElement) {
      tool = btn.dataset.paintTool ?? "pencil";
      for (const other of win.querySelectorAll("[data-paint-tool]")) {
        other.setAttribute("aria-pressed", String(other === btn));
      }
      return;
    }
    const sz = event.target instanceof Element ? event.target.closest("[data-paint-size]") : null;
    if (sz instanceof HTMLButtonElement) {
      brushSize = Number(sz.dataset.paintSize) || 4;
      for (const other of win.querySelectorAll("[data-paint-size]")) {
        other.setAttribute("aria-pressed", String(other === sz));
      }
    }
  });

  const pos = (event: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [
      Math.max(0, Math.min(canvas.width - 1, Math.floor(((event.clientX - r.left) / r.width) * canvas.width))),
      Math.max(0, Math.min(canvas.height - 1, Math.floor(((event.clientY - r.top) / r.height) * canvas.height))),
    ];
  };

  let drawing = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let activeColor = fg;
  let snapshot: ImageData | null = null;

  const strokeLine = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1 + 0.5, y1 + 0.5);
    ctx.lineTo(x2 + 0.5, y2 + 0.5);
    ctx.stroke();
  };

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.button !== 2) return;
    const [x = 0, y = 0] = pos(event);
    activeColor = event.button === 2 ? bg : fg;
    if (tool === "eyedropper") {
      const px = ctx.getImageData(x, y, 1, 1).data;
      const picked = `#${[px[0] ?? 0, px[1] ?? 0, px[2] ?? 0].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
      if (event.button === 2) bg = picked;
      else fg = picked;
      syncSwatches();
      return;
    }
    pushUndo();
    if (tool === "fill") {
      floodFill(ctx, x, y, activeColor);
      return;
    }
    drawing = true;
    startX = lastX = x;
    startY = lastY = y;
    snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    canvas.setPointerCapture(event.pointerId);
    if (tool === "pencil" || tool === "brush" || tool === "eraser") {
      const size = tool === "pencil" ? 1 : tool === "eraser" ? brushSize * 2 : brushSize;
      if (tool === "eraser") activeColor = bg;
      strokeLine(x, y, x, y, size);
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    const [x = 0, y = 0] = pos(event);
    coordsEl.textContent = `${x}, ${y}`;
    if (!drawing) return;
    if (tool === "pencil" || tool === "brush" || tool === "eraser") {
      const size = tool === "pencil" ? 1 : tool === "eraser" ? brushSize * 2 : brushSize;
      strokeLine(lastX, lastY, x, y, size);
      lastX = x;
      lastY = y;
    } else if (snapshot) {
      ctx.putImageData(snapshot, 0, 0);
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = tool === "line" ? Math.max(1, Math.round(brushSize / 2)) : 1;
      if (tool === "line") {
        strokeLine(startX, startY, x, y, Math.max(1, Math.round(brushSize / 2)));
      } else if (tool === "rect") {
        ctx.strokeRect(
          Math.min(startX, x) + 0.5,
          Math.min(startY, y) + 0.5,
          Math.abs(x - startX),
          Math.abs(y - startY),
        );
      } else if (tool === "ellipse") {
        ctx.beginPath();
        ctx.ellipse(
          (startX + x) / 2,
          (startY + y) / 2,
          Math.abs(x - startX) / 2,
          Math.abs(y - startY) / 2,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    }
  });

  const endDraw = () => {
    drawing = false;
    snapshot = null;
  };
  canvas.addEventListener("pointerup", endDraw);
  canvas.addEventListener("pointercancel", () => {
    if (drawing && snapshot) {
      ctx.putImageData(snapshot, 0, 0);
      history.pop();
    }
    endDraw();
  });
  canvas.addEventListener("pointerleave", () => {
    if (!drawing) coordsEl.textContent = "";
  });

  win.addEventListener("win2k:select", (event) => {
    const act = event.target instanceof HTMLElement ? event.target.dataset.do : "";
    if (act === "new") clear();
    else if (act === "undo") {
      const prev = history.pop();
      if (prev) ctx.putImageData(prev, 0, 0);
    } else if (act === "invert") {
      pushUndo();
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = 255 - (img.data[i] ?? 0);
        img.data[i + 1] = 255 - (img.data[i + 1] ?? 0);
        img.data[i + 2] = 255 - (img.data[i + 2] ?? 0);
      }
      ctx.putImageData(img, 0, 0);
    } else if (act === "flip") {
      pushUndo();
      const temp = document.createElement("canvas");
      temp.width = canvas.width;
      temp.height = canvas.height;
      temp.getContext("2d")?.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(temp, -canvas.width, 0);
      ctx.restore();
    } else if (act === "save") {
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = "untitled.png";
      link.click();
    } else if (act === "exit") helpers.close();
    else if (act === "about") helpers.about();
  });
}
