// The Vimshottari timeline inside the Mahadasha that is running at birth.
// That Mahadasha is only partly left at birth. The timeline used to stop at the Antardasha level there, so a date in
// the first ~7-20 years of life had a two-lord chain (Mahadasha > Antardasha) where every later date had three
// (Mahadasha > Antardasha > Pratyantar). The site's dasha rules ask whether every lord in the chain signifies the
// event, so for those years they asked one question fewer than for the rest of the life.
// The expected lords below come from a first-principles calculation written in this file, not from the engine.
// Run: node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const BLOCKS = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({ console, Date, Math });
ctx.window = ctx;
BLOCKS.forEach((b, i) => { if (i === 0 || /^\/\* KP Astrology - browser/.test(b)) vm.runInContext(b, ctx); });
const { KP } = ctx;

const DAY = 86400000, YEAR_DAYS = 365.25;
const ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const YEARS = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };

// Expected chain, by working from the start of the whole Mahadasha (which began before birth) down through the levels.
// Returns the lords and the distance in ms from `when` to the nearest period boundary that was crossed on the way down.
function expectedChain(birthMs, moonLon, whenMs, levels) {
  const { star, fracRem } = KP.moonBalance(moonLon);
  const fullMs = YEARS[star] * YEAR_DAYS * DAY;
  let start = birthMs - fullMs * (1 - fracRem), len = fullMs, lord = star;
  const lords = [lord]; let margin = Infinity;
  if (whenMs >= start + len) throw new Error("test date lies after the birth Mahadasha");
  for (let level = 2; level <= levels; level++) {
    const from = ORDER.indexOf(lord); let cur = start, found = null;
    for (let k = 0; k < 9; k++) {
      const l = ORDER[(from + k) % 9], span = len * YEARS[l] / 120;
      if (whenMs < cur + span) { found = { l, start: cur, span }; break; }
      cur += span;
    }
    margin = Math.min(margin, whenMs - found.start, found.start + found.span - whenMs);
    start = found.start; len = found.span; lord = found.l; lords.push(lord);
  }
  return { lords, margin };
}

// A spread of Moon longitudes: the first and last degree of the zodiac, the very start of a star, the very end of a star, and ordinary ones.
const MOONS = [0, 0.4, 5.3, 13.3333333 - 1e-4, 13.3333333, 27.5, 100.1234, 123.456, 200.9, 266.6, 333.3333, 359.99];
const BIRTH = Date.UTC(1990, 5, 15, 12, 0, 0);
const timeline = moonLon => KP.mahadashaTimeline(new Date(BIRTH), moonLon, 3, 120);
const chainLords = (tl, ms) => [...KP.currentDasha(tl, new Date(ms)).map(x => x[0])];   // the engine runs in its own vm realm; copy into this one before deepEqual

// small deterministic generator so a failure can be reproduced
let seed = 20240607; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

test("a date inside the birth Mahadasha has a three-lord chain, as every later date does", () => {
  for (const moon of MOONS) {
    const tl = timeline(moon), end = tl[0].end.getTime();
    for (const f of [0.02, 0.25, 0.5, 0.75, 0.98]) {
      const when = BIRTH + (end - BIRTH) * f;
      assert.equal(KP.currentDasha(tl, new Date(when)).length, 3, `Moon ${moon}, ${f} of the way through the birth Mahadasha`);
    }
  }
});

test("the lords inside the birth Mahadasha are the ones a first-principles Vimshottari calculation gives", () => {
  for (const moon of MOONS) {
    const tl = timeline(moon), end = tl[0].end.getTime(); let checked = 0;
    for (let n = 0; n < 250; n++) {
      const when = BIRTH + rnd() * (end - BIRTH), want = expectedChain(BIRTH, moon, when, 3);
      if (want.margin < 3600e3) continue;                          // within an hour of a boundary: float rounding could tip either way
      assert.deepEqual(chainLords(tl, when), want.lords, `Moon ${moon}, ${new Date(when).toISOString()}`);
      checked++;
    }
    // A Moon a few seconds of arc short of a star boundary has only hours of its Mahadasha left, so every date is near a boundary and is skipped above.
    if ((end - BIRTH) / DAY > 365) assert.ok(checked > 150, `Moon ${moon}: only ${checked} dates were checked`);
  }
});

