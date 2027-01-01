// Heating model for the 3D lab: boiling, evaporation, residue, melting, charring and burning.
// Pure logic (no rendering) so it can be tested on its own. Times are speeded up for classroom use.
export const BOIL = { water: 100, oil: 300, fuel: 80 };
const SMOKE = { oil: 210, fuel: 75 };
const K = { steel: .2, iron: .24, 'cast-iron': .2, aluminum: .34, copper: .4, water: .13, oil: .16, fuel: .18, glass: .13, ceramic: .1, stone: .1, sand: .09, soil: .08, clay: .08, wood: .09, cork: .1, plastic: .14, rubber: .12, wax: .2, ice: .2, charcoal: .1, air: .25 };
export const VESSEL_TYPES = ['beaker', 'flask', 'test-tube', 'graduated-cylinder', 'jar', 'bucket', 'pan', 'crucible'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d) => (Number.isFinite(v) ? v : d);

export function partsOf(o, materials) {
  const m = materials[o.material];
  if (m?.parts) return m.parts;
  if (o.contents === 'water') return ['water'];
  return [o.material];
}
// The liquid that is currently boiling off: water first, then oil / fuel.
export function liquidOf(o, materials) {
  if (o.type === 'molecule' || o.type === 'thermometer') return null;
  const parts = partsOf(o, materials), liquids = parts.filter(p => BOIL[p] !== undefined).sort((a, b) => BOIL[a] - BOIL[b]);
  if (!liquids.length) return null;
  if (liquids.length === 2 && liquids[0] !== liquids[1]) {
    if (num(o.level, 1) > 0) return { type: liquids[0], level: num(o.level, 1), key: 'level' };
    return { type: liquids[1], level: num(o.level2, 1), key: 'level2' };
  }
  return { type: liquids[0], level: num(o.level, 1), key: 'level' };
}
const solidsOf = (o, materials) => partsOf(o, materials).filter(p => BOIL[p] === undefined && p !== 'air');
export function meltable(o, materials) {
  const m = materials[o.material];
  if (!m || m.parts || o.contents === 'water' || BOIL[o.material] !== undefined || o.material === 'air') return false;
  if (VESSEL_TYPES.includes(o.type) && !['ice', 'wax'].includes(o.material)) return false;
  return Number.isFinite(m.meltPoint) && m.meltPoint < 3000;
}

export function step(o, materials, world, dt, onPlate) {
  const m = materials[o.material]; if (!m) return;
  const flame = onPlate && world.ignitionOn, plate = onPlate && world.heaterOn, heated = flame || plate;
  const target = heated ? clamp(num(world.setTemp, 180), 30, 1600) : 22;
  let T = num(o.temperature, 22);
  const liq = liquidOf(o, materials), hasLiquid = liq && liq.level > 0;
  const k = (K[hasLiquid ? liq.type : o.material] ?? .12) * (flame && plate ? 2 : flame ? 1.45 : 1);

  if (heated) {
    if (T < target) T = Math.min(target, T + Math.max((target - T) * k, 5) * dt);
    else T += (target - T) * Math.min(1, dt * .12);
  } else if (!o.burning) T += (22 - T) * Math.min(1, dt * (T > 22 ? .035 : .06));

  if (hasLiquid) {
    const bp = BOIL[liq.type];
    if (T > bp && (heated || T > bp + .5)) {
      const power = clamp(.028 + (target - bp) * .00022, .02, .14) * (flame && plate ? 1.5 : 1);
      o[liq.key] = Math.max(0, liq.level - power * dt);
      T = bp; // all extra heat goes into making vapour
    }
  }
  if (meltable(o, materials)) {
    const mp = m.meltPoint;
    if (T >= mp && num(o.melt, 0) < 1) {
      const surplus = Math.max(0, (heated ? target : 22) - mp);
      o.melt = Math.min(1, num(o.melt, 0) + dt * clamp(.006 + surplus * .0006, .006, .28));
      T = mp; // latent heat: temperature holds until melting finishes
    }
    if (o.material === 'ice' && o.melt >= 1) { // ice becomes real water, which can then boil away
      o.material = 'water'; o.color = materials.water.color || o.color; o.melt = 0; o.level = 1;
      if (VESSEL_TYPES.includes(o.type)) o.contents = 'water'; else o.type = 'water-puddle';
    }
  }
  if (['soil', 'clay'].some(p => partsOf(o, materials).includes(p)) && T >= 95 && (!liq || liq.level <= 0)) o.dry = Math.min(1, num(o.dry, 0) + dt * .08);

  const fuelLiquid = hasLiquid && liq.type === 'fuel';
  if (m.flammable || fuelLiquid) {
    const ig = fuelLiquid ? 90 : num(m.ignitionPoint, 400);
    if (!hasLiquid || fuelLiquid) o.char = clamp(Math.max(num(o.char, 0), (T - ig * .55) / (ig * .6)), 0, 1);
    const catches = fuelLiquid ? flame && T >= 40 : !hasLiquid && !o.ash && ((flame && T >= ig) || (plate && T >= ig + 40));
    if (catches && !o.burning) { o.burning = true; o.burnTime = 14; }
  }
  if (o.burning) {
    T = Math.min(Math.max(target, 750), T + dt * 60);
    o.burnTime -= dt;
    if (fuelLiquid) o[liq.key] = Math.max(0, liq.level - dt * .07);
    if (o.burnTime <= 0 || (fuelLiquid && o[liq.key] <= 0)) {
      o.burning = false; o.burnTime = 0;
      if (!fuelLiquid) { if (o.material === 'charcoal') o.ash = 1; o.material = 'charcoal'; o.color = materials.charcoal.color; o.char = 1; o.melt = 0; }
    }
  }
  o.temperature = clamp(T, -40, 1800);
}

