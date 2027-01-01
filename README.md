# KP-Astrology
KP Astrology Tool 
# KP Astrology Tool — Krishnamurti Paddhati

A working KP astrology engine built from the KSK / Rajiv Nath lessons supplied in
the knowledge base. It computes complete KP charts and applies the documented
prediction rules. Two front-ends share one set of logic:

- **`KP_Astrology.html`** — a single, self-contained web app. Double-click to open
  in any browser; no install, works offline. All astronomy and KP logic are
  embedded.
- **`kp_engine/` + `kp_cli.py`** — a Python package and command-line tool, backed
  by Swiss Ephemeris, with a validation test suite.

The Python engine (Swiss Ephemeris) and the browser engine (astronomy-engine)
were cross-checked: for a full sample chart they produce **identical** signs,
houses, star-lords, sub-lords and all twelve cuspal sub-lords; longitudes agree
to ~10 arc-seconds.

## Chart diagrams

The **Diagram** tab renders the rasi chart in both traditional styles as crisp
SVG: **South Indian** (fixed-sign 4x4 square with the Ascendant marked "La") and
**North Indian** (diamond, house 1 = Lagna at top-centre, each house showing its
sign number). Planets are placed by sign; retrograde planets are marked `*`.
Works for natal and horary charts alike.

## What it computes

- Planetary positions in the KP ayanamsa as True Astrology Pro gives it, with retrograde flags.
- Nakshatra / **star-lord / sub-lord / sub-sub-lord** for every planet and cusp
  (the 249-sub *Sub Lord Theory*).
- Placidus house cusps and the **Cuspal Sub Lord (CSL)** for each house.
- The 4-level **Table of Significators** (A = star of occupant, B = occupant,
  C = star of owner, D = owner) and the strongest-significator fallback rule.
- **Vimshottari Dasha** — Mahadasha / Antardasha / Pratyantar with correct birth
  balance from the Moon.
- **Ruling Planets** (Asc star-lord, Asc rasi-lord, Moon star-lord, Moon
  rasi-lord, day-lord, plus nodes), with the retrograde-star rejection rule.
- **KP Horary (1–249)** — casts a chart from the querent's number with the
  ascendant fixed to that sub, cusps solved for the place of judgement. You pick
  the **question** from a dropdown of 41 questions drawn from the KP chapters —
  grouped as Longevity; Marriage & married life (marriage, engagement, love
  marriage, second marriage, divorce/separation); Progeny (child birth,
  pregnancy, second/third child); Profession & education (new job, change of
  job, transfer, foreign job, promotion, job loss, retirement, business, higher
  education); Health & disease (illness, recovery, hospitalization, surgery,
  accident, deaths of father/mother/spouse); Property & 4th house (purchase,
  sale, vehicle, loan); and other day-to-day questions (foreign travel, passport,
  litigation, lost article, winning in love). The tool maps the question to its
  primary cusp and fructification houses, then answers Yes / Delayed / No from
  the number-chart. Adverse questions are phrased "indicated / not indicated",
  and **Longevity** is judged by the dedicated longevity method (life-giving vs
  maraka/badhak houses) returning short / middle / full-life.
- **Birth Time Rectification (BTR)** — Ruling Planets method (see below).
- **Transit event timing** — pins the date and time of an event from the
  Ruling Planets (see below).
- **Rule-based readings** encoded from the write-ups: Marriage, Progeny,
  Profession, Health & Disease, Longevity, Property, Education, Horary judgement,
  plus 110 documented **house-grouping events** (from the supplied spreadsheet).

## The class rules (`KCLASS` in `index.html`)

The page weighs what each planet signifies as the lessons do, instead of pooling all houses:

- **Strong and weak.** Level A is strong. B is strong if no planet is in the occupant's star, C if the
  house is empty, D if the house is empty and no planet is in the owner's star. A planet with no other
  planet in its star (untenanted) also strongly gives every cusp it is sub lord of; so do two planets
  that have exchanged stars, if no third planet is in either star. Rahu and Ketu act for
  a planet within 3°20' and for their sign lord.
