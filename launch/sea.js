// J's RAF Launch (Holyhead, Ynys Môn): the game rules, with no drawing or input, so it can be tested in Node.
// A port of the Python version in hleggate/raf-launch (game/world.py and friends).
(function (root) {
  'use strict';

  // All the numbers. Distances in px, speeds in px/s, times in s.
  const S = {
    WORLD_WIDTH: 4200, VIEW_H: 540, SEA_LEVEL: 250, SEABED: 505,
    SLIP_TOP: [110, 175], SLIP_BOTTOM: [350, 262],
    HARBOUR_EDGE: 350, HARBOUR_ZONE: 520,
    MAX_PUSH: 540, TROLLEY_DRAG: 320, GAUGE_SWING: 1.6,
    SPLASH_SPEED: 280, PERFECT_BONUS: 15, SPLASH_PENALTY: 10,
    BOAT_ACCEL: 420, TOP_SPEED: 280, TOP_SPEED_NET: 120, WATER_DRAG: 1.4, BOAT_LENGTH: 124,
    NET_SPEED: 170, NET_MAX: 225, NET_MIN_CATCH: 25, NET_W: 70, NET_H: 44,
    NET_CAP: 12, HOLD_CAP: 40,
    FISH_COUNT: 24,
    ROCKS: [1350, 2450, 3450], ROCK_W: 80, BUMP_SPEED: 135, BUMP_LOST: 3,
    MAYDAY_EVERY: 35, MAX_DINGHIES: 2, RESCUE_SPEED: 100, RESCUE_POINTS: 10,
    DAY: 150, MESSAGE_TIME: 3,
  };

  const KINDS = {
    mackerel: { points: 1, depth: [35, 115], speed: [60, 110], chance: 6 },
    cod: { points: 3, depth: [130, 215], speed: [30, 60], chance: 3 },
    jellyfish: { points: 0, depth: [40, 200], speed: [10, 25], chance: 2 },
  };

  // A small seeded random number generator, so tests can replay the same day.
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const uniform = (rand, [lo, hi]) => lo + (hi - lo) * rand();

  // ---------- the slipway ----------
  const slipLength = () => Math.hypot(S.SLIP_BOTTOM[0] - S.SLIP_TOP[0], S.SLIP_BOTTOM[1] - S.SLIP_TOP[1]);

  // Where the needle is: 0 = no push, 1 = the strongest push.
  const gauge = (L) => (1 - Math.cos(2 * Math.PI * L.gaugeTime / S.GAUGE_SWING)) / 2;

  // The gauge values that give a perfect launch from where the boat is now.
  // Slowing at a constant rate, you need speed sqrt(2 * drag * d) to roll a distance d.
  function goodZone(L) {
    const toGo = slipLength() - L.distance;
    const low = Math.sqrt(2 * S.TROLLEY_DRAG * toGo) / S.MAX_PUSH;
    const high = Math.sqrt(S.SPLASH_SPEED ** 2 + 2 * S.TROLLEY_DRAG * toGo) / S.MAX_PUSH;
    return [Math.min(low, 1), Math.min(high, 1)];
  }

  function push(L) {
    if (L.rolling || L.result) return;
    L.speed = gauge(L) * S.MAX_PUSH;
    L.rolling = true;
    L.pushes++;
  }

  function updateLaunch(L, dt) {
    if (!L.rolling) { L.gaugeTime += dt; return; }
    L.distance += L.speed * dt;
    L.speed -= S.TROLLEY_DRAG * dt;
    if (L.distance >= slipLength()) {
      L.distance = slipLength();
      L.rolling = false;
      L.waterSpeed = Math.max(L.speed, 0);
      L.result = L.speed > S.SPLASH_SPEED ? 'splash' : 'perfect';
    } else if (L.speed <= 0) {
      L.speed = 0;
      L.rolling = false;   // stopped on the slipway: push again
    }
  }

  // Where the boat is on the slipway, and the slope angle in radians.
  function boatOnSlip(L) {
    const [x1, y1] = S.SLIP_TOP, [x2, y2] = S.SLIP_BOTTOM;
    const f = L.distance / slipLength();
    return { x: x1 + (x2 - x1) * f, y: y1 + (y2 - y1) * f, angle: Math.atan2(y2 - y1, x2 - x1) };
  }

  // ---------- the sea ----------
  const rockAt = (x) => S.ROCKS.some((r) => Math.abs(x - r) <= S.ROCK_W / 2);

  // A random spot at sea, off screen and not on a rock.
  function spotOutOfSight(w) {
    for (;;) {
      const x = uniform(w.rand, [S.HARBOUR_ZONE + 100, S.WORLD_WIDTH - 60]);
      if (Math.abs(x - w.boat.x) > w.keepAway && !rockAt(x)) return x;
    }
  }

  function randomFish(w) {
    const names = Object.keys(KINDS);
    let roll = w.rand() * names.reduce((sum, k) => sum + KINDS[k].chance, 0);
    let kind = names[0];
    for (const k of names) { roll -= KINDS[k].chance; if (roll < 0) { kind = k; break; } }
    const info = KINDS[kind];
    return {
      kind, x: spotOutOfSight(w), depth: uniform(w.rand, info.depth),
      speed: uniform(w.rand, info.speed) * (w.rand() < 0.5 ? -1 : 1),
      wiggle: w.rand() * 7, age: 0,
    };
  }
  const fishY = (f) => S.SEA_LEVEL + f.depth + Math.sin(f.age * 2 + f.wiggle) * 4;

  function netArea(w) {
    const bottom = S.SEA_LEVEL + w.net.depth, left = w.boat.x - S.NET_W / 2;
    return { left, top: bottom - S.NET_H, right: left + S.NET_W, bottom };
  }

  // keepAway: how far from the boat new fish and dinghies appear (about the
  // width of the screen, so they don't pop up in view).
  function newWorld(rand = Math.random, keepAway = 600) {
    const w = {
      rand, keepAway, phase: 'launching',
      launch: { distance: 0, speed: 0, rolling: false, gaugeTime: 0, pushes: 0, result: null, waterSpeed: 0 },
      boat: { x: S.HARBOUR_EDGE + S.BOAT_LENGTH / 2, speed: 0, facing: 1 },
      net: { depth: 0, contents: [] },
      hold: [], pilotsOnBoard: 0, landedPoints: 0, landedFish: 0, pilotsSaved: 0,
      timeLeft: S.DAY, maydayTimer: S.MAYDAY_EVERY, bumpCooldown: 0,
      message: '', messageTimer: 0, ending: '', fish: [], dinghies: [], sounds: [],
    };
    for (let i = 0; i < S.FISH_COUNT; i++) w.fish.push(randomFish(w));
    w.dinghies.push({ x: spotOutOfSight(w), age: 0 });   // one pilot waiting at the start
    return w;
  }

  function say(w, text) { w.message = text; w.messageTimer = S.MESSAGE_TIME; }

  // c = { left, right, net (held), push (pressed this step) }
  function update(w, c, dt) {
    w.messageTimer = Math.max(0, w.messageTimer - dt);
    if (w.phase === 'launching') updateLaunching(w, c, dt);
    else if (w.phase === 'sea') updateSea(w, c, dt);
  }

  function updateLaunching(w, c, dt) {
    if (c.push) push(w.launch);
    const wasRolling = w.launch.rolling;
    updateLaunch(w.launch, dt);
    if (!wasRolling || w.launch.rolling) return;
    if (!w.launch.result) { say(w, 'Not hard enough! Push again.'); return; }
    w.phase = 'sea';
    w.boat.speed = w.launch.waterSpeed * 0.5;
    if (w.launch.result === 'perfect') {
      w.timeLeft += S.PERFECT_BONUS;
      say(w, `Perfect launch! +${S.PERFECT_BONUS}s of daylight`);
    } else {
      w.timeLeft -= S.SPLASH_PENALTY;
      say(w, `SPLASH! J is soaked. −${S.SPLASH_PENALTY}s drying off`);
    }
    w.sounds.push(w.launch.result);
  }

  function updateSea(w, c, dt) {
    w.timeLeft -= dt;
    // The net: hold to lower, let go and it winds back up.
    const n = w.net;
    n.depth = c.net ? Math.min(S.NET_MAX, n.depth + S.NET_SPEED * dt) : Math.max(0, n.depth - S.NET_SPEED * dt);

    // The boat.
    const b = w.boat, dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    const top = n.depth > 0 ? S.TOP_SPEED_NET : S.TOP_SPEED;
    if (dir) { b.speed += dir * S.BOAT_ACCEL * dt; b.facing = dir; }
    else b.speed -= b.speed * Math.min(1, S.WATER_DRAG * dt);
    b.speed = Math.max(-top, Math.min(top, b.speed));
    b.x += b.speed * dt;
    const minX = S.HARBOUR_EDGE + S.BOAT_LENGTH / 2, maxX = S.WORLD_WIDTH - S.BOAT_LENGTH / 2;
    if (b.x < minX) { b.x = minX; b.speed = 0; }
    if (b.x > maxX) { b.x = maxX; b.speed = 0; }

    checkRocks(w, dt);
    for (const f of w.fish) moveFish(f, dt);
    checkNet(w);
    updateDinghies(w, dt);
    if (inHarbour(w)) landCatch(w);
    if (w.timeLeft <= 0) sunset(w);
  }

  function checkRocks(w, dt) {
    w.bumpCooldown = Math.max(0, w.bumpCooldown - dt);
    if (w.bumpCooldown > 0 || !rockAt(w.boat.x) || Math.abs(w.boat.speed) <= S.BUMP_SPEED) return;
    const lost = Math.min(S.BUMP_LOST, w.hold.length);
    w.hold.splice(0, lost);
    w.boat.speed = -w.boat.speed * 0.3;
    w.bumpCooldown = 1;
    say(w, `CRUNCH! Too fast over the rocks. Lost ${lost} fish.`);
    w.sounds.push('crunch');
  }

  function moveFish(f, dt) {
    f.age += dt;
    const next = f.x + f.speed * dt;
    if (next < S.HARBOUR_ZONE || next > S.WORLD_WIDTH || rockAt(next)) f.speed = -f.speed;
    else f.x = next;
  }

  function checkNet(w) {
    const n = w.net;
    if (n.depth >= S.NET_MIN_CATCH) {
      const a = netArea(w);
      for (const f of w.fish.slice()) {
        if (n.contents.length >= S.NET_CAP) break;
        const y = fishY(f);
        if (f.x < a.left || f.x > a.right || y < a.top || y > a.bottom) continue;
        w.fish.splice(w.fish.indexOf(f), 1);
        w.fish.push(randomFish(w));
        if (f.kind === 'jellyfish') {
          say(w, `Ouch! A jellyfish stung J. ${n.contents.length} fish escaped from the net.`);
          n.contents = [];
          w.sounds.push('sting');
        } else {
          n.contents.push(f.kind);
          w.sounds.push('catch');
        }
      }
    }
    if (n.depth === 0 && n.contents.length) {
      const space = S.HOLD_CAP - w.hold.length;
      const caught = n.contents.slice(0, Math.max(0, space));
      const thrownBack = n.contents.length - caught.length;
      w.hold.push(...caught);
      n.contents = [];
      say(w, thrownBack ? `The hold is full! ${thrownBack} fish went back in the sea.` : `Hauled in ${caught.length} fish!`);
    }
  }

  function updateDinghies(w, dt) {
    for (const d of w.dinghies) d.age += dt;
    for (const d of w.dinghies.slice()) {
      if (Math.abs(d.x - w.boat.x) >= S.BOAT_LENGTH / 2) continue;
      if (Math.abs(w.boat.speed) < S.RESCUE_SPEED) {
        w.dinghies.splice(w.dinghies.indexOf(d), 1);
        w.pilotsOnBoard++;
        say(w, 'Pilot rescued! Bring them back to Holyhead.');
        w.sounds.push('rescue');
      } else if (w.messageTimer === 0) {
        say(w, 'Slow down to pick up the pilot!');
      }
    }
    w.maydayTimer -= dt;
    if (w.maydayTimer <= 0) {
      w.maydayTimer = S.MAYDAY_EVERY;
      if (w.dinghies.length < S.MAX_DINGHIES) {
        w.dinghies.push({ x: spotOutOfSight(w), age: 0 });
        say(w, 'Mayday! A pilot from RAF Valley has ejected into the sea!');
        w.sounds.push('mayday');
      }
    }
  }

  const inHarbour = (w) => w.boat.x < S.HARBOUR_ZONE;

  function landCatch(w) {
    if (!w.hold.length && !w.pilotsOnBoard) return;
    const fishPoints = w.hold.reduce((sum, k) => sum + KINDS[k].points, 0);
    const rescuePoints = w.pilotsOnBoard * S.RESCUE_POINTS;
    w.landedPoints += fishPoints + rescuePoints;
    w.landedFish += w.hold.length;
    w.pilotsSaved += w.pilotsOnBoard;
    say(w, `Landed ${w.hold.length} fish and ${w.pilotsOnBoard} pilot${w.pilotsOnBoard === 1 ? '' : 's'}: +${fishPoints + rescuePoints} points!`);
    w.hold = [];
    w.pilotsOnBoard = 0;
    w.sounds.push('land');
  }

  function sunset(w) {
    w.timeLeft = 0;
    w.phase = 'finished';
    if (inHarbour(w)) {
      w.hold.push(...w.net.contents);
      w.net.contents = [];
      landCatch(w);
      w.ending = 'J made it back to Holyhead before dark.';
      return;
    }
    const lost = w.hold.length + w.net.contents.length;
    w.hold = []; w.net.contents = [];
    w.ending = lost ? `Night fell with J still at sea. ${lost} fish were lost!` : 'Night fell with J still at sea.';
    if (w.pilotsOnBoard) { w.ending += ' (The pilots got home safe, just late.)'; w.pilotsOnBoard = 0; }
  }

  const api = { S, KINDS, mulberry32, slipLength, gauge, goodZone, boatOnSlip, rockAt, fishY, netArea, inHarbour, newWorld, update };
  root.RafLaunch = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