test("inside the birth Mahadasha the periods of each level follow one another with no gap, from birth to the end", () => {
  for (const moon of MOONS) {
    const md = timeline(moon)[0];
    assert.equal(md.start.getTime(), BIRTH, `Moon ${moon}: the Mahadasha starts at birth`);
    const check = node => {
      assert.ok(node.end > node.start, `Moon ${moon}: ${node.lord} at level ${node.level} has no length`);
      assert.ok(Math.abs(node.days - (node.end - node.start) / DAY) < 1e-6, `Moon ${moon}: ${node.lord} at level ${node.level} says ${node.days} days but spans ${(node.end - node.start) / DAY}`);
      if (node.level === 3) { assert.equal(node.children.length, 0); return; }
      assert.ok(node.children.length > 0, `Moon ${moon}: a level ${node.level} period (${node.lord}) has no sub-periods`);
      assert.equal(node.children[0].start.getTime(), node.start.getTime(), `Moon ${moon}: first sub-period of ${node.lord} starts with it`);
      assert.equal(node.children[node.children.length - 1].end.getTime(), node.end.getTime(), `Moon ${moon}: last sub-period of ${node.lord} ends with it`);
      node.children.forEach((c, i) => { if (i) assert.equal(c.start.getTime(), node.children[i - 1].end.getTime(), `Moon ${moon}: gap inside ${node.lord}`); check(c); });
    };
    check(md);
  }
});

test("a Pratyantar that falls wholly after birth has its full length: Antardasha length x lord / 120", () => {
  for (const moon of MOONS) {
    const md = timeline(moon)[0];
    for (const ad of md.children) {
      const adFullDays = YEARS[ad.lord] * YEAR_DAYS * YEARS[md.lord] / 120;       // length of this Antardasha before any of it was lived
      for (const pd of ad.children) {
        const startsAtBirthClip = pd.start.getTime() === BIRTH;
        const clippedAd = ad.start.getTime() === BIRTH;
        if (startsAtBirthClip || clippedAd && pd === ad.children[0]) continue;
        assert.ok(Math.abs(pd.days - adFullDays * YEARS[pd.lord] / 120) < 1e-6, `Moon ${moon}: ${md.lord}>${ad.lord}>${pd.lord} is ${pd.days} days`);
      }
    }
  }
});

test("later Mahadashas still give three lords that match the first-principles calculation", () => {
  for (const moon of [0.4, 100.1234, 266.6]) {
    const tl = timeline(moon);
    for (const md of tl.slice(1, 5)) {                                 // the four Mahadashas after the birth one
      for (let n = 0; n < 40; n++) {
        const when = md.start.getTime() + rnd() * (md.end.getTime() - md.start.getTime());
        assert.equal(KP.currentDasha(tl, new Date(when)).length, 3);
        // nearest period start is the Mahadasha's own start, so compute the expected chain from there
        const want = [md.lord]; let start = md.start.getTime(), len = md.end.getTime() - start, lord = md.lord, margin = Infinity;
        for (let level = 2; level <= 3; level++) {
          const from = ORDER.indexOf(lord); let cur = start;
          for (let k = 0; k < 9; k++) { const l = ORDER[(from + k) % 9], span = len * YEARS[l] / 120;
            if (when < cur + span) { margin = Math.min(margin, when - cur, cur + span - when); start = cur; len = span; lord = l; want.push(l); break; } cur += span; }
        }
        if (margin < 3600e3) continue;
        assert.deepEqual(chainLords(tl, when), want);
      }
    }
  }
});

// In KP the Moon's star lord, sub lord and sub-sub lord are the Vimshottari Mahadasha, Antardasha and Pratyantar lords running at birth.
// The two sides are built by different parts of the engine (the sub-division table and the dasha timeline), so each checks the other.
// The table rounds every sub-division boundary down to a whole arc-second (the printed-table convention) and the timeline uses exact
// fractions, so the two may differ for a Moon within 1" of a sub-sub boundary. Those Moons are left out: a Moon 1.5" either side of
// the table's answer must give the same lords.
test("at birth the running Mahadasha, Antardasha and Pratyantar are the Moon's star, sub and sub-sub lords", () => {
  const lordsOf = r => [r.star_lord, r.sub_lord, r.sub_sub_lord];
  let checked = 0;
  for (let n = 0; n < 4000; n++) {
    const moon = rnd() * 360, want = lordsOf(KP.resolve(moon));
    if ([-1.5, 1.5].some(d => lordsOf(KP.resolve(moon + d / 3600)).join() !== want.join())) continue;
    assert.deepEqual(chainLords(timeline(moon), BIRTH + 1000), want, `Moon ${moon}`);
    checked++;
  }
  assert.ok(checked > 3800, `only ${checked} Moon positions were checked`);
});
