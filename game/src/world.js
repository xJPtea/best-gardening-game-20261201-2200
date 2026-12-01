// The game's rules and state, with no drawing and no browser in it: the
// beds, crops, water, seasons, weather, energy, pests and the Grub King
// boss, coins and score. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  CROPS, CAN_UPGRADES, DAY_SECONDS, DAYS_PER_SEASON, ENERGY, FERTILIZER,
  GARDENER, GRID, PEST, SEASONS, SEASON_GROWTH, START, STEP, WEATHER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SPRAY = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_BOSS = 64;
export const EVENT_BOSS_BEATEN = 128;
export const EVENT_OVER = 256;

const BED_COUNT = GRID.cols * GRID.rows;

function bedCenter(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.w + GRID.gapX) + GRID.w / 2,
    y: GRID.y + row * (GRID.h + GRID.gapY) + GRID.h / 2,
  };
}

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(random) {
  const beds = [];
  for (let index = 0; index < BED_COUNT; index += 1) {
    beds.push({ crop: -1, growth: 0, moist: 0, fert: false, ripeAt: -1 });
  }
  const gardener = {
    x: 640, y: 610, gotoX: null, gotoY: null, cooldown: 0,
    watering: 0, spraying: 0, facing: 1, queuedAction: null,
  };
  const pests = [];
  for (let index = 0; index < 8; index += 1) {
    pests.push({ active: false, king: false, x: 0, y: 0, hp: 0, bed: -1, eat: 0 });
  }
  const state = {
    beds, gardener, pests,
    day: 1, season: 0, dayTimer: 0, weather: 0,
    coins: START.coins, score: 0, energy: ENERGY.max,
    seeds: [...START.seeds], harvested: [0, 0, 0, 0],
    canLevel: 0, fertilizer: 0,
    bossBeaten: 0, bossActive: false,
    over: false, banner: '', bannerTimer: 0,
    selectedSeed: 0, time: 0,
    planted: 0, watered: 0, harvests: 0,
  };

  function reset() {
    for (const bed of beds) {
      bed.crop = -1;
      bed.growth = 0;
      bed.moist = 0;
      bed.fert = false;
      bed.ripeAt = -1;
    }
    gardener.x = 640;
    gardener.y = 610;
    gardener.gotoX = null;
    gardener.gotoY = null;
    gardener.cooldown = 0;
    gardener.watering = 0;
    gardener.spraying = 0;
    gardener.queuedAction = null;
    for (const pest of pests) pest.active = false;
    state.day = 1;
    state.season = 0;
    state.dayTimer = 0;
    state.weather = 0;
    state.coins = START.coins;
    state.score = 0;
    state.energy = ENERGY.max;
    state.seeds = [...START.seeds];
    state.harvested = [0, 0, 0, 0];
    state.canLevel = 0;
    state.fertilizer = 0;
    state.bossBeaten = 0;
    state.bossActive = false;
    state.over = false;
    state.banner = '';
    state.bannerTimer = 0;
    state.selectedSeed = 0;
    state.time = 0;
    state.planted = 0;
    state.watered = 0;
    state.harvests = 0;
  }

  function rollWeather() {
    let roll = random() * 100;
    for (let index = 0; index < WEATHER.length; index += 1) {
      roll -= WEATHER[index].weight;
      if (roll <= 0) return index;
    }
    return 0;
  }

  function setBanner(text) {
    state.banner = text;
    state.bannerTimer = 3;
  }

  function spawnBoss() {
    let made = 0;
    for (const pest of pests) {
      if (pest.active) continue;
      pest.active = true;
      pest.king = made === 0;
      pest.hp = pest.king ? PEST.kingHp : PEST.grubHp;
      pest.x = 200 + made * 280;
      pest.y = GRID.y + 10;
      pest.bed = -1;
      pest.eat = 0;
      made += 1;
      if (made >= 4) break;
    }
    state.bossActive = true;
    setBanner('THE GRUB KING CRAWLS IN!');
    return EVENT_BOSS;
  }

  function newDay() {
    state.day += 1;
    state.energy = ENERGY.max;
    state.weather = rollWeather();
    if (state.weather === 2) {
      for (const bed of beds) if (bed.crop >= 0) bed.moist = 1;
    }
    let events = EVENT_DAY;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.season += 1;
      events |= EVENT_SEASON;
      if (state.season >= SEASONS.length) {
        state.over = true;
        setBanner('HARVEST YEAR COMPLETE!');
        return events | EVENT_OVER;
      }
      setBanner(`${SEASONS[state.season].toUpperCase()} BEGINS`);
    }
    if (state.day === DAYS_PER_SEASON) events |= spawnBoss();
    return events;
  }

  function nearestBed(predicate) {
    let best = -1;
    let bestDist = Infinity;
    for (let index = 0; index < beds.length; index += 1) {
      if (!predicate(beds[index], index)) continue;
      const centre = bedCenter(index);
      const d = distance(gardener.x, gardener.y, centre.x, centre.y);
      if (d < bestDist) {
        bestDist = d;
        best = index;
      }
    }
    return best;
  }

  function stageOf(bed) {
    if (bed.crop < 0) return -1;
    return Math.min(3, Math.floor(bed.growth * 4));
  }

  function pickSeed() {
    // The crop type with the fewest beds planted, among types Mira can afford
    // (a seed in hand, or enough coins to buy one).
    const planted = [0, 0, 0, 0];
    for (const bed of beds) if (bed.crop >= 0) planted[bed.crop] += 1;
    let best = -1;
    for (let type = 0; type < CROPS.length; type += 1) {
      if (state.seeds[type] <= 0 && state.coins < CROPS[type].cost) continue;
      if (best < 0 || planted[type] < planted[best]) best = type;
    }
    return best;
  }

  function doPlant() {
    const bedIndex = nearestBed((bed) => bed.crop < 0);
    if (bedIndex < 0) return 0;
    const centre = bedCenter(bedIndex);
    if (distance(gardener.x, gardener.y, centre.x, centre.y) > GARDENER.reach) return 0;
    const type = pickSeed();
    if (type < 0 || state.energy < ENERGY.plant) return 0;
    if (state.seeds[type] > 0) state.seeds[type] -= 1;
    else state.coins -= CROPS[type].cost;
    const bed = beds[bedIndex];
    bed.crop = type;
    bed.growth = 0;
    bed.moist = 0.6;
    bed.fert = false;
    bed.ripeAt = -1;
    state.energy -= ENERGY.plant;
    state.planted += 1;
    gardener.cooldown = GARDENER.actionCooldown;
    return EVENT_PLANT;
  }

  function doWater() {
    const bedIndex = nearestBed((bed) => bed.crop >= 0 && bed.moist < 1);
    if (bedIndex < 0) return 0;
    const centre = bedCenter(bedIndex);
    if (distance(gardener.x, gardener.y, centre.x, centre.y) > GARDENER.reach) return 0;
    if (state.energy < ENERGY.water) return 0;
    const count = CAN_UPGRADES[state.canLevel].beds;
    const row = Math.floor(bedIndex / GRID.cols);
    let watered = 0;
    for (let index = 0; index < beds.length && watered < count; index += 1) {
      if (beds[index].crop < 0 || beds[index].moist >= 1) continue;
      if (count === 6 && Math.floor(index / GRID.cols) !== row) continue;
      beds[index].moist = 1;
      watered += 1;
    }
    if (watered === 0) return 0;
    state.energy -= ENERGY.water;
    state.watered += 1;
    gardener.watering = 0.5;
    gardener.cooldown = GARDENER.actionCooldown;
    return EVENT_WATER;
  }

  function doHarvest() {
    const bedIndex = nearestBed((bed) => stageOf(bed) === 3);
    if (bedIndex < 0) return 0;
    const centre = bedCenter(bedIndex);
    if (distance(gardener.x, gardener.y, centre.x, centre.y) > GARDENER.reach) return 0;
    if (state.energy < ENERGY.harvest) return 0;
    const bed = beds[bedIndex];
    const crop = CROPS[bed.crop];
    state.coins += crop.value;
    state.score += crop.value;
    state.harvested[bed.crop] += 1;
    state.harvests += 1;
    bed.crop = -1;
    bed.growth = 0;
    bed.moist = 0;
    bed.fert = false;
    bed.ripeAt = -1;
    state.energy -= ENERGY.harvest;
    gardener.cooldown = GARDENER.actionCooldown;
    return EVENT_HARVEST;
  }

  function doSpray() {
    if (state.energy < ENERGY.spray) return 0;
    let hit = false;
    let kingDown = false;
    for (const pest of pests) {
      if (!pest.active) continue;
      if (distance(gardener.x, gardener.y, pest.x, pest.y) > GARDENER.sprayRange) continue;
      pest.hp -= GARDENER.sprayDamage;
      hit = true;
      if (pest.hp <= 0) {
        pest.active = false;
        if (pest.king) kingDown = true;
      }
    }
    if (!hit) return 0;
    state.energy -= ENERGY.spray;
    gardener.spraying = 0.4;
    gardener.cooldown = GARDENER.actionCooldown;
    if (kingDown) {
      state.coins += PEST.kingBonus;
      state.score += PEST.kingBonus;
      state.bossBeaten += 1;
      state.bossActive = false;
      setBanner('GRUB KING DEFEATED! +50 COINS');
      return EVENT_SPRAY | EVENT_BOSS_BEATEN;
    }
    return EVENT_SPRAY;
  }

  function doFertilize() {
    const bedIndex = nearestBed((bed) => bed.crop >= 0 && !bed.fert);
    if (bedIndex < 0) return 0;
    const centre = bedCenter(bedIndex);
    if (distance(gardener.x, gardener.y, centre.x, centre.y) > GARDENER.reach) return 0;
    if (state.coins < FERTILIZER.cost || state.energy < ENERGY.plant) return 0;
    beds[bedIndex].fert = true;
    state.coins -= FERTILIZER.cost;
    state.energy -= ENERGY.plant;
    gardener.cooldown = GARDENER.actionCooldown;
    return EVENT_PLANT;
  }

  function doAction(action) {
    if (gardener.cooldown > 0) return 0;
    if (action === 'plant') return doPlant();
    if (action === 'water') return doWater();
    if (action === 'harvest') return doHarvest();
    if (action === 'spray') return doSpray();
    if (action === 'fertilize') return doFertilize();
    return 0;
  }

  function buyCan() {
    if (state.canLevel >= CAN_UPGRADES.length - 1) return false;
    const next = CAN_UPGRADES[state.canLevel + 1];
    if (state.coins < next.cost) return false;
    state.coins -= next.cost;
    state.canLevel += 1;
    setBanner(`${next.name.toUpperCase()} BOUGHT!`);
    return true;
  }

  function moveGardener(dx, dy, dt) {
    const length = Math.sqrt(dx * dx + dy * dy);
    if (length === 0) return;
    gardener.x = Math.min(1240, Math.max(40, gardener.x + (dx / length) * GARDENER.speed * dt));
    gardener.y = Math.min(660, Math.max(100, gardener.y + (dy / length) * GARDENER.speed * dt));
    gardener.facing = dx < 0 ? -1 : dx > 0 ? 1 : gardener.facing;
  }

  function stepPests(dt) {
    for (const pest of pests) {
      if (!pest.active) continue;
      if (pest.bed < 0 || beds[pest.bed].crop < 0) {
        // Find the nearest bed with a crop to eat.
        let best = -1;
        let bestDist = Infinity;
        for (let index = 0; index < beds.length; index += 1) {
          if (beds[index].crop < 0) continue;
          const centre = bedCenter(index);
          const d = distance(pest.x, pest.y, centre.x, centre.y);
          if (d < bestDist) {
            bestDist = d;
            best = index;
          }
        }
        pest.bed = best;
        pest.eat = 0;
        if (best < 0) {
          pest.active = false;
          if (pest.king) state.bossActive = false;
          continue;
        }
      }
      const centre = bedCenter(pest.bed);
      const d = distance(pest.x, pest.y, centre.x, centre.y);
      const speed = pest.king ? PEST.kingSpeed : PEST.grubSpeed;
      if (d > 30) {
        pest.x += ((centre.x - pest.x) / d) * speed * dt;
        pest.y += ((centre.y - pest.y) / d) * speed * dt;
      } else {
        pest.eat += dt;
        if (pest.eat >= PEST.eatSeconds) {
          beds[pest.bed].crop = -1;
          beds[pest.bed].growth = 0;
          beds[pest.bed].moist = 0;
          beds[pest.bed].fert = false;
          beds[pest.bed].ripeAt = -1;
          pest.bed = -1;
          pest.eat = 0;
        }
      }
    }
  }

  /**
   * One fixed step. `input` is { dx, dy, gotoX, gotoY, act } where act is
   * 'plant' | 'water' | 'harvest' | 'spray' | 'fertilize' | null. With
   * `demo` set, the autopilot steers instead of the input.
   */
  function step(dt, input, demo) {
    let events = 0;
    if (state.over) return events;
    state.time += dt;
    state.dayTimer += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (gardener.cooldown > 0) gardener.cooldown -= dt;
    if (gardener.watering > 0) gardener.watering -= dt;
    if (gardener.spraying > 0) gardener.spraying -= dt;

    // Crops grow only in moist soil; moisture dries out over the day.
    const growth = SEASON_GROWTH[state.season];
    for (const bed of beds) {
      if (bed.crop < 0) continue;
      if (state.weather === 2) bed.moist = 1;
      else bed.moist = Math.max(0, bed.moist - dt * 0.05);
      if (bed.moist > 0) {
        bed.growth = Math.min(1, bed.growth + (dt * growth * (bed.fert ? FERTILIZER.boost : 1)) / CROPS[bed.crop].grow);
        if (stageOf(bed) === 3 && bed.ripeAt < 0) bed.ripeAt = state.time;
      }
    }

    stepPests(dt);

    if (demo) {
      const plan = autopilot();
      if (plan.gotoX !== null && plan.gotoX !== undefined) {
        const dx = plan.gotoX - gardener.x;
        const dy = plan.gotoY - gardener.y;
        if (Math.sqrt(dx * dx + dy * dy) > 14) moveGardener(dx, dy, dt);
        else if (plan.act) events |= doAction(plan.act);
      } else if (plan.act) {
        events |= doAction(plan.act);
      }
      // The demo gardener upgrades her can the moment she can afford it,
      // and keeps two seeds of each type in hand so the inventory reads.
      buyCan();
      for (let type = 0; type < CROPS.length; type += 1) {
        while (state.seeds[type] < 2 && state.coins >= CROPS[type].cost + 10) {
          state.seeds[type] += 1;
          state.coins -= CROPS[type].cost;
        }
      }
    } else {
      // A queued action waits on the gardener: it runs when she arrives at
      // her walk target, or at once when she has nowhere to walk to.
      if (input.act) gardener.queuedAction = input.act;
      if (gardener.gotoX !== null) {
        const dx = gardener.gotoX - gardener.x;
        const dy = gardener.gotoY - gardener.y;
        if (Math.sqrt(dx * dx + dy * dy) > 12) moveGardener(dx, dy, dt);
        else {
          gardener.gotoX = null;
          gardener.gotoY = null;
          if (gardener.queuedAction) {
            events |= doAction(gardener.queuedAction);
            gardener.queuedAction = null;
          }
        }
      } else {
        moveGardener(input.dx || 0, input.dy || 0, dt);
        if (gardener.queuedAction) {
          events |= doAction(gardener.queuedAction);
          gardener.queuedAction = null;
        }
      }
      if (input.buyCan) buyCan();
    }

    if (state.dayTimer >= DAY_SECONDS) {
      state.dayTimer -= DAY_SECONDS;
      events |= newDay();
    }
    return events;
  }

  /**
   * The demo autopilot: fight pests first, then harvest ripe crops, water
   * dry beds, plant empty beds, and otherwise drift back to the middle of
   * the garden. Returns { gotoX, gotoY, act }.
   */
  function autopilot() {
    if (state.energy <= 0) return { gotoX: 640, gotoY: 340, act: null };
    let pest = null;
    let pestDist = Infinity;
    for (const p of pests) {
      if (!p.active) continue;
      const d = distance(gardener.x, gardener.y, p.x, p.y);
      if (d < pestDist) {
        pestDist = d;
        pest = p;
      }
    }
    if (pest !== null) {
      if (pestDist <= GARDENER.sprayRange) return { gotoX: null, gotoY: null, act: 'spray' };
      return { gotoX: pest.x, gotoY: pest.y, act: null };
    }
    // Ripe crops wait a moment before the autopilot picks them, so a ripe
    // bed stays visible instead of being harvested the instant it ripens.
    const ripe = nearestBed((bed) => stageOf(bed) === 3 && state.time - bed.ripeAt > 2);
    if (ripe >= 0) {
      const centre = bedCenter(ripe);
      if (distance(gardener.x, gardener.y, centre.x, centre.y) <= GARDENER.reach) return { gotoX: null, gotoY: null, act: 'harvest' };
      return { gotoX: centre.x, gotoY: centre.y + GRID.h / 2 + 24, act: null };
    }
    // With many empty beds, plant first so the garden fills up; the crops
    // do not rot while they wait, and watering the whole garden is cheap.
    let emptyCount = 0;
    for (const bed of beds) if (bed.crop < 0) emptyCount += 1;
    if (emptyCount >= 4) {
      const empty = nearestBed((bed) => bed.crop < 0);
      if (empty >= 0 && pickSeed() >= 0) {
        const centre = bedCenter(empty);
        if (distance(gardener.x, gardener.y, centre.x, centre.y) <= GARDENER.reach) return { gotoX: null, gotoY: null, act: 'plant' };
        return { gotoX: centre.x, gotoY: centre.y + GRID.h / 2 + 24, act: null };
      }
    }
    const dry = nearestBed((bed) => bed.crop >= 0 && bed.moist < 0.5);
    if (dry >= 0) {
      const centre = bedCenter(dry);
      if (distance(gardener.x, gardener.y, centre.x, centre.y) <= GARDENER.reach) return { gotoX: null, gotoY: null, act: 'water' };
      return { gotoX: centre.x, gotoY: centre.y + GRID.h / 2 + 24, act: null };
    }
    const empty = nearestBed((bed) => bed.crop < 0);
    if (empty >= 0 && pickSeed() >= 0) {
      const centre = bedCenter(empty);
      if (distance(gardener.x, gardener.y, centre.x, centre.y) <= GARDENER.reach) return { gotoX: null, gotoY: null, act: 'plant' };
      return { gotoX: centre.x, gotoY: centre.y + GRID.h / 2 + 24, act: null };
    }
    return { gotoX: 640, gotoY: 340, act: null };
  }

  reset();
  return { state, reset, step, stageOf, bedCenter };
}