- **The sub lord decides.** Each cusp is graded *promised*, *promised with delay or obstacles*,
  *doubtful* or *not promised*, and the page shows the houses for and against.
- **Ruling Planets** come in order of strength, with reserves. The day lord runs from sunrise to sunrise.
- **Horary** is judged in steps: does the Moon reflect the question, is the sub lord retrograde or in the
  star of a retrograde planet, then the cusp, the 11th and the 1st. The Ruling Planets are those of the
  moment of the question. The ascendant is the **start** of the number's sub (it used to be the end).
- **Retrogression counts in a question only.** The cusp's sub lord retrograde: wait. Its star lord retrograde:
  not now. Both: no. The page gives the day the planet turns direct. A birth chart ignores retrogression.
- **A question about a relative** turns the chart so that the relative's house becomes the 1st.
- **Marriage** also reads the wish to marry from the 11th; a second marriage is read from the 2nd.
- **Rectification and timing** rank by how well the lords follow the Ruling Planets in order of strength,
  each used once.
- **Facts of life** (BTR): lists the times whose 7th, 5th and 4th cusps agree with marriage, children and a
  house, with the share of the window that agrees. One fact alone fitted 30% to 70% of the day in a sample chart.
- **Birth date not known** (BTR): the year by Jupiter, the month by the Sun and the date by the Moon, each in
  signs and stars ruled by Ruling Planets. It gives candidates to check, not one certain date.
- **When** tab: the dasa periods that fit an event, with the share of the searched time they cover. On 18
  dated events from the lessons the periods held 16, but about 13 would be expected by chance, so a
  matching period is weak evidence by itself. A bhukti lord that both gives and denies ranks lower unless
  it is a Ruling Planet. The likeliest day within a period was right in one of two lesson examples.
  A marriage period must cover both the 2nd and the 7th.
- **The last word (horary).** If a cusp's sub lord gives both sides and its own sub lord leans against the event,
  the answer is *doubtful*. A birth chart keeps its grade and shows a warning instead: applied there, the strict
  rule did no better than chance on the lessons' dated events.
- **The 11th is the wish.** It is never counted against something the person wants.
- **More horary questions:** inheritance, recovery of money owed, and winning a match, election or contest (this one
  agreed with one lesson example and not with the other, and is not for betting). The page also shows how many of
  the 249 numbers would give the same answer at that moment.
- **Timing within one day** follows only the Lagna from the moment of asking, with all four of its lords Ruling
  Planets; reserves are tried if nothing is found. "Not before" and "Not after" limit it to sensible hours. Often
  several times fit.
- **Readings for cusps 1 to 4** (Cusps tab) and the **KP script of each planet** (Significators tab) in plain words.
- **Job or business** compares the 6th and 7th cusps after the 10th. **Longevity** counts 5, 9 and 11 among the
  life-giving houses. Moon and Saturn running together are marked as delay.
- **Remedies** tab (birth charts): the planets to appease for the Ascendant (those whose moolatrikona sign is in the
  6th, 8th or 12th, and the nodes) with simple acts of service. It is Vedic custom, not KP, and the page says so.
- **Left out on purpose:** the lessons' examples of infant death, any date of death, and the sex of a child.

`tests/class_rules.test.js` checks the page against the lessons' worked examples. The examples show that
the page follows the lessons; they do not measure how often the rules come true.

## Validation against the documents

`tests/test_validation.py` checks the engine against the concrete examples printed
in the lessons:

