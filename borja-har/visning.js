// The tab row on a "Börja här" page (DECISIONS.md 55). The page's text and
// pictures are ordinary WordPress content; this builds one tab per section
// heading, scrolls to a section when its tab is clicked and marks the tab of
// the section the visitor is reading. Without this script the page is the
// same page, without the tab row.

// On the site the plugin adds ?ver= to this file's address; passing it on
// makes one upload change every address at once.
const versionsfraga = new URL(import.meta.url).search;
const { aktivFlik, flikarFran, radRullning, tolkaEtiketter } = await import(`./flikar.js${versionsfraga}`);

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

  // A heading scrolled to must stop below the row, not under it. What the
  // page already keeps free at the top is taken off: for someone logged in,
  // WordPress sets a scroll padding of the admin bar's height, and counting
  // it twice stops the heading too far down for its tab to be marked.
  const sattMarginal = () => {
    const sidansLuft = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const marginal = `${Math.max(0, fastTopp() + rad.offsetHeight + LUFT - sidansLuft)}px`;
    for (const h of rubriker) h.style.scrollMarginTop = marginal;
  };

  const lugn = window.matchMedia("(prefers-reduced-motion: reduce)");

  // On a phone the row is swiped sideways: the marked tab is brought to its
  // middle, so the visitor sees where on the page they are. The row itself
  // is scrolled, never the page, and in one jump: a smooth scroll of the row
  // stops the page's own smooth scroll to a section in Chrome.
  const visaIRaden = (index) => {
    if (rad.scrollWidth <= rad.clientWidth) return;
    const lank = lankar[index];
    const vanster = lank ? lank.offsetLeft : 0;
    const bredd = lank ? lank.offsetWidth : 0;
    rad.scrollTo({
      left: lank ? radRullning(vanster, bredd, rad.clientWidth, rad.scrollWidth) : 0,
      behavior: "instant",
    });
  };

  let aktiv = -1;
  const markera = (index) => {
    if (index === aktiv) return;
    aktiv = index;
    lankar.forEach((lank, i) => {
      if (i === index) lank.setAttribute("aria-current", "true");
      else lank.removeAttribute("aria-current");
    });
    visaIRaden(index);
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