// What can be seen right now; used by the renderer and by the on-screen heat panel.
export function look(o, materials) {
  const m = materials[o.material] || {}, T = num(o.temperature, 22), liq = liquidOf(o, materials);
  const wet = !!liq && liq.level > 0, bp = wet ? BOIL[liq.type] : 0, solids = solidsOf(o, materials);
  const boil = wet ? clamp((T - (bp - 4)) / 4, 0, 1) : 0;
  const simmer = wet ? clamp((T - bp * .62) / (bp * .38), 0, 1) : 0;
  const drying = num(o.dry, 0), damp = !wet && T >= 95 && drying > 0 && drying < 1;
  const steam = wet && liq.type === 'water' ? Math.max(boil, simmer * .3) : damp ? .5 : 0;
  let smoke = 0;
  if (o.burning) smoke = .9;
  else if (wet && SMOKE[liq.type] && T > SMOKE[liq.type]) smoke = clamp((T - SMOKE[liq.type]) / 80, .2, .8);
  else if (m.flammable && !wet && num(o.char, 0) > .15 && T > num(m.ignitionPoint, 400) * .7) smoke = .5;
  const melting = meltable(o, materials) && T >= m.meltPoint && num(o.melt, 0) < 1;
  let text = 'Kamre ke taapmaan par';
  const solidName = solids.map(p => materials[p]?.name.split(' ·')[0]).join(' + ');
  const name = { water: 'Paani', oil: 'Tel', fuel: 'Fuel' };
  if (o.burning) text = 'Jal raha hai';
  else if (wet && boil > .5) text = name[liq.type] + ' ubal raha hai, bhap ban rahi hai';
  else if (wet && smoke > 0) text = name[liq.type] + ' se dhuan uth raha hai';
  else if (wet && simmer > 0) text = name[liq.type] + ' garam ho raha hai, chhote bulbule';
  else if (liq && !wet) text = solids.length ? name.water + ' ud gaya, ' + solidName + ' bacha hai' : 'Poora liquid bhap ban gaya';
  else if (melting) text = 'Pighal raha hai';
  else if (num(o.melt, 0) >= 1) text = T >= m.meltPoint ? 'Poora pighal gaya' : 'Thanda hokar jam gaya';
  else if (damp) text = 'Nami nikal rahi hai';
  else if (T > 700) text = 'Laal-garam chamak raha hai';
  else if (num(o.char, 0) > .2) text = 'Jhulas kar kaala pad raha hai';
  else if (T > 45) text = 'Garam ho raha hai';
  else if (T < 2) text = 'Jama hua thanda';
  return { temperature: T, liquid: liq, wet, boil, simmer, steam, smoke, melting, text, busy: !!(boil || simmer || steam || smoke || melting || o.burning) };
}
