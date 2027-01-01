// The rules of Rajiv Nath's KP lessons, as index.html applies them, against the lessons' own worked examples.
// Charts are given as bare longitudes (no name, date or place of birth). Horary questions are given by number and moment.
// These show that the page follows the lessons; they are not a measure of how often the rules come true.
// Run: node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").replace(/\r\n/g, "\n");
const BLOCKS = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({ console, Date, Math });
ctx.window = ctx;
BLOCKS.forEach((b, i) => {
  if (i === 0 || /^window\.KP_GROUPINGS=/.test(b) || /^\/\* KP (Astrology - browser|class rules|prediction modules|geo parsing|transit event)/.test(b))
    vm.runInContext(b, ctx, { filename: "block" + i });
});
const PAGE = BLOCKS[BLOCKS.length - 1];
for (const name of ["obliquityDeg", "placidusFromARMC", "houseOfJS", "horaryChart"]) {
  const at = PAGE.indexOf("function " + name + "("); vm.runInContext(PAGE.slice(at, PAGE.indexOf("\n}\n", at) + 2), ctx);
}
const { KP, KCLASS, KPredict, KTIME, KBTR, horaryChart } = ctx;
const arr = x => Array.from(x);

const SIGN = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
const lon = t => { const [s, d] = t.split(" "); const [a, b, c] = d.split("-").map(Number); return SIGN.indexOf(s) * 30 + a + b / 60 + (c || 0) / 3600; };
function chartOf(planets, cusps) {
  const at = cusps.map(lon), cs = at.map((l, i) => Object.assign({ house: i + 1, longitude: l }, KP.resolve(l))), out = {};
  KP.PLANETS.forEach((n, i) => { const l = lon(planets[i]);
    out[n] = Object.assign({ name: n, longitude: l, retrograde: false }, KP.resolve(l),
      { house: ctx.houseOfJS(l, at), owns: cs.filter(c => c.sign_lord === n).map(c => c.house) }); });
  return { planets: out, cusps: cs, asc: at[0] };
}
// a married mother of two with both a job and a business
const A = chartOf(["Vir 6-50-10", "Cap 18-23-47", "Gem 19-49-22", "Leo 19-16-7", "Gem 11-8-57", "Leo 7-32-8", "Leo 2-0-12", "Vir 22-22-14", "Pis 22-22-14"],
  ["Aqu 7-22-40", "Pis 16-10-4", "Ari 19-1-53", "Tau 15-58-13", "Gem 10-23-6", "Can 6-3-32", "Leo 7-22-40", "Vir 16-10-4", "Lib 19-1-53", "Sco 15-58-13", "Sag 10-23-6", "Cap 6-3-32"]);
// no marriage and no work, to the age of 65
const B = chartOf(["Leo 8-50-58", "Pis 21-25-30", "Aqu 29-5-46", "Vir 5-19-44", "Leo 16-40-3", "Gem 23-11-34", "Sco 3-31-23", "Sco 10-21-56", "Tau 10-21-56"],
  ["Sco 4-15-5", "Sag 4-2-36", "Cap 6-11-13", "Aqu 9-46-12", "Pis 11-48-51", "Ari 9-53-15", "Tau 4-15-5", "Gem 4-2-36", "Can 6-11-13", "Leo 9-46-12", "Vir 11-48-51", "Lib 9-53-15"]);