| Check | Source in the docs | Result |
|---|---|---|
| Ashwini 9-sub boundaries (0:00→0:46:40 Ketu … 11:26:40→13:20 Mercury) | "THE SUB LORD THEORY" | exact |
| Ketu sub span = 13°20′/120 × 7 = 0°46′40″ | same | exact |
| 249 subs total | same | 249 |
| Rahu at 5° Aries → Ketu star / **Mars** sub | same | matches |
| Cusp at 12° Aries → Ketu star / **Mercury** sub | same | matches |
| Venus MD → Moon AD = 1y 8m; Venus → Sun = 1y | "HOW TO CALCULATE ANTARDASA" | exact |
| Venus / Moon / Moon Pratyantar = 1m 20d | same | exact |
| Significator A→B→C→D fallback | "Golden Rules of KP" | matches |
| Vimshottari years total 120 | Lesson 1 | matches |

**Full worked horoscopes** — the lesson images include complete solved charts,
now used as end-to-end tests against published KP-software output:

- `tests/test_casestudy_patna1956.py` — *DOB 25.8.1956, 11:55, Patna* (the "no
  marriage / no job / no education" case). The engine reproduces **all 9 planets'
  sign + star-lord + sub-lord and all 12 Placidus cusps' sign + star-lord +
  cuspal-sub-lord exactly**, degrees within a few arc-minutes.
- `tests/test_casestudy_btr_1952.py` — the BTR **rectified horoscope** *17.12.1952,
  9:34:03, New Delhi* (True Astrology Pro). The rectified Lagna's rasi/star/sub
  (**Capricorn / Sun / Ketu** — the BTR-critical values) and every planet's sign
  and degree match. A ~5 arc-minute ascendant-degree residual vs that older
  program shifts only the 4th-level sub-sub and is within cross-software tolerance.

Run: `pip install -r requirements.txt && python -m pytest tests/ -v` → 39 passed
(sub-lords, dashas, significators, the Patna and BTR case studies, DMS parsing,
BTR, BTR event-matching, event-timing, horary-by-question).

### The browser build against KP Reader No. II

`node --test tests/*.test.js` also checks `index.html` against facts read from
*KP Reader No. II – Fundamental Principles of Astrology* (K.S. Krishnamurti, on
archive.org). The facts are in `tests/data/kp_reader2_facts.json`, each with a short
verbatim quote and the line it starts on in archive.org's OCR text.

| Checked | Result |
|---|---|
| the 27 stars under their nine lords (the book states it twice, in the Rahu and the Ketu chapters) | all agree |
| the ruler of each of the 12 signs | all agree |
| movable / fixed / common signs; the barren signs | agree |
| 22 house-lord statements (e.g. Libra ascendant: 2 and 7 ruled by Mars, 11 by Sun) | all agree |
| longevity: houses 1, 3, 8 life-giving; 2, 7 maraka; badhaka 11 / 9 / 7 for movable / fixed / common | agree |
| a planet at Taurus 26°36′ is in Venus's sign, Mars's star Mrigashira, Jupiter's sub | agrees |
| the vernal equinox lies at Nirayana Pisces 6°44′ "now" | the engine's ayanamsa gives that in 1962–65, when the book's own examples are dated; a coarse check (whole minutes) |

The reader prints no Vimshottari years, no 249-row table, no ayanamsa table and no
complete birth chart, so none of those can be checked against it. The sub-lord table
is checked instead against the Vimshottari proportions, worked out in whole
arc-seconds: 249 rows, and every star-sub span's lords and edges.

One sentence in the reader does not agree with the proportions: it gives Venus as the
sub at the equinox point (Pisces 6°44′, Uttara Bhadrapada), where they give Mercury
(Venus's sub there starts at Pisces 8°06′40″). The engine follows the proportions; the
sentence is kept in the facts file as `sub_statement`. The text was read from the OCR
only, not the page images; the OCR drops degree signs ("6 44'").

### The dasha running at birth

`tests/dasha_birth_period.test.js` checks the Vimshottari timeline in the Mahadasha that is
only partly left at birth. It used to stop at the Antardasha there, so a date in the first
years of life had a two-lord chain where every later date has three, and the site's "do all
running lords signify the event" rules asked one question fewer. It now builds the
Pratyantar too, clipping the first period at each level to start at birth. The tests compare
the lords with a separate first-principles Vimshottari calculation, check that the periods
at each level follow one another without a gap, and check that at birth the three running
lords are the Moon's star, sub and sub-sub lords (left out: a Moon within 1″ of a sub-sub
boundary, where the chart table rounds boundaries down to whole arc-seconds and the timeline
does not).

## Astrologer location & Ruling Planets

Ruling Planets are, per KP, taken for the moment **and place of judgement** —
i.e. where the astrologer sits. A single **Astrologer's location & moment of
judgement** panel is now shown and editable in **every tab** (Natal, Horary,
BTR, Timing), defaulting to **Sunbury-on-Thames, UK** (51:24:24 N / 0:25:02 W,
tz 0 / +1 in BST) and "now". Change it and the ascendant — and therefore the
Ruling Planets — recompute from that place and moment. Every time input accepts
**seconds** (HH:MM:SS).

**Natal birth-time check.** Because the Ruling Planets also verify a given birth
time, the natal **Ruling Planets** tab now shows a *Birth-time check*: it takes
the RPs at the astrologer's place and moment and tests whether the birth chart's
Lagna lords (rasi / star / **sub** / sub-sub) and the Moon's lords appear among
them. A correct time should have the Lagna sub-lord and star-lord among the RPs;
if they don't, the tool flags the time as questionable and points to the BTR tab.

## Learning from feedback (self-improvement)

The **Learn** tab turns the tool into something that improves with use. After you
analyse a chart, a *"Record what actually happened"* panel appears under the
Predictions and Horary answers: pick the event, mark whether it happened (and
when), and save. Everything is stored **in your own browser** (with JSON
export/import so it is portable and backed up — nothing is sent anywhere).

From that feedback the Learn dashboard shows:

- **Accuracy by topic** — how often each event's prediction was right, and an
  overall hit-rate.
- **Calibrated confidence** — future predictions for a topic are annotated with
  your recorded accuracy for it (e.g. "your recorded accuracy: 78% / 9").
- **Learned supporting houses** — from your *happened* vs *did-not* cases the
  tool derives which houses actually predicted each event for you, shown next to
  the documented KP house-group. The documented rules are never overwritten;
  these are transparent, evidence-based refinements that grow with your data.

## Input formats

- **Time** accepts seconds: `HH:MM` or `HH:MM:SS`.
- **Latitude** accepts `D:M:S N/S` (e.g. `51:24:15 N`) or a decimal (`51.4042`).
- **Longitude** accepts `D:M:S E/W` (e.g. `0:25:5 W`) or a decimal (`-0.4181`).
  West and South are negative. The web app fills these automatically from the
  city picker.

## Places and timezones

Type a city or town in any place box (Natal, BTR, Timing, astrologer's location):

- **Built-in and saved places** are suggested as you type. A place you pick from the
  online search is saved in your browser automatically, so it works offline and
  without searching next time. If a place isn't found, enter its latitude and
  longitude by hand and use **Save this place** under the box; **Forget this saved
  place** removes one. Saved places live in this browser only.
- **Online search** (three or more letters) asks the free
  [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api), which is
  built on GeoNames data, for matching towns. It needs an internet connection and
  sends only the place name you typed; check Open-Meteo's terms of use if you
  publish the page commercially. Offline, or if the search fails, the built-in and
  saved places still work and the page says so.
- **The timezone follows the date.** Each place carries its timezone id (such as
  `Asia/Kolkata`), and the offset is worked out for the date and time on the form
  with the browser's own timezone database: London is +1 in July and 0 in January,
  Sydney +11 in January, and India was +6:30 in the summer of 1944. Type your own
  value in the Timezone box and it is left alone until you pick a place again. The
  Timing tab uses the offset on its "Search from" date for the whole window.
- Check the timezone of births from before about 1950 against the birth record: the
  database follows the official clock, and some cities kept their own local time.

## Using the Python CLI

```bash
# Full natal report (DMS coords + seconds)
python kp_cli.py --date 1985-08-20 --time 14:30:25 --tz 5.5 \
                 --lat "19:04:34 N" --lon "72:52:40 E" --place "Mumbai"

# One house-grouping event
python kp_cli.py --date 1985-08-20 --time 14:30 --tz 5.5 \
                 --lat 19.08 --lon 72.88 --event "Child Birth"

# Horary from a number 1..249 (judged now, at the given place)
# pick the question and it maps to the right cusp + houses:
python kp_cli.py horary --number 128 --tz 5.5 --lat "28:36:50 N" \
                 --lon "77:12:32 E" --question "Marriage"
# (or judge a raw cusp: --primary-cusp 7 --event-houses 2,5,7,11)

# Birth Time Rectification (Ruling Planets method)
python kp_cli.py btr --date 1985-08-20 --approx-time 14:30 --tz 5.5 \
                 --lat "19:04:34 N" --lon "72:52:40 E" --scenario minutes \
                 --judge-date 2026-07-07 --judge-time 10:00

# Print the 249-sub table for a sign
python kp_cli.py subs --sign Aries
```

## Birth Time Rectification (BTR)

The BTR module implements the KSK Ruling Planets method from the "WRITE UP ON
BTR" and "BTR TECHNIQUES FOR DIFFERENT CIRCUMSTANCES" write-ups:

1. Ruling Planets are taken for the moment and place of **judgement** (in
   strength order: Asc star-lord, Asc rasi-lord, Moon star-lord, Moon rasi-lord,
   day-lord, plus nodes; RPs sitting in the star of a retrograde planet are
   rejected).
2. The tool scans the plausible time window around the approximate birth time
   and ranks each candidate by how well the **Lagna chain**
   (rasi-lord / star-lord / sub-lord / sub-sub-lord) matches the Ruling Planets,
   weighting the finer levels (sub, sub-sub) more heavily since they change every
   few minutes.
3. Scenario presets set the scan window: off-by-minutes (±15m), ~1 hour (±45m),
   a few hours (±150m), AM/PM confusion (±360m). For **only-date-known**, it also
   lists the Moon's nakshatra spans across the day so you first fix the span whose
   star-lord is a Ruling Planet, then rectify the Lagna within it.

Available in the web app (the **BTR** tab) and via `kp_cli.py btr`. As the KSK
write-up stresses, corroborate the chosen time with real life events; BTR is not
for casually testing the method.

### Rectifying against known life events

The BTR tab also lets you add known events from a dropdown — Marriage, Child
birth, New job, Father's/Mother's death, Hospitalization, Accident, Surgery,
Property/Vehicle purchase, Education milestone, Foreign travel, Retirement and
more — each with its date. Every candidate birth time is then scored not only by
the Ruling-Planet Lagna chain but by how well **that chart's running Dasa
(Maha/Antar/Pratyantar) signifies each event's houses on its actual date**. The
suggested time is the one whose chart best explains your events. Death of a
relative is judged from the maraka houses counted from that person's house (2nd
and 7th from the 9th for the father, from the 4th for the mother, etc.).

From the CLI:

```bash
python kp_cli.py btr --date 1985-08-20 --approx-time 14:30 --tz 5.5 \
   --lat "19:04:34 N" --lon "72:52:40 E" --judge-date 2026-07-07 \
   --judge-time 10:00 \
   --events "Marriage:2012-02-15;Child birth:2014-11-20;New job / employment:2008-07-01"
```

The RP Lagna chain stays primary; the events confirm and refine it, and become
decisive over wider (hour / AM-PM) windows where the Dasa shifts more.

## Transit event timing

Implements "RULES FOR PREDICTING DAY TO DAY EVENTS". Only the Ruling Planets
obtaining at the moment of judgement are used, and the tool tracks two transits:

- **Date of the event** — the Moon's transit. A date qualifies when the Moon is
  simultaneously in a rasi, nakshatra and sub (optionally sub-sub) whose lords
  are all Ruling Planets. (The Moon itself need not be an RP; only its transit is
  tracked.)
- **Time of the event** — the Ascendant's transit. A moment qualifies when the
  Lagna's rasi-lord is a Ruling Planet and the Lagna is passing through a sub and
  sub-sub owned by Ruling Planets. This narrows the time to a few-minute window.

If birth details are supplied, each candidate is additionally gated by the
running **Dasa** (the Maha/Antar/Pratyantar lords must signify the event
houses). Available in the web app (the **Timing** tab) and via
`kp_cli.py timing`:

```bash
python kp_cli.py timing --start 2026-07-10 --end 2026-07-25 --tz 5.5 \
                 --lat "28:36:50 N" --lon "77:12:32 E" --event-houses 2,7,11 \
                 --judge-date 2026-07-07 --judge-time 10:00
# add --birth-date/--birth-time/--birth-lat/--birth-lon for Dasa gating
```

## Project layout

```
KP_Astrology.html          self-contained web app  (the main deliverable)
kp_cli.py                  command-line interface
kp_engine/
  constants.py             Vimshottari, nakshatras, sign lords, karakas
  subs.py                  249-sub Sub Lord Theory + longitude resolver
  ephemeris.py             Swiss Ephemeris wrapper (KP ayanamsa, Placidus)
  chart.py                 full chart assembly (planets, cusps, occupancy)
  significators.py         A/B/C/D Table of Significators
  dasha.py                 Vimshottari MD/AD/PD
  ruling_planets.py        Ruling Planets
  horary.py                KP 1–249 horary chart
  btr.py                   Birth Time Rectification (Ruling Planets method)
  timing.py                transit-based event timing (Moon date + Lagna time)
  geo.py                   DMS coordinate + time parsing
  predictions.py           encoded rule write-ups + 110 event groupings
  report.py                text report
  data/house_groupings.json   extracted from the supplied spreadsheet
tests/test_validation.py   document-example validation suite
tests/test_btr_geo.py      DMS parsing + BTR checks
webapp/                    web-app source parts (kp_web.js, kp_predict.js,
                           kp_btr.js, kp_timing.js, kp_learn.js, kp_charts.js,
                           kp_app.js) + build template
```

## Notes & honest limitations

- The browser build (`index.html`) works as **True Astrology Pro** does, so a chart
  can be checked against that program to the arc-second:
  - the ayanamsa is 22°22'15" at 1900.0, growing 50.2564" a year (23°25'11" in
    1975), not the Swiss Ephemeris Krishnamurti value, which runs about 24" behind;
  - the grahas are referred to the mean equinox of date, so the nutation in
    longitude (17" in 1975) comes off with the ayanamsa (the mean node already is);
  - the Lagna and the Placidus cusps are worked from the geocentric latitude (12°7'4"
    N is 12°2'21" N), which moved Kusuma's Lagna by 94"; the gap between the two
    latitudes grows towards 45° N.

  Together these decide where a graha or cusp falls near a sign, star or sub
  boundary. Check it with `node --test tests/*.test.js` (Kusuma, 22 Feb 1975, 16:30
  IST, Nanjangud, against True Astrology Pro 5.8.7.1). The Python `kp_engine`
  described in this README is not in this repository; if you keep a copy, it still
  uses the Swiss Ephemeris KP ayanamsa and will differ from the browser build by
  these amounts until its ayanamsa line (`ephemeris.py`) is changed too.
- Rahu uses the **mean node** (KP convention).
- The browser build uses the MIT-licensed *astronomy-engine* for positions; the
  Python build uses Swiss Ephemeris in Moshier mode (no data files needed). Both
  are accurate to a few arc-seconds — for professional casework you may plug in
  the full Swiss Ephemeris data files.
- The readings reproduce the documented KP logic as decision support. As the
  longevity write-up itself stresses, sensitive judgements need an accurate birth
  time and an astrologer's discretion.
```
