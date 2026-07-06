/* ================================================================
   Y_EDUX — INTERACTIVE CHRONO-LINE (حائط الزمن التفاعلي)
   Parses the active lesson body for dates/events and renders a
   horizontal scrolling timeline. Hover = cinematic tooltip;
   click = highlight the matching paragraph in the lesson body.
   ================================================================ */
import { $, $$, escapeHTML } from "./ui.js";

/* Extract year tokens like 1798 / 1869 / 332 ق.م / 2686 ق.م */
const YEAR_RE = /(\d{3,4})\s*(ق\.?م|ق\.ه\.?|م)?/g;

export function parseEvents(markdown = "") {
  const events = [];
  const seen = new Set();
  const blocks = markdown.split(/\r?\n/).filter(Boolean);
  blocks.forEach((line, i) => {
    let m;
    YEAR_RE.lastIndex = 0;
    while ((m = YEAR_RE.exec(line))) {
      const year = parseInt(m[1], 10);
      if (year < 100 || year > 3500) continue;
      const bc = /ق\.?م/.test(m[2] || "");
      const key = `${year}-${bc}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const label = line.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim();
      events.push({
        year, bc,
        yearLabel: bc ? `${year} ق.م` : `${year} م`,
        label: label.slice(0, 60),
        text: label,
        sortKey: bc ? -year : year,
        line: i,
      });
    }
  });
  return events.sort((a, b) => a.sortKey - b.sortKey);
}

export function renderChronoLine(trackEl, events, { onSelect } = {}) {
  if (!trackEl) return;
  if (!events.length) {
    trackEl.innerHTML = `<p style="color:var(--text-mute);padding:8px">لا توجد أحداث زمنية في هذا الدرس.</p>`;
    return;
  }
  trackEl.innerHTML = events.map((e, i) => `
    <div class="chrono-node" role="listitem" tabindex="0" data-line="${e.line}" data-i="${i}">
      <span class="chrono-node__dot"></span>
      <span class="chrono-node__year">${escapeHTML(e.yearLabel)}</span>
      <span class="chrono-node__label">${escapeHTML(e.label)}</span>
      <div class="chrono-node__tip">${escapeHTML(e.text)}</div>
    </div>`).join("");

  const nodes = $$(".chrono-node", trackEl);
  const activate = (node) => {
    nodes.forEach((n) => n.classList.remove("is-active"));
    node.classList.add("is-active");
    node.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    onSelect && onSelect(events[+node.dataset.i], node);
  };
  nodes.forEach((node) => {
    node.addEventListener("click", () => activate(node));
    node.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); activate(node); } });
  });
}

/* Highlight the paragraph in the lesson body that matches an event year */
export function highlightParagraph(contentEl, event) {
  if (!contentEl || !event) return;
  $$(".is-highlighted", contentEl).forEach((el) => el.classList.remove("is-highlighted"));
  const nodes = $$("h2, h3, p, li", contentEl);
  const target = nodes.find((n) => n.textContent.includes(String(event.year)));
  if (target) {
    target.classList.add("is-highlighted");
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}