test("untenanted planets strongly give the cusps they are sub lord of", () => {
  assert.deepEqual(arr(KCLASS.readPlanet(A, "Jupiter").untenanted_cusps), [2, 5, 10]);
  assert.deepEqual(arr(KCLASS.readPlanet(A, "Saturn").untenanted_cusps), [4, 8, 11]);
  assert.deepEqual(arr(KCLASS.readPlanet(A, "Jupiter").star.strong).filter(h => [2, 5, 11].includes(h)), [2, 5, 11]);
});
test("a planet in its own star with another planet there too is not untenanted", () => {
  const s = KCLASS.readPlanet(B, "Saturn");
  assert.equal(s.untenanted, false); assert.deepEqual(arr(s.untenanted_cusps), []); assert.ok(arr(s.open_cusps).includes(7));
  assert.deepEqual(arr(s.star.all), [3, 4, 12]);
});
test("two planets that exchange stars both count as untenanted", () => {
  const c = chartOf(["Ari 2-0-0", "Tau 25-0-0", "Tau 12-0-0", "Ari 3-0-0", "Ari 4-0-0", "Ari 5-0-0", "Ari 6-0-0", "Can 1-0-0", "Cap 1-0-0"],
    ["Leo 0-0-0", "Vir 0-0-0", "Lib 0-0-0", "Sco 0-0-0", "Sag 0-0-0", "Cap 0-0-0", "Aqu 0-0-0", "Pis 0-0-0", "Ari 0-0-0", "Tau 0-0-0", "Gem 0-0-0", "Can 0-0-0"]);
  const mo = KCLASS.readPlanet(c, "Moon"), ma = KCLASS.readPlanet(c, "Mars");      // the Moon in Mars's star, Mars in the Moon's
  assert.equal(mo.swapped, "Mars"); assert.equal(ma.swapped, "Moon");
  assert.ok(mo.untenanted && ma.untenanted);
});
test("a node acts for the lord of its sign, and a planet in a node's star gives the node's results", () => {
  const r = KCLASS.readPlanet(A, "Rahu");
  assert.ok(r.acts_for.includes("Mercury"));
  for (const h of [4, 5, 6, 7, 8, 9, 12]) assert.ok(r.star.all.includes(h), "Rahu gives " + h);
  assert.ok(KCLASS.readPlanet(A, "Jupiter").star.all.includes(7), "Jupiter reaches 7 through its star lord Rahu");
});
test("promise: the mother of two against the one who never married or worked", () => {
  assert.ok(KPredict.marriage(A).promised); assert.ok(KPredict.progeny(A).promised);
  assert.match(KPredict.profession(A).mode, /Job and business/);
  assert.equal(KPredict.marriage(B).verdict, "Not promised");
  assert.match(KPredict.profession(B).mode, /No settled work/);
});

const RANCHI = [23.35, 85.33], MORADABAD = [28.84, 78.78], PORT_BLAIR = [11.67, 92.74];
const ask = (n, [y, mo, d, h, mi, s], [la, lo] = RANCHI) => horaryChart(n, 5.5, la, lo, "", { y, mo, d, h, mi, s });
test("a horary chart starts where the number's sub starts, and its cusps follow from that", () => {
  const c = ask(149, [2020, 5, 29, 10, 28, 20]);       // printed: Sco 3-20-00 Ma/Sa/Sa; 2nd Sag 2-57-50; 10th Leo 7-49-54; 11th Vir 9-56-01 Venus
  assert.ok(Math.abs(c.cusps[0].longitude - lon("Sco 3-20-00")) < 1e-6);
  assert.ok(Math.abs(c.cusps[6].longitude - lon("Tau 3-20-00")) < 1 / 3600, "7th opposite the 1st");
  for (const [i, t] of [[1, "Sag 2-57-50"], [9, "Leo 7-49-54"], [10, "Vir 9-56-01"]]) assert.ok(Math.abs(c.cusps[i].longitude - lon(t)) < 45 / 3600, t);
  assert.equal(c.cusps[10].sub_lord, "Venus");
  for (const [n, sign, star, sub] of [[63, "Cancer", "Jupiter", "Moon"], [175, "Sagittarius", "Ketu", "Mercury"]]) {
    const q = ask(n, [2020, 9, 2, 6, 55, 32]).cusps[0]; assert.deepEqual([q.sign, q.star_lord, q.sub_lord], [sign, star, sub]); }
});
const QUESTIONS = [
  ["Property sale", 63, [1994, 12, 10, 18, 37, 39], MORADABAD, true], ["Property purchase", 175, [2020, 9, 2, 6, 55, 32], RANCHI, true],
  ["Marriage", 165, [2004, 4, 24, 10, 56, 43], PORT_BLAIR, true], ["New job / employment", 94, [2019, 7, 4, 10, 56, 0], RANCHI, true],
  ["New job / employment", 164, [2020, 7, 8, 18, 34, 36], RANCHI, true], ["Property purchase", 27, [2020, 6, 17, 20, 2, 18], RANCHI, false]];
