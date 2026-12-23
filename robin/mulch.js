// Tough Crowd: the rules. Compost, worms, mushrooms, money and one robin.
// No drawing or input here, so it can be tested in Node.
(function (root) {
  'use strict';

  const S = {
    WEEKS: 12, WEEK_SECONDS: 34,
    // Compost. Real units: kg, days, degrees C.
    K_MAX: 0.115,            // degradable carbon broken down per day, at best
    T_MIN: 5, T_OPT: 58, T_MAX: 80,
    HEAT_PER_C: 37.4,        // MJ per kg of carbon (2.67 kg O2 at 14 MJ/kg)
    UA: 3, UA_LOAD: 0.8,    // W/K lost from the sides, more for a bigger heap
    SLUMP_DAYS: 7,           // how fast a turned heap packs down again
    HEAP_MAX: 10,            // loads
    PASTEURISE: 55,          // the heap must be this hot to treat straw
    READY: 0.42,             // fraction of the degradable carbon gone
    // Worms
    DIG_WORMS: 5, WORM_RATE: 0.085,
    // Shed
    BEDS: 3, DRY_DAYS: 11,
    // Friendship
    STAGES: [0, 18, 38, 60, 82],
    WORKSHOP_DAYS: [15, 33, 51, 68], WORKSHOP_STAY: 11, WORKSHOP_FEE: 30,
  };
  const DAYS = S.WEEKS * 7;

  const LOADS = {           // C degradable, R resistant carbon, N nitrogen, W water (kg)
    browns: { C: 2.5, R: 1.8, N: 0.078, W: 3 },
    greens: { C: 2.6, R: 0.7, N: 0.22, W: 19 },
  };
  const SHROOMS = {
    oyster: { name: 'Oyster', cost: 8, compost: 0, first: 15, next: 8, value: [26, 16, 9] },
    chestnut: { name: 'Chestnut', cost: 5, compost: 1, first: 25, next: 8, value: [36, 27, 16] },
  };
  const SHOP = {
    mealworms: { name: 'Mealworms', cost: 15, friend: 0 },
    bath: { name: 'Bird bath', cost: 50, friend: 6 },
    stage: { name: 'Tiny stage', cost: 95, friend: 7 },
    box: { name: 'Nest box', cost: 160, friend: 10 },
  };
  const ANSWERS = {         // what each sort of answer earns from a rich hippy, and from the robin
    honest: { money: 12, friend: 1 },
    woo: { money: 30, friend: -2 },
    dry: { money: 6, friend: 3 },
  };

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- compost ----------
  const moisture = h => { const dry = (h.C + h.R) / 0.47; return dry + h.W > 0 ? h.W / (dry + h.W) : 0; };
  const cn = h => h.N > 0 ? (h.C + h.R) / h.N : 0;
  const done = h => h.Cin > 0 ? 1 - h.C / h.Cin : 0;

  // Cardinal temperature model (Rosso et al. 1993): 0 at T_MIN and T_MAX, 1 at T_OPT.
  function fTemp(T) {
    const { T_MIN: a, T_OPT: o, T_MAX: b } = S;
    if (T <= a || T >= b) return 0;
    const d = (o - a) * ((o - a) * (T - o) - (o - b) * (o + a - 2 * T));
    return clamp((T - b) * (T - a) ** 2 / d, 0, 1);
  }
  // Cool-weather microbes get a cold heap going before the heat-lovers take over.
  const fCool = T => 0.36 * clamp(T <= 32 ? (T + 6) / 38 : (52 - T) / 20, 0, 1);
  const fWater = m => m < 0.55 ? clamp((m - 0.2) / 0.3, 0, 1) : 1;      // too wet hurts through the air instead
  const fCN = r => r <= 32 ? 1 : 32 / r;

  function heapRate(h) {
    const o2 = airO2(h);
    return S.K_MAX * Math.max(fCool(h.T), fTemp(h.T)) * fWater(moisture(h)) * fCN(cn(h)) * o2 / (0.045 + o2);
  }
  // Oxygen in the pores: air gets in through open structure, and the microbes use it up.
  function airO2(h) {
    const free = clamp((0.76 - moisture(h)) / 0.18, 0.04, 1);
    const flow = h.open * free;
    return 0.21 * flow / (flow + 0.95 * h.burn + 1e-6);
  }

  function addLoad(w, kind) {
    const h = w.heap, l = LOADS[kind];
    if (w.stock[kind] < 1 || h.loads >= S.HEAP_MAX) return false;
    w.stock[kind]--;
    const before = h.loads;
    h.C += l.C; h.R += l.R; h.N += l.N; h.W += l.W; h.Cin += l.C; h.loads++;
    h.T = (h.T * before + ambient(w)) / (before + 1);
    if (kind === 'browns') h.open = Math.min(1, h.open + 0.12);
    return true;
  }
  function addWater(w) { if (!w.heap.loads) return false; w.heap.W += 9; return true; }
  function turnHeap(w) {
    const h = w.heap;
    if (!h.loads) return false;
    h.open = 1; h.T -= 0.22 * (h.T - ambient(w));
    return true;
  }
  const canFork = w => w.heap.loads >= 2 && done(w.heap) >= S.READY;
  function forkOver(w) {
    if (!canFork(w)) return 0;
    const h = w.heap, barrows = Math.max(1, Math.round(h.loads * 0.6));
    w.bay.compost += barrows; w.bay.worms += barrows;
    w.heap = emptyHeap(ambient(w));
    return barrows;
  }
  const emptyHeap = T => ({ C: 0, R: 0, N: 0, W: 0, Cin: 0, loads: 0, T, open: 0.6, burn: 0 });

  function stepHeap(w, days) {
    const h = w.heap, Ta = ambient(w);
    if (!h.loads) { h.T = Ta; return; }
    const k = heapRate(h), burnt = h.C * k * days;
    h.C -= burnt;
    h.burn = h.C * k;                                                   // kg C per day
    const dry = (h.C + h.R) / 0.47, cap = (dry * 1.3 + h.W * 4.18) / 1000;   // MJ/K
    const evap = Math.max(0, h.T - Ta) / 50 * 1.5;                      // kg water per day
    h.W = Math.max(0, h.W - evap * days);
    const loss = (S.UA + S.UA_LOAD * h.loads) * (h.T - Ta) * 0.0864 + evap * 2.45;              // MJ per day
    h.T = clamp(h.T + (burnt * S.HEAT_PER_C - loss * days) / cap, Ta, 78);
    h.open += (0.05 - h.open) * days / S.SLUMP_DAYS;
    if (cn(h) < 20) h.N *= 1 - 0.03 * days;                             // spare nitrogen leaves as ammonia
  }

  // ---------- the worm bay ----------
  const wormRoom = w => Math.min(40, 5 + 5 * w.bay.compost);
  const canDig = w => w.bay.worms >= S.DIG_WORMS + 1;
  function dig(w) { if (!canDig(w)) return false; w.bay.worms -= S.DIG_WORMS; w.digs++; return true; }

  // ---------- the shed ----------
  function whyNotSow(w, i, kind) {
    const k = SHROOMS[kind];
    if (w.beds[i]) return 'full';
    if (w.money < k.cost) return 'money';
    if (kind === 'oyster' && w.heap.T < S.PASTEURISE) return 'cold';
    if (w.bay.compost < k.compost) return 'compost';
    return '';
  }
  function sow(w, i, kind) {
    if (whyNotSow(w, i, kind)) return false;
    const k = SHROOMS[kind];
    w.money -= k.cost; w.bay.compost -= k.compost;
    w.beds[i] = { kind, flush: 0, grown: 0, over: 0 };
    return true;
  }
  const bedNeeds = b => b.flush ? SHROOMS[b.kind].next : SHROOMS[b.kind].first;
  const bedReady = b => !!b && b.grown >= bedNeeds(b);
  function bedValue(b) {     // prime for six days, then the caps go floppy
    const late = clamp((b.over - 6) / 7, 0, 1);
    return Math.round(SHROOMS[b.kind].value[b.flush] * (1 - 0.7 * late));
  }
  function pick(w, i) {
    const b = w.beds[i];
    if (!bedReady(b)) return 0;
    const v = bedValue(b);
    w.crate += v; w.picked++;
    if (b.flush + 1 >= SHROOMS[b.kind].value.length) w.beds[i] = null;
    else { b.flush++; b.grown = 0; b.over = 0; }
    return v;
  }
  function mist(w) { w.humid = Math.min(1, w.humid + 0.5); }
  function stepShed(w, days) {
    w.humid = Math.max(0, w.humid - days / S.DRY_DAYS);
    const f = 0.2 + 0.8 * clamp(w.humid / 0.4, 0, 1);
    for (const b of w.beds) {
      if (!b) continue;
      if (bedReady(b)) b.over += days; else b.grown += f * days;
    }
  }

  // ---------- money ----------
  function sell(w) { const v = w.crate; w.money += v; w.earned += v; w.crate = 0; return v; }
  function buy(w, id) {
    const s = SHOP[id];
    if (w.money < s.cost || (id === 'mealworms' ? w.treats > 0 : w.owned[id])) return false;
    w.money -= s.cost;
    if (id === 'mealworms') w.treats = 1; else { w.owned[id] = true; befriend(w, s.friend); }
    return true;
  }

  // ---------- the rich hippies ----------
  const guestsHere = w => w.guests === 'here';
  function startWorkshop(w) {
    if (!guestsHere(w)) return null;
    w.guests = 'teaching'; w.taught++;
    const steam = w.heap.T >= 45 ? 15 : 0;       // they do love a steaming heap
    const crate = Math.round(w.crate * 1.5);     // and "foraged" mushrooms
    w.crate = 0;
    const total = S.WORKSHOP_FEE + steam + crate;
    w.money += total; w.earned += total;
    return { fee: S.WORKSHOP_FEE, steam, crate };
  }
  function answer(w, kind) {
    const a = ANSWERS[kind];
    w.money += a.money; w.earned += a.money; befriend(w, a.friend);
    return a;
  }
  function endWorkshop(w) { w.guests = 'none'; }

  // ---------- the robin ----------
  function befriend(w, pts) { w.friend = clamp(w.friend + pts, 0, 100); }
  function stageOf(w) { let s = 0; S.STAGES.forEach((min, i) => { if (w.friend >= min) s = i; }); return s; }

  // Judge a reaction. t = seconds after the punchline landed (negative = he hadn't finished).
  // action is 'laugh', 'groan' or null for saying nothing.
  function judge(type, action, t) {
    if (type === 'quiet') return action ? 'misread' : 'heard';
    if (!action) return 'silence';
    if (t < -0.35) return 'early';
    if (action !== type) return 'wrong';
    if (t <= 1.2) return 'perfect';
    return t <= 2.3 ? 'good' : 'late';
  }
  const SET_POINTS = { perfect: 5, heard: 7, good: 3, late: 1, wrong: 0, misread: 0, silence: 0, early: -2 };
  function finishSet(w, verdict) {
    let pts = SET_POINTS[verdict];
    if (w.treats && pts >= 0) { pts += 3; w.treats = 0; }
    if (verdict === 'perfect' || verdict === 'heard') w.landed++;
    w.sets++;
    befriend(w, pts);
    return pts;
  }

  // ---------- the season ----------
  const ambient = w => 13 - 11 * w.day / DAYS;
  const weeksLeft = w => Math.max(0, Math.ceil((DAYS - w.day) / 7));

  function newWorld(rand = Math.random) {
    const w = {
      rand, day: 0, over: false, raining: 0, nextRain: 5 + rand() * 6,
      stock: { browns: 5, greens: 4 },
      heap: emptyHeap(12), bay: { compost: 3, worms: 13 },
      beds: [null, null, null], humid: 0.7, crate: 0,
      money: 20, earned: 0, picked: 0, owned: {}, treats: 0,
      guests: 'none', guestsLeave: 0, nextWorkshop: 0, taught: 0,
      friend: 0, digs: 0, sets: 0, landed: 0, events: [],
    };
    // A neglected heap of dry leaves to start with.
    for (let i = 0; i < 2; i++) { w.stock.browns++; addLoad(w, 'browns'); }
    w.heap.open = 0.3;
    return w;
  }

  function step(w, dt) {
    if (w.over) return;
    const days = dt * 7 / S.WEEK_SECONDS;
    w.day += days;
    w.stock.browns = Math.min(6, w.stock.browns + days / 2.2);
    w.stock.greens = Math.min(5, w.stock.greens + days / 2.4);
    // Rain blows in now and then and soaks an open heap.
    if (w.raining > 0) { w.raining -= days; if (w.heap.loads) w.heap.W += 1.6 * days; }
    else if ((w.nextRain -= days) <= 0) { w.raining = 2 + w.rand() * 2; w.nextRain = 7 + w.rand() * 8; w.events.push('rain'); }
    stepHeap(w, days);
    const room = wormRoom(w);
    w.bay.worms = clamp(w.bay.worms + S.WORM_RATE * (w.bay.worms + 0.16 * room) * (1 - w.bay.worms / room) * days, 1, 60);
    stepShed(w, days);
    if (w.guests === 'none' && w.nextWorkshop < S.WORKSHOP_DAYS.length && w.day >= S.WORKSHOP_DAYS[w.nextWorkshop]) {
      w.guests = 'here'; w.guestsLeave = w.day + S.WORKSHOP_STAY; w.nextWorkshop++; w.events.push('guests');
    } else if (w.guests === 'here' && w.day > w.guestsLeave) { w.guests = 'none'; w.events.push('left'); }
    if (w.day >= DAYS) { w.day = DAYS; w.over = true; w.events.push('christmas'); }
  }

  // The most useful thing the robin could complain about right now.
  function complaint(w) {
    const h = w.heap, m = moisture(h), r = cn(h);
    if (w.guests === 'here') return 'guests';
    if (w.friend >= 100) return 'hand';
    if (w.beds.some(b => bedReady(b) && b.over > 5)) return 'floppy';
    if (canFork(w)) return 'fork';
    if (h.loads < 4) return r > 45 && h.loads ? 'brown' : 'small';
    if (r > 40) return 'brown';
    if (m < 0.42) return 'dry';
    if (m > 0.7) return 'soggy';
    if (r < 19) return 'smelly';
    if (airO2(h) < 0.06) return 'airless';
    if (w.beds.some(bedReady)) return 'ripe';
    if (w.humid < 0.3 && w.beds.some(Boolean)) return 'mist';
    if (w.crate >= 30) return 'sell';
    if (h.T >= S.PASTEURISE && w.beds.includes(null) && w.money >= 8) return 'sow';
    if (w.bay.worms >= 14) return 'hungry';
    if (!canDig(w)) return 'noworms';
    return h.T >= 50 ? 'hot' : 'idle';
  }

  const api = { S, DAYS, SHROOMS, SHOP, ANSWERS, SET_POINTS, moisture, cn, done, airO2, fTemp, addLoad, addWater, turnHeap, canFork, forkOver,
    wormRoom, canDig, dig, whyNotSow, sow, bedNeeds, bedReady, bedValue, pick, mist, sell, buy, guestsHere, startWorkshop, answer, endWorkshop,
    befriend, stageOf, judge, finishSet, ambient, weeksLeft, newWorld, step, complaint };
  root.Mulch = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
