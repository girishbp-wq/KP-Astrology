// The engine against what K.S. Krishnamurti's KP Reader No. II (Fundamental Principles of Astrology) states.
// The facts are in tests/data/kp_reader2_facts.json, each with a verbatim quote and its OCR line in the archive.org text.
// The reader prints no Vimshottari years, no 249-table and no ayanamsa table, so the sub-lord table is checked
// separately below, against the Vimshottari proportions worked out here in integer arc-seconds (not against the book).
// Run: node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const FACTS = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "kp_reader2_facts.json"), "utf8"));
const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const BLOCKS = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

// The engine lives in index.html as UMD <script> blocks. `extra` replaces fields of KP before the prediction module
// reads it, so a test can fix what KP.sigHouses answers and look only at the rule under test.
function load(extra) {
  const ctx = vm.createContext({ console, Date, Math });
  ctx.window = ctx;
  BLOCKS.forEach((b, i) => {
    if (i === 0 || /^\/\* KP Astrology - browser/.test(b) || /^window\.KP_GROUPINGS=/.test(b)) vm.runInContext(b, ctx, { filename: "block" + i });
  });
  if (extra) ctx.KP = Object.assign({}, ctx.KP, extra);
  BLOCKS.filter(b => /^\/\* KP prediction modules/.test(b)).forEach(b => vm.runInContext(b, ctx, { filename: "predict" }));
  return ctx;
}
const { KP } = load();
const plain = x => JSON.parse(JSON.stringify(x));      // the engine runs in its own vm realm; compare plain copies
const sorted = a => [...a].sort();

// ---- the 27 stars and their lords (the Rahu and Ketu chapters group the stars under the nine lords) ----
test("the book names every one of the 27 stars exactly once", () => {
  const all = FACTS.star_lords.flatMap(p => p.stars.map(s => s.nakshatra));
  assert.equal(all.length, 27);
  assert.deepEqual(sorted(all), sorted(plain(KP.NAKS)));
});
for (const p of FACTS.star_lords) {
  test(`${p.planet} rules ${p.stars.map(s => s.book).join(", ")} (the book's names) wherever in the star the planet stands`, () => {
    for (const s of p.stars) {
      const i = KP.NAKS.indexOf(s.nakshatra);
      assert.ok(i >= 0, `${s.nakshatra} is not one of the engine's stars`);
      // the start, the middle and the end of the star
      for (const f of [0.001, 0.5, 0.999]) {
        const got = KP.resolve((i + f) * 40 / 3);
        assert.deepEqual([got.nakshatra, got.star_lord], [s.nakshatra, p.planet],
          `${s.book} (${s.nakshatra}) at ${f}: engine says ${got.nakshatra} / ${got.star_lord}`);
      }
    }
  });
}

// ---- who owns each sign, and the sign classes ----
for (const r of FACTS.sign_rulers) {
  test(`${r.sign} is ruled by ${r.ruler}`, () => {
    const i = KP.RASIS.indexOf(r.sign);
    assert.ok(i >= 0);
    assert.equal(KP.RASI_LORD[r.sign], r.ruler);
    assert.equal(KP.resolve(i * 30 + 15).sign_lord, r.ruler);
  });
}
test("the movable, fixed and common signs are the book's", () => {
  const c = FACTS.sign_classes;
  assert.deepEqual(sorted(KP.MOVABLE), sorted(c.movable.signs));
  assert.deepEqual(sorted(KP.FIXED), sorted(c.fixed.signs));
  assert.deepEqual(sorted(KP.DUAL), sorted(c.common.signs));
});
test("the barren signs are the book's (Aries, Gemini, Leo, Virgo)", () => assert.deepEqual(sorted(KP.BARREN), sorted(FACTS.sign_classes.barren.signs)));

// ---- the lord of house N for an ascendant sign, as the sign chapters say it ----
for (const h of FACTS.house_lords) {
  test(`${h.ascendant} ascendant: house ${h.house} is ruled by ${h.lord}`, () => {
    const asc = KP.RASIS.indexOf(h.ascendant);
    assert.ok(asc >= 0);
    // whole-sign houses: the sign `house - 1` places after the ascendant
    const sign = KP.RASIS[(asc + h.house - 1) % 12];
    assert.equal(KP.RASI_LORD[sign], h.lord, `house ${h.house} of ${h.ascendant} is ${sign}`);
  });
}