for (const [q, n, when, place, yes] of QUESTIONS) test(`horary ${n}, ${q}: ${yes ? "it came" : "it did not come"}`, () => {
  const a = KPredict.horaryForEvent(ask(n, when, place), q).answer;
  assert.equal(/^Yes/.test(a), yes, a);
});
test("for a child, a retrograde sub lord on the cusp denies", () => {
  const r = KPredict.horary(ask(149, [2020, 5, 29, 10, 28, 20]), 11, [2, 5, 11], { deny: [1, 4, 10], noRetro: true });
  assert.equal(r.csl, "Venus"); assert.equal(r.outcome, "No");
});
test("the yes/no test needs the number's lords among the ruling planets", () => {
  const c = ask(149, [2021, 7, 9, 10, 36, 6]);
  assert.equal(KCLASS.gulbarga(c.cusps[0], c.moment).answer, "No");
});

const at = ([y, mo, d, h, mi, s], [la, lo] = RANCHI) => KP.buildChart({ year: y, month: mo, day: d, hour: h, minute: mi, second: s || 0, tz: 5.5, lat: la, lon: lo });
test("the day lord changes at sunrise, not at midnight", () => {
  assert.equal(KCLASS.dayLord(at([2021, 5, 16, 12, 22])), "Sun");       // a Sunday
  assert.equal(KCLASS.dayLord(at([2021, 5, 16, 1, 0])), "Saturn");      // before its sunrise
  assert.equal(KCLASS.dayLord(at([2021, 5, 16, 3, 0], [51.5, 0])), "Saturn");
});
test("ruling planets in order, with nodes, reserves and the retrograde rule", () => {
  const r = KCLASS.rulingPlanets(at([2020, 8, 29, 12, 6, 18]));         // printed: Saturn, Mars, Venus, Jupiter/Ketu, Saturn; Venus set aside
  assert.deepEqual(arr(r.filter(x => !x.reserve && !x.rejected).map(x => x.planet)), ["Saturn", "Mars", "Ketu", "Jupiter"]);
  assert.equal(r[0].times, 2); assert.ok(r.find(x => x.planet === "Venus").rejected);
});
// The lesson's own pick, [moment of judgement, place] -> [day searched, from, minutes, minute picked], must lead the list.
const PICKS = [["guest arrives 14:21", [2020, 8, 29, 12, 6, 18], RANCHI, [2020, 8, 29, 12, 33], 150, 107, RANCHI],
  ["parcel at 9:41", [2021, 4, 12, 12, 52, 8], RANCHI, [2021, 4, 13, 9, 0], 180, 41, RANCHI],
  ["birth at 9:34", [1995, 1, 3, 21, 30, 0], MORADABAD, [1952, 12, 17, 9, 15], 57, 19, [28.61, 77.2]]];
