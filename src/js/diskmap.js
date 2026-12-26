/** The stripes of Disk Defragmenter. */

const SVG = "http://www.w3.org/2000/svg";

/**
 * Draws runs of clusters as stripes across a `.win2k-diskmap`. Kinds are those of
 * `data-kind`: `fragmented`, `contiguous`, `system` and `free`, or your own with a `fill`.
 * @param {SVGSVGElement} svg @param {[kind: string, clusters: number][]} runs In the order on the disk.
 */
export function diskMap(svg, runs) {
  /** One path for all runs of a kind keeps thousands of them cheap. @type {Map<string, string>} */
  const paths = new Map();
  let at = 0;
  for (const [kind, clusters] of runs) {
    paths.set(kind, `${paths.get(kind) ?? ""}M${at} 0h${clusters}v1h-${clusters}z`);
    at += clusters;
  }
  svg.setAttribute("viewBox", `0 0 ${at || 1} 1`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.replaceChildren(
    ...[...paths].map(([kind, d]) => {
      const path = document.createElementNS(SVG, "path");
      path.dataset.kind = kind;
      path.setAttribute("d", d);
      return path;
    }),
  );
}