// ---- longevity: the life-giving houses, the maraka houses and the badhaka house ----
// KP.sigHouses is fixed to one house at a time, so the answer shows how the rule sorts that house for that ascendant.
test("the first CSL's house is sorted as the book sorts it: life-giving 1, 3, 8; maraka 2, 7; badhaka by the ascendant's sign class", () => {
  const L = FACTS.longevity_rules;
  const life = new Set(L.life_houses.houses), marak = new Set(L.maraka_houses.houses);
  const badhaka = Object.fromEntries(L.badhaka.map(b => [b.sign_class, b.house]));
  const classOf = s => (FACTS.sign_classes.movable.signs.includes(s) ? "movable" : FACTS.sign_classes.fixed.signs.includes(s) ? "fixed" : "common");
  for (const asc of KP.RASIS) {
    for (let house = 1; house <= 12; house++) {
      const { KPredict } = load({ sigHouses: () => new Set([house]) });
      const r = KPredict.longevity({ cusps: [{ sign: asc, sub_lord: "Mars" }] });
      const deadly = marak.has(house) || house === badhaka[classOf(asc)];
      const want = life.has(house) && !deadly ? "Long" : deadly && !life.has(house) ? "Short" : life.has(house) ? "Up to" : "Indeterminate";
      assert.ok(r.assessment.startsWith(want), `${asc} ascendant, house ${house}: expected ${want}..., got "${r.assessment}"`);
      assert.equal(r.badhak, badhaka[classOf(asc)], `${asc} ascendant: badhaka house`);
    }
  }
});

// ---- the one planet position the book works out ----
test("Rahu at Taurus 26 deg 36 min is in Venus's sign, Mars's star Mrigashira and Jupiter's sub (read either as 26°36' or 26.36°)", () => {
  const e = FACTS.worked_examples.rahu_in_taurus;
  const taurus = KP.RASIS.indexOf(e.sign) * 30;
  for (const lon of [taurus + e.degrees + e.minutes / 60, taurus + e.degrees + e.minutes / 100]) {
    const r = KP.resolve(lon);
    assert.deepEqual([r.sign, r.sign_lord, r.nakshatra, r.star_lord, r.sub_lord], [e.sign, e.sign_lord, e.nakshatra, e.star_lord, e.sub_lord], `at ${lon}`);
  }
});

// ---- the ayanamsa: the vernal equinox "now" lies at Nirayana Pisces 6 deg 44 min ----
// A coarse check: the book gives whole arc-minutes and an unstated "now", so this catches an ayanamsa out by about a
// minute of arc or more (a 5' error fails it; 25" or 50" does not). The arc-second check is tests/true_astrology_kusuma.test.js.
const UNIX_JD = 2440587.5;
const yearAtAyanamsa = target => {                       // bisect KP.ayanamsa (degrees) for the Julian day it reaches `target`
  let lo = UNIX_JD - 40 * 365.25, hi = UNIX_JD + 80 * 365.25;
  for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (KP.ayanamsa(mid) < target) lo = mid; else hi = mid; }
  return 1970 + (lo - UNIX_JD) / 365.2425;
};
test("the engine's ayanamsa puts the vernal equinox at Pisces 6°44' in 1962-65, the years the reader's own examples are dated", () => {
  const e = FACTS.worked_examples.vernal_equinox;
  const at = (min, sec) => 360 - (330 + e.degrees + min / 60 + sec / 3600);      // ayanamsa for an equinox at Pisces 6°min'sec"
  const from = yearAtAyanamsa(at(e.minutes, 59)), to = yearAtAyanamsa(at(e.minutes, 0));
  assert.ok(from >= 1962 && to <= 1965, `the engine reaches Pisces 6°44' between ${from.toFixed(2)} and ${to.toFixed(2)}`);
});
test("the equinox point is where the book puts it: Uttara Bhadrapada, a Saturn star, just inside its 2nd pada", () => {
  const e = FACTS.worked_examples.vernal_equinox;
  const lon = KP.RASIS.indexOf(e.sign) * 30 + e.degrees + e.minutes / 60;
  const r = KP.resolve(lon);
  assert.deepEqual([r.nakshatra, r.star_lord], [e.nakshatra, e.star_lord]);
  const intoStar = lon - r.nakshatra_index * 40 / 3, pada = Math.floor(intoStar / (10 / 3)) + 1;
  assert.equal(pada, 2);
  assert.ok(intoStar - 10 / 3 < 0.1, `the equinox is ${(intoStar - 10 / 3) * 60} arc-minutes into the 2nd pada`);
});