for (const [name, judged, jp, [y, mo, d, h, mi], span, pick, place] of PICKS) test(`ruling planets pick the lesson's time: ${name}`, () => {
  const rps = KCLASS.rulingPlanets(at(judged, jp)), all = [];
  for (let t = 0; t <= span * 60; t += 10) { const u = new Date(Date.UTC(y, mo - 1, d, h, mi, t));
    all.push([t, KCLASS.fitChain(rps, KBTR.ascendantChain({ y, mo, d, h: u.getUTCHours(), mi: u.getUTCMinutes(), s: u.getUTCSeconds(), tz: 5.5, lat: place[0], lon: place[1] })).score]); }
  const top = Math.max(...all.map(a => a[1]));
  assert.ok(all.some(a => a[1] === top && Math.abs(a[0] - pick * 60) <= 75), "best fit at minute " + (all.find(a => a[1] === top)[0] / 60).toFixed(1));
});
test("birth date not known: the year, then the date within the days the family remembers", () => {
  const judge = { y: 2021, mo: 8, d: 10, h: 9, mi: 39, s: 0, tz: 5.5, lat: 23.35, lon: 85.33 };
  const wide = KBTR.findBirthDate(judge, { from: 1965, to: 1966, months: [9, 10], tz: 5.5, max: 4 });
  for (const w of wide.windows) assert.equal(new Date(w.start).getUTCFullYear(), 1966);
  // the family remembered the days just after 14 October; the lesson's answer is 18 October, 3 in the morning
  const r = KBTR.findBirthDate(judge, { from: 1966, to: 1966, months: [10], first: 15, last: 19, tz: 5.5 });
  const born = Date.UTC(1966, 9, 18, 3, 0) - 5.5 * 3600000;
  for (let h = 0; h < 24; h += 3) assert.ok(KBTR.findBirthDate(Object.assign({}, judge, { y: 2027, mo: 1, d: 1, h }), { from: 1984, to: 1984, months: [3], tz: 5.5 }).windows.length, "never empty");
  assert.ok(r.windows[0].start <= born && born < r.windows[0].end, new Date(r.windows[0].start).toISOString());
});
test("a question about a relative is read from that person's house", () => {
  const c = ask(213, [2021, 1, 8, 14, 0, 0]), t = KCLASS.rotate(c, 11);              // about an elder brother
  assert.equal(t.cusps[0].longitude, c.cusps[10].longitude); assert.equal(t.cusps[6].longitude, c.cusps[4].longitude);
  for (const p of KP.PLANETS) { assert.equal(t.planets[p].house, (c.planets[p].house - 11 + 12) % 12 + 1);
    assert.equal(ctx.houseOfJS(c.planets[p].longitude, arr(t.cusps.map(x => x.longitude))), t.planets[p].house); }
  assert.equal(KCLASS.rotate(c, 1), c);
});
test("the time search looks at the whole range before it cuts the list", () => {
  const r = KTIME.predictEvent({ judge: { y: 2021, mo: 5, d: 14, h: 8, mi: 55, s: 0, tz: 5.5, lat: 23.35, lon: 85.33 }, tz: 5.5, lat: 23.35, lon: 85.33,
    start: { y: 2021, mo: 5, d: 14 }, end: { y: 2021, mo: 6, d: 14 }, maxCandidates: 5 });
  assert.equal(r.candidates.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(r.candidates[i - 1].fit >= r.candidates[i].fit);
});
test("within the lesson's period the two strongest ruling planets name the wedding day", () => {
  const c = ask(165, [2004, 4, 24, 10, 56, 43], PORT_BLAIR), rps = arr(KCLASS.rulingPlanets(c.moment)).filter(r => !r.rejected && !r.reserve).map(r => r.planet);
  const d = KCLASS.days(c, { give: [2, 5, 7, 8, 11], deny: [1, 4, 6, 10, 12], need: [7], from: new Date("2004-04-24"), to: new Date("2005-04-24"), rps });
  const q = arr(d.ranked).find(y => arr(y.lords).slice(0, 3).join() === "Mars,Ketu,Jupiter");
  assert.equal(arr(q.lords).slice(3).join(), "Saturn,Moon");
  assert.ok(Math.abs(q.start - new Date("2004-07-02")) < 1.5 * 86400000, q.start.toISOString());
});
test("the day a retrograde planet turns direct", () => {
  for (const [p, from, day] of [["Mercury", "2025-07-20", "2025-08-11"], ["Jupiter", "2004-04-24", "2004-05-05"], ["Saturn", "2025-07-14", "2025-11-28"]])
    assert.equal(KP.turnsDirect(p, +new Date(from)).toISOString().slice(0, 10), day);
});
test("retrogression in a question: one planet held back is a wait or 'not now', both is no; a birth chart ignores it", () => {
  const give = [2, 5, 7, 8, 11], deny = [1, 4, 6, 10, 12], nodes = ["Rahu", "Ketu"], now = [2004, 4, 24, 10, 56, 43];
  // the first number whose 7th sub lord and its star lord are two planets, neither a node, and which promises marriage
  const clear = c => { const s = c.cusps[6].sub_lord, star = c.planets[s].star_lord; c.planets[s].retrograde = c.planets[star].retrograde = false; return s !== star && !nodes.includes(s) && !nodes.includes(star) && /^Yes/.test(KCLASS.horary(c, 7, give, deny).outcome); };
  let n = 1; while (!clear(ask(n, now, PORT_BLAIR))) n++;
  const c = ask(n, now, PORT_BLAIR), s = c.cusps[6].sub_lord, star = c.planets[s].star_lord;
  const set = (a, b) => { c.planets[s].retrograde = a; c.planets[star].retrograde = b; return KCLASS.horary(c, 7, give, deny).outcome; };
  assert.match(set(false, false), /^Yes/); assert.equal(KCLASS.freeFrom(c, s), null);
  assert.equal(set(false, true), "Not now"); assert.equal(set(true, true), "No"); assert.equal(set(true, false), "Yes, but only after a wait");
});
test("in a question a lord under a retrograde planet gives nothing until it is free", () => {
  const c = ask(165, [2004, 4, 24, 10, 56, 43], PORT_BLAIR), held = ["Sun", "Moon", "Mars", "Mercury", "Venus", "Saturn", "Rahu", "Ketu", "Jupiter"].filter(p => KCLASS.freeFrom(c, p));
  assert.ok(held.length > 0);
  const o = { give: [2, 5, 7, 8, 11], deny: [1, 4, 6, 10, 12], need: [7], from: new Date("2004-04-24"), to: new Date("2005-04-24") };
  const ranked = arr(KCLASS.periods(c, o).ranked);
  ranked.forEach(q => [q.lords[1], q.lords[2]].filter(p => held.includes(p)).forEach(p => assert.ok(q.start >= KCLASS.freeFrom(c, p), q.lords.join())));
  const birth = Object.assign({}, c, { moment: null });
  assert.ok(arr(KCLASS.periods(birth, o).ranked).length >= ranked.length);
});
test("birth time by the facts of life: opposite facts never hold together, and the spans cover the window", () => {
  const birth = { y: 1985, mo: 8, d: 20, h: 14, mi: 30, s: 0, tz: 5.5, lat: 19.0761, lon: 72.8777 };
  for (const [yes, no] of [["Has children", "Wanted children, none came"], ["Owns a house or land", "Tried, but never got a house"], ["Married once, and it lasted", "Never married"]]) {
    const r = KBTR.rectifyByFacts(birth, 15, [yes, no]);
    assert.equal(arr(r.spans).reduce((n, s) => n + s.steps, 0), 61);
    assert.ok(arr(r.spans).every(s => s.agree <= 1)); assert.equal(r.share, 0);
  }
  const one = KBTR.rectifyByFacts(birth, 15, ["Has children"]), best = arr(one.spans)[0];
  assert.equal(best.agree, 1); assert.ok(one.share > 0 && one.share < 1);
});
test("a contest compares the two sides, and turning the chart swaps them", () => {
  const Q = "Winning a match, election or contest", c = ask(248, [2024, 7, 21, 20, 0, 0], [28.61, 77.2]);
  const a = KPredict.horaryForEvent(c, Q), b = KPredict.horaryForEvent(KCLASS.rotate(c, 7), Q);
  assert.equal(a.answer, "The side asked about is better supported");
  assert.deepEqual(arr(a.totals), arr(b.totals).reverse());
});
test("money owed: an untenanted 6th sub lord brings part of it back (class example, horary 211)", () => {
  const r = KPredict.horaryForEvent(ask(211, [2025, 6, 24, 21, 55, 0], [22.57, 88.36]), "Recovery of money owed to you");
  assert.equal(r.csl, "Saturn");
  assert.equal(r.outcome, "Yes, with delay or obstacles");
  assert.ok(r.reasons.some(t => /part of the money/.test(t)) && r.reasons.some(t => /slowly/.test(t)));
});
test("an event due the same day is timed by the Lagna alone (class example: a guest due at about 14:20)", () => {
  const day = { y: 2020, mo: 8, d: 29 }, place = { tz: 5.5, lat: 23.35, lon: 85.33 };
  const r = KTIME.predictEvent(Object.assign({ judge: Object.assign({ h: 12, mi: 6, s: 18 }, day, place), start: day, end: day, maxCandidates: 200 }, place));
  assert.equal(r.same_day, true);
  assert.ok(r.candidates.every(c => c.from >= "2020-08-29 12:06"));
  assert.ok(r.candidates.some(c => c.lagna_sign === "Sagittarius" && c.lagna_star === "Ketu" && c.lagna_sub === "Saturn" && /14:(1|2)/.test(c.from)));
});
test("in a horary question a mixed cusp sub lord is settled by its own sub lord; in a birth chart that is only a warning", () => {
  let seen = 0;
  for (let n = 1; n <= 249; n += 2) {
    const c = ask(n, [2026, 3, 3, 11, 0, 0], [23.35, 85.33]), natal = Object.assign({}, c, { number: undefined });
    const q = KCLASS.judgeCusp(c, 4, [4, 11, 12], [3, 5, 10]), b = KCLASS.judgeCusp(natal, 4, [4, 11, 12], [3, 5, 10]);
    if (q.last_word) { seen++; assert.equal(q.grade, 1); assert.ok(q.reasons.some(t => /last word/.test(t))); }
    else assert.equal(q.grade, b.grade);
  }
  assert.ok(seen > 5);
});
test("the 11th never stands against a wish, and the class transfer example (horary 164) is not refused", () => {
  const c = ask(164, [2025, 7, 14, 18, 0, 0], [23.35, 85.33]);
  assert.deepEqual([3, 11, 12].map(h => c.cusps[h - 1].sub_lord), ["Saturn", "Venus", "Moon"]);
  assert.match(KPredict.horaryForEvent(c, "Job transfer").outcome, /^Yes/);
  for (const q of ["Foreign travel", "Foreign job / abroad", "Job transfer", "Engagement", "Higher education"])
    assert.ok(!arr(KPredict.horaryForEvent(c, q).deny).includes(11), q);
});
test("tomorrow's courier, within working hours (class example: came at 9:42)", () => {
  const day = { y: 2021, mo: 4, d: 13 }, place = { tz: 5.5, lat: 23.35, lon: 85.33 };
  const r = KTIME.predictEvent(Object.assign({ judge: Object.assign({ y: 2021, mo: 4, d: 12, h: 12, mi: 52, s: 0 }, place), start: day, end: day, notBefore: [9, 0], notAfter: [12, 0] }, place));
  assert.ok(r.candidates.length <= 8 && r.candidates.every(c => c.from >= "2021-04-13 09:00" && c.to <= "2021-04-13 12:01"));
  const best = arr(r.candidates).sort((a, b) => b.fit - a.fit)[0];
  assert.match(best.from, /09:41/);
  assert.deepEqual([best.lagna_sign, best.lagna_star, best.lagna_sub, best.lagna_subsub], ["Gemini", "Mars", "Moon", "Ketu"]);
});
test("no reading breaks: every prediction, event and question on a natal and a horary chart", () => {
  const n = at([1990, 6, 15, 8, 30]), h = ask(100, [2024, 3, 3, 10, 0, 0]);
  for (const c of [n, h]) for (const r of [KPredict.marriage(c), KPredict.progeny(c), KPredict.progeny(c, 1, true), KPredict.profession(c), KPredict.health(c),
    KPredict.longevity(c), KPredict.property(c), KPredict.property(c, "sale"), ...arr(KPredict.listEvents()).map(e => KPredict.analyseEvent(c, e))])
    assert.doesNotMatch(JSON.stringify(r), /undefined|NaN/);
  for (const q of KPredict.horaryEventsList()) assert.ok(KPredict.horaryForEvent(h, q).answer, q);
  const p = KCLASS.periods(n, { give: [2, 7, 11], deny: [1, 6, 10], need: [7], from: new Date("2015-01-01"), to: new Date("2020-01-01") });
  assert.ok(p.total > 0 && p.possible <= p.total);
});
