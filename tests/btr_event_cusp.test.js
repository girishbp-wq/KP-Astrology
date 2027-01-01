// Birth time correction with known events: the cusp test must run.
// KBTR.rectifyWithEvents scores two things per event: whether the running dasha lords signify the event's houses, and
// whether the sub-lord of the event's cusp does. The second is the one that changes within minutes of birth time. The
// page used to leave out the cusp, so the second test never ran on the site. These tests go through the page's own
// functions (addBtrEvent, runBTR), not only through KBTR. The birth data is made up.
// Run: node --test tests/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const BLOCKS = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

// Just enough of a page for the UI block: every id gives one element that remembers what is put in it.
function page() {
  const els = new Map();
  const make = () => ({ value: "", innerHTML: "", textContent: "", checked: false, style: {}, dataset: {}, options: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    appendChild(o) { this.options.push(o); }, addEventListener() {}, setAttribute() {}, insertAdjacentElement() {}, querySelectorAll() { return []; }, querySelector() { return null; } });
  const document = { getElementById(id) { if (!els.has(id)) els.set(id, make()); return els.get(id); },
    createElement: make, addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; }, body: make() };
  const alerts = [];
  const ctx = vm.createContext({ console, Date, Math, Intl, JSON, Promise, encodeURIComponent, setTimeout, clearTimeout, AbortController, document, alert: m => alerts.push(m) });
  ctx.window = ctx; ctx.self = ctx;
  BLOCKS.forEach((b, i) => vm.runInContext(b, ctx, { filename: "block" + i }));
  const set = o => Object.entries(o).forEach(([id, v]) => { document.getElementById(id).value = v; });
  set({ bdate: "1990-06-15", btime: "12:00", blat: "28.65", blon: "77.23", btz: "5.5", bscn: "minutes",
    ajdate: "2024-03-01", ajtime: "10:00", alat: "28.65", alon: "77.23", atz: "5.5" });
  return { ctx, set, html: id => document.getElementById(id).innerHTML, run: code => vm.runInContext(code, ctx),
    add(type, date) { set({ bevType: type, bevDate: date }); ctx.addBtrEvent(); } };
}
const plain = x => JSON.parse(JSON.stringify(x));

test("every event offered on the birth time page carries a cusp, the one the Horary tab judges that event by", () => {
  const p = page(), types = Object.keys(p.ctx.KBTR.EVENT_CATALOG), horary = p.ctx.KPredict.HORARY_EVENTS;
  types.forEach(t => p.add(t, "2015-02-10"));
  const events = plain(p.run("BTR_EVENTS"));
  assert.equal(events.length, types.length);
  const notInHorary = [];
  for (const e of events) {
    if (!horary[e.label]) { notInHorary.push(e.label); assert.ok(Number.isInteger(e.cusp) && e.cusp >= 1 && e.cusp <= 12, `${e.label}: cusp ${e.cusp}`); }
    else assert.equal(e.cusp, horary[e.label][0], e.label);
  }
  assert.deepEqual(notInHorary, ["Litigation / court"]);
  const litigation = p.ctx.KP_GROUPINGS.find(g => g.event === "Success in Litigation").primary_cusp;
  assert.equal(events.find(e => e.label === "Litigation / court").cusp, litigation);
});

test("running the page ranks the times with the cusp test included", () => {
  const p = page(); let call, result; const real = p.ctx.KBTR.rectifyWithEvents;
  p.ctx.KBTR.rectifyWithEvents = (...a) => { call = a; return result = real(...a); };
  p.add("Marriage", "2015-02-10"); p.add("Child birth", "2017-08-21");
  p.ctx.runBTR();
  const [birth, judge, win, events, step, eventWeight] = call;
  const houses = { Marriage: [2, 7, 11], "Child birth": [2, 5, 11] }, cusp = { Marriage: 7, "Child birth": 5 };
  const lords = new Set();
  for (const c of result.candidates) {                            // work every candidate's cusp test out again from the chart for that minute
    const t = new Date(Date.UTC(1990, 5, 15, 12, 0, 0) + c.offset * 1000);
    const chart = p.ctx.KP.buildChart({ year: 1990, month: 6, day: 15, hour: t.getUTCHours(), minute: t.getUTCMinutes(), second: t.getUTCSeconds(), tz: 5.5, lat: 28.65, lon: 77.23 });
    for (const d of c.event_detail) {
      const lord = chart.cusps[cusp[d.label] - 1].sub_lord, signifies = p.ctx.KP.sigHouses(chart, lord);
      assert.equal(d.csl, lord, `${d.label} at ${c.time}`);
      assert.deepEqual(plain(d.csl_hits), houses[d.label].filter(h => signifies.has(h)), `${d.label} at ${c.time}`);
      if (d.label === "Marriage") lords.add(lord);
    }
  }
  assert.ok(lords.size >= 3, "the 7th cusp sub-lord changes several times in half an hour");
  const without = real(birth, judge, win, events.map(({ cusp: _, ...e }) => e), step, eventWeight);
  const order = r => r.candidates.map(c => c.time).join();
  assert.notEqual(order(result), order(without), "the cusp test changes the ranking");
});

test("the result page shows each event's cusp sub-lord, and counts cusps apart from dashas", () => {
  const p = page(); let result; const real = p.ctx.KBTR.rectifyWithEvents;
  p.ctx.KBTR.rectifyWithEvents = (...a) => result = real(...a);
  p.add("Marriage", "2015-02-10"); p.add("Child birth", "2017-08-21"); p.add("Litigation / court", "2019-03-05"); p.ctx.runBTR();
  const view = p.html("view"), cusps = [7, 5, 6];
  result.best.event_detail.forEach((d, i) =>
    assert.ok(view.includes(`cusp ${cusps[i]} sub-lord ${d.csl} signifies ${d.csl_hits.join(",") || "none of them"}`), `${d.label}: ${view.slice(0, 900)}`));
  const [head, ...rows] = [...view.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m => [...m[1].matchAll(/<t[hd]>(.*?)<\/t[hd]>/gs)].map(x => x[1]));
  const ev = head.indexOf("Events"), cu = head.indexOf("Cusps");
  assert.ok(ev > 0 && cu > 0 && rows.length === 16, head.join());
  const top = result.candidates.slice(0, rows.length);
  assert.ok(top.some(c => c.events_explained !== c.cuspal_promise), "the two counts must differ somewhere, or mixing them up would go unseen");
  rows.forEach((r, i) => assert.deepEqual([r[ev], r[cu]], [`${top[i].events_explained}/3`, `${top[i].cuspal_promise}/3`], top[i].time));
});