// ---- the sub-lord table, against the Vimshottari proportions (the reader does not print it) ----
const VIM = [["Ketu", 7], ["Venus", 20], ["Sun", 6], ["Moon", 10], ["Mars", 7], ["Rahu", 18], ["Jupiter", 16], ["Saturn", 19], ["Mercury", 17]];
const STAR = 48000;                                      // 13°20' in arc-seconds; /120 years = 400" a year, so every boundary is a whole second
const spans = [];                                        // the 243 (star, sub) spans: [star lord, sub lord, from", to"]
for (let n = 0; n < 27; n++) {
  let cum = 0;
  for (let k = 0; k < 9; k++) {
    const [lord, yrs] = VIM[(n + k) % 9];
    spans.push({ star: VIM[n % 9][0], sub: lord, from: n * STAR + 400 * cum, to: n * STAR + 400 * (cum + yrs) });
    cum += yrs;
  }
}
test("the engine's table has 249 rows: 243 star-sub spans, six of them cut where they cross a sign boundary", () => {
  assert.equal(spans.length, 243);
  const cut = spans.filter(s => Math.floor(s.from / 108000) !== Math.floor((s.to - 1) / 108000)).length;
  assert.equal(cut, 6);
  assert.equal(KP.build249().length, 249);
});
test("every one of the 243 spans is in the engine's table with the same lords and the same edges, to the second", () => {
  const rows = plain(KP.build249());
  rows.forEach((r, i) => { if (i) assert.ok(Math.abs(r.from - rows[i - 1].to) < 1e-9, `gap before row ${i}`); });
  assert.equal(rows[0].from, 0);
  assert.equal(rows[rows.length - 1].to, 360);
  for (const s of spans) {
    const inside = rows.filter(r => r.from * 3600 > s.from - 0.5 && r.to * 3600 < s.to + 0.5);
    assert.ok(inside.length >= 1, `no rows for ${s.star}/${s.sub} at ${s.from}"`);
    assert.ok(inside.every(r => r.star_lord === s.star && r.sub_lord === s.sub), `lords differ for ${s.star}/${s.sub}`);
    assert.ok(Math.abs(inside[0].from * 3600 - s.from) < 0.5 && Math.abs(inside[inside.length - 1].to * 3600 - s.to) < 0.5, `edges differ for ${s.star}/${s.sub}`);
  }
});
test("resolve() gives each span's sub lord at the span's middle and on either side of its edges", () => {
  for (const s of spans) {
    for (const at of [s.from + 1, (s.from + s.to) / 2, s.to - 1]) {
      const r = KP.resolve(at / 3600);
      assert.deepEqual([r.star_lord, r.sub_lord], [s.star, s.sub], `at ${at}" (${r.nakshatra})`);
    }
  }
});
test("the sentence in the book that gives Venus as the sub of the equinox point does not follow from the proportions: it is Mercury", () => {
  const e = FACTS.worked_examples.vernal_equinox;
  const at = (KP.RASIS.indexOf(e.sign) * 30 + e.degrees + e.minutes / 60) * 3600;
  const span = spans.find(s => at >= s.from && at < s.to);
  assert.equal(span.sub, "Mercury");
  assert.equal(KP.resolve(at / 3600).sub_lord, "Mercury");
  assert.equal(e.sub_statement.book_says, "Venus");      // what the reader says; recorded in the facts file, not followed
});
