// The logic behind the tab row on the "Börja här" pages (DECISIONS.md 55):
// which tabs a page gets from its section headings, and which tab is active
// at a scroll position. Knows nothing about the page and is tested on its own.

// The labels the site wrote in the shortcode, flikar="Bolån|Köpa bostad":
// one per section heading, in order. An empty place keeps the heading's text.
export function tolkaEtiketter(text) {
  const rent = String(text ?? "").trim();
  return rent === "" ? [] : rent.split("|").map((del) => del.trim());
}

// An id for a heading that has none, from its text: "Köpa och äga bostad"
// gives "kopa-och-aga-bostad". An id must be unique on the page, so one that
// is in `tagna` gets a number after it. The id is added to `tagna`.
export function ankare(text, tagna = new Set()) {
  let bas = String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (bas === "") bas = "avsnitt";
  let id = bas;
  for (let n = 2; tagna.has(id); n++) id = `${bas}-${n}`;
  tagna.add(id);
  return id;
}

// One tab per section heading. `rubriker` is the page's headings in order,
// each { text, id }, where id is "" unless the site gave the heading an
// anchor. The tab's text is the site's label when there is one, otherwise the
// heading's own text. A heading keeps the id it has, so links to it from
// elsewhere keep working.
export function flikarFran(rubriker, etiketter = []) {
  const tagna = new Set(rubriker.map((r) => r.id).filter(Boolean));
  return rubriker.map((rubrik, i) => {
    const text = etiketter[i] || rubrik.text.trim();
    return { text, id: rubrik.id || ankare(text, tagna) };
  });
}

// The index of the active tab: the last section whose heading has passed
// `grans`, the line just under the tab row. `toppar` is each heading's
// distance from the top of the window, in page order. -1 above the first
// section, where no tab is active.
export function aktivFlik(toppar, grans) {
  let aktiv = -1;
  toppar.forEach((topp, i) => {
    if (topp <= grans) aktiv = i;
  });
  return aktiv;
}

// How far a tab row that is swiped sideways is scrolled to show a tab in its
// middle. `vanster` and `bredd` are the tab's left edge and width inside the
// row, `radBredd` the visible width and `radInnehall` the width of all tabs.
// Never before the first tab or past the last; 0 when all tabs fit.
export function radRullning(vanster, bredd, radBredd, radInnehall) {
  const mitt = vanster + bredd / 2 - radBredd / 2;
  return Math.max(0, Math.min(mitt, radInnehall - radBredd));
}
