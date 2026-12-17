// The tab row on a "Börja här" page (DECISIONS.md 55). The page's text and
// pictures are ordinary WordPress content; this builds one tab per section
// heading, scrolls to a section when its tab is clicked and marks the tab of
// the section the visitor is reading. Without this script the page is the
// same page, without the tab row.

// On the site the plugin adds ?ver= to this file's address; passing it on
// makes one upload change every address at once.
const versionsfraga = new URL(import.meta.url).search;
const { aktivFlik, flikarFran, tolkaEtiketter } = await import(`./flikar.js${versionsfraga}`);

// Air between the tab row and the heading a tab scrolls to, in pixels.
const LUFT = 12;

const rad = document.querySelector(".sg-borjahar");
if (rad) byggFlikrad(rad);

function byggFlikrad(rad) {
  // The section headings: every h2 in the page's content after the tab row.
  // A heading with the class sg-ingen-flik gets no tab.
  const innehall = rad.closest(".wp-block-post-content, .entry-content, main") ?? document.body;
  const rubriker = [...innehall.querySelectorAll("h2")].filter((h) =>
    !h.classList.contains("sg-ingen-flik")
    && (rad.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING));
  if (rubriker.length === 0) {
    rad.hidden = true;
    return;
  }

  const flikar = flikarFran(
    rubriker.map((h) => ({ text: h.textContent, id: h.id })),
    tolkaEtiketter(rad.dataset.flikar),
  );
  rad.style.setProperty("--antal", String(flikar.length));
  const lankar = flikar.map((flik, i) => {
    rubriker[i].id = flik.id;
    const lank = document.createElement("a");
    lank.href = `#${flik.id}`;
    lank.textContent = flik.text;
    rad.append(lank);
    return lank;
  });

  // Where the row sticks: its own `top`, which is the admin bar's height for
  // someone logged in and 0 for everyone else.
  const fastTopp = () => parseFloat(getComputedStyle(rad).top) || 0;

  // A heading scrolled to must stop below the row, not under it.
  const sattMarginal = () => {
    const marginal = `${fastTopp() + rad.offsetHeight + LUFT}px`;
    for (const h of rubriker) h.style.scrollMarginTop = marginal;
  };

  let aktiv = -1;
  const markera = (index) => {
    if (index === aktiv) return;
    aktiv = index;
    lankar.forEach((lank, i) => {
      if (i === index) lank.setAttribute("aria-current", "true");
      else lank.removeAttribute("aria-current");
    });
  };

  // After a click the clicked tab stays marked while the page scrolls past
  // the sections in between.
  let lastTill = 0;
  const uppdatera = () => {
    const topp = fastTopp();
    rad.classList.toggle("fast", window.scrollY > 0 && rad.getBoundingClientRect().top <= topp + 0.5);
    if (Date.now() < lastTill) return;
    // One pixel past the margin, so a heading scrolled to counts as reached.
    const grans = topp + rad.offsetHeight + LUFT + 1;
    markera(aktivFlik(rubriker.map((h) => h.getBoundingClientRect().top), grans));
  };

  const lugn = window.matchMedia("(prefers-reduced-motion: reduce)");
  lankar.forEach((lank, i) => {
    lank.addEventListener("click", (handelse) => {
      handelse.preventDefault();
      markera(i);
      lastTill = Date.now() + 1000;
      rubriker[i].scrollIntoView({ behavior: lugn.matches ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", `#${flikar[i].id}`);
    });
  });
  // Where the browser tells when a scroll has ended, the lock goes then.
  document.addEventListener("scrollend", () => {
    lastTill = 0;
    uppdatera();
  });

  let vantar = false;
  const vidRullning = () => {
    if (vantar) return;
    vantar = true;
    requestAnimationFrame(() => {
      vantar = false;
      uppdatera();
    });
  };
  window.addEventListener("scroll", vidRullning, { passive: true });
  window.addEventListener("resize", () => {
    sattMarginal();
    vidRullning();
  });

  sattMarginal();
  // The ids did not exist when the browser loaded the page, so a link straight
  // to a section is followed here.
  const mal = flikar.findIndex((flik) => `#${flik.id}` === decodeURIComponent(location.hash));
  if (mal >= 0) rubriker[mal].scrollIntoView({ block: "start" });
  uppdatera();
}
