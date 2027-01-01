// MobiPC 3D Lab renderer (three.js). Simulation stays in index.html; this file only draws.
import * as THREE from 'three';
import { buildLab } from './labroom.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as EXP from './experiments.js';
import * as HEAT from './labheat.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
let renderer, scene, camera, env, roomGroup, roomKey = '', sun, halo;
const nodes = new Map(); // object id -> {key, group}

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
let woodTex;
function wood() {
  if (woodTex) return woodTex;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  woodTex = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h);
    for (let p = 0; p < 6; p++) { g.fillStyle = `rgba(${rnd() > .5 ? '120,70,30' : '255,220,170'},.13)`; g.fillRect(0, p * h / 6, w, h / 6); g.fillStyle = 'rgba(90,50,20,.35)'; g.fillRect(0, p * h / 6, w, 1.5); }
    for (let i = 0; i < 260; i++) {
      const y = rnd() * h; g.strokeStyle = `rgba(110,66,28,${.08 + rnd() * .2})`; g.lineWidth = .6 + rnd() * 1.8; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x / 130 + i) * 3); g.stroke();
    }
  });
  return woodTex;
}
function gridTex(bg, line, rep) {
  return canvasTexture(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, rep);
}

const PRESET = {
  steel: { metalness: 1, roughness: .28, color: '#c3c7cc' },
  iron: { metalness: .85, roughness: .5, color: '#83878d' },
  'cast-iron': { metalness: .6, roughness: .75, color: '#3c3d40' },
  aluminum: { metalness: 1, roughness: .42, color: '#dde1e5' },
  copper: { metalness: 1, roughness: .26, color: '#d18a64' },
  wood: { metalness: 0, roughness: .55, color: '#ffffff', map: true },
  ceramic: { metalness: 0, roughness: .12, color: '#f4f4f2' },
  rubber: { metalness: 0, roughness: .92, color: '#2b2d30' },
  plastic: { metalness: 0, roughness: .35 }, glass: { glass: true, color: '#d8eef7' },
  water: { glass: true, color: '#3b9fe0', opacity: .62 }, oil: { glass: true, color: '#e0b63a', opacity: .68 },
  fuel: { glass: true, color: '#d99a3c', opacity: .6 }, ice: { glass: true, color: '#bfe6f7', opacity: .7 },
  air: { glass: true, color: '#c9a5ee', opacity: .22 }, wax: { roughness: .5 }, charcoal: { roughness: .95, color: '#303134' },
  sand: { roughness: 1 }, soil: { roughness: 1 }, stone: { roughness: .9 }, clay: { roughness: .85 }, cork: { roughness: .9 }
};
function std(color, roughness = .5, metalness = 0, extra) { return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); }
function glass(color = '#d8eef7', opacity = .24) {
  return new THREE.MeshStandardMaterial({ color, roughness: .05, metalness: .1, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 });
}
// The object's own colour wins when the user changed it away from the material default.
function surface(o, mat, color) {
  const p = PRESET[o.material] || { roughness: .55 };
  const custom = color && mat && color.toLowerCase() !== String(mat.color).toLowerCase();
  const c = custom ? color : (p.color || color || '#8899aa');
  if (p.glass) return glass(c, p.opacity || .3);
  const m = std(c, p.roughness ?? .5, p.metalness || 0);
  if (p.map) m.map = wood();
  if (o.burning) { m.emissive = new THREE.Color('#ff5a1f'); m.emissiveIntensity = .7; }
  return m;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = !mat.transparent; m.receiveShadow = !mat.transparent; return m;
}
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 40) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y + h / 2, z);
const box = (w, h, d, mat, x = 0, y = 0, z = 0, r = .02) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y + h / 2, z);
const ball = (r, mat, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 48, 32), mat, x, y, z);
const lathe = (pts, mat) => mesh(new THREE.LatheGeometry(pts.map(p => V2(p[0], p[1])), 48), mat);
const tube = (points, r, mat, closed) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), Math.max(24, points.length * 8), r, 12, closed), mat);
function ticks(radius, y0, y1, n) {
  const g = new THREE.Group(), m = std('#3d5a70', .6);
  for (let i = 0; i <= n; i++) {
    const long = i % 2 === 0, arc = long ? .7 : .4;
    const t = new THREE.Mesh(new THREE.TorusGeometry(radius, .0045, 6, 24, arc), m);
    t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI / 2 - arc / 2; t.position.y = y0 + (y1 - y0) * i / n; g.add(t);
  }
  return g;
}
function wedge(w, h, d, mat, apexX) { // triangular prism, base on y=0
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(apexX, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 });
  geo.translate(0, .012, -d / 2);
  const m = mesh(geo, mat);
  if (mat.transparent) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: '#8fc4e8', transparent: true, opacity: .8 })));
  return m;
}
// Liquid column with a deformable surface: it tilts (slosh) and ripples.
function liquid(color, r1, r2, h, y, opacity = .7, surfaceTop = true) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .08, metalness: .05, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  const g = new THREE.Group(); g.position.y = y;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 32, 1, true), mat); side.position.y = h / 2;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(r2, 32), mat); bottom.rotation.x = -Math.PI / 2;
  g.add(side, bottom);
  if (surfaceTop) {
    const geo = new THREE.RingGeometry(.001, r1, 32, 6); geo.rotateX(-Math.PI / 2);
    const tm = mat.clone(); tm.opacity = Math.min(1, opacity + .15);
    const top = new THREE.Mesh(geo, tm); top.position.y = h; g.add(top);
    g.userData.liquid = { side, top, r: r1, h };
  }
  return g;
}
function shapeLiquid(l, w) {
  const { side, top, r, h } = l, lim = h * .55;
  const dy = (x, z) => Math.max(-lim, Math.min(lim, w.tx * x + w.tz * z + w.amp * Math.cos(Math.hypot(x, z) / r * 6 - w.phase)));
  const t = top.geometry.attributes.position;
  for (let i = 0; i < t.count; i++) t.setY(i, dy(t.getX(i), t.getZ(i)));
  t.needsUpdate = true; top.geometry.computeVertexNormals();
  const s = side.geometry.attributes.position;
  for (let i = 0; i < s.count; i++) if (s.getY(i) > 0) s.setY(i, h / 2 + dy(s.getX(i), s.getZ(i)));
  s.needsUpdate = true;
}

/* ---------- mixtures: texture depends on what was mixed ---------- */
function classify(a, b, materials) {
  const A = materials[a], B = materials[b]; if (!A || !B) return null;
  const liq = [a, b].filter(k => materials[k].state === 'Liquid'), gas = [a, b].filter(k => materials[k].state === 'Gas'), solid = [a, b].filter(k => !liq.includes(k) && !gas.includes(k));
  const name = k => materials[k].name.split(' ·')[0];
  if (a === b) return { kind: 'uniform', label: 'Ek hi padarth', text: 'Dono ek jaise hain, sirf matra badhi.' };
  if (liq.length === 2) {
    if (liq.includes('water') && (liq.includes('oil') || liq.includes('fuel'))) return { kind: 'layers', label: 'Do alag parat (ghulte nahi)', text: 'Tel/fuel paani se halka hai aur usme ghulta nahi, isliye upar tairta hai.' };
    return { kind: 'uniform', label: 'Ek samaan ghol', text: 'Dono liquid mil kar ek rang ke ho gaye.' };
  }
  if (gas.length && liq.length) return { kind: 'bubbles', label: 'Bulbule (gas in liquid)', text: 'Gas liquid mein bulbule ban kar upar uthti hai.' };
  if (liq.length === 1) {
    const s = solid[0];
    if (materials[s].density < materials[liq[0]].density) return { kind: 'float', label: name(s) + ' tairta hai', text: name(s) + ' ka ghanatva liquid se kam hai.' };
    if (s === 'soil' || s === 'clay') return { kind: 'mud', label: 'Keechad (suspension)', text: 'Baareek kan liquid mein latke rehte hain aur dheere neeche baithte hain.' };
    return { kind: 'sink', label: name(s) + ' neeche baith gaya', text: 'Liquid se bhaari hai aur is model mein ghulta nahi.' };
  }
  if (gas.length === 2) return { kind: 'gas', label: 'Gas mishran', text: 'Gases poori jagah mein fail jaati hain.' };
  return { kind: 'grains', label: 'Thos mishran (alag kan dikhte hain)', text: 'Thos cheezein milne par apne kan alag rakhti hain (heterogeneous).' };
}
let seedN = 1; const rand = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
function grains(colorA, colorB, share, count, size, radius, y0, y1, chunk) {
  const geo = chunk ? new THREE.DodecahedronGeometry(size) : new THREE.SphereGeometry(size, 8, 6);
  const m = new THREE.InstancedMesh(geo, std('#ffffff', .8), count), o = new THREE.Object3D(), c = new THREE.Color(); m.userData.p = [];
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * (radius - size), y = y0 + rand() * (y1 - y0);
    o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.set(rand() * 3, rand() * 3, rand() * 3); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(rand() < share ? colorA : colorB)); m.userData.p.push({ a, r, y });
  }
  return m;
}
function pebbles(color, r, y, key) { // stones, iron bits: real lumps resting on the bottom
  const g = new THREE.Group(), base = new THREE.Color(color), sizes = Math.max(.02, r * .27);
  for (let i = 0; i < 16; i++) {
    const layer = i < 9 ? 0 : 1, a = i * 2.4 + rand(), d = Math.sqrt(rand()) * (r - sizes * 1.25) * (layer ? .7 : 1), k = sizes * (.75 + rand() * .5);
    const col = base.clone().offsetHSL((rand() - .5) * .04, 0, (rand() - .5) * .26 - .14);
    const m = mesh(new THREE.DodecahedronGeometry(k, 0), std(col, key === 'iron' || key === 'steel' ? .4 : .95, key === 'iron' || key === 'steel' ? .8 : 0, { flatShading: true }), Math.cos(a) * d, y + k * .7 + layer * sizes * 1.3, Math.sin(a) * d);
    m.rotation.set(rand() * 3, rand() * 3, rand() * 3); m.scale.y = .75; g.add(m);
  }
  return g;
}
function bed(color, r, y, h, count, size) { // settled sand / soil with visible grains
  const g = new THREE.Group(), c = new THREE.Color(color);
  g.add(cyl(r * .985, r * .985, h, std(c, 1), 0, y, 0, 32));
  const top = grains('#' + c.clone().offsetHSL(0, 0, .12).getHexString(), '#' + c.clone().offsetHSL(0, 0, -.14).getHexString(), .5, count, size, r * .97, y + h - size * .4, y + h + size * .8, true);
  g.add(top); return g;
}
const SAND = ['sand', 'soil', 'clay', 'charcoal'], LUMPS = ['stone', 'iron', 'steel', 'copper', 'aluminum', 'cast-iron', 'ceramic', 'glass', 'rubber'];
function mixtureFill(o, mat, color, materials, r, y, h) {
  const g = new THREE.Group(), [a, b] = mat.parts, share = mat.share ?? .5, info = classify(a, b, materials);
  if (!info) { g.add(liquid(color, r, r, h, y)); return g; }
  const col = k => (PRESET[k]?.color && PRESET[k].color !== '#ffffff' ? PRESET[k].color : materials[k].color);
  const liq = [a, b].filter(k => materials[k].state === 'Liquid'), solid = [a, b].filter(k => materials[k].state !== 'Liquid' && materials[k].state !== 'Gas');
  seedN = 1 + Math.abs([...o.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) | 0, 7)) % 100000;
  const lv = Math.max(0, Math.min(1, o.level ?? 1)), lv2 = Math.max(0, Math.min(1, o.level2 ?? 1)), dry = o.dry || 0;
  const part = a === liq[0] ? share : 1 - share;
  if (liq.length === 2) {
    const first = liq.slice().sort((x, z) => HEAT.BOIL[x] - HEAT.BOIL[z])[0], second = first === a ? b : a;
    if (info.kind === 'layers') {
      const heavy = materials[a].density > materials[b].density ? a : b, light = heavy === a ? b : a;
      const full = k => Math.max(.08, Math.min(h - .08, h * (k === a ? share : 1 - share)));
      const hh = full(heavy) * (heavy === first ? lv : lv2), lh = full(light) * (light === first ? lv : lv2);
      if (hh > .006) g.add(liquid(col(heavy), r, r, hh, y, .72, false));
      if (lh > .006) g.add(liquid(col(light), r, r, lh, y + hh, .82));
    } else {
      const H = h * (lv > 0 ? .5 + .5 * lv : .5 * lv2);
      if (H > .006) g.add(liquid(lv > 0 ? color : col(second), r, r, H, y, .74));
    }
    return g;
  }
  if (liq.length === 1) {
    const L = col(liq[0]), other = solid[0] || (a === liq[0] ? b : a);
    if (info.kind === 'bubbles') {
      if (lv > .01) { const s = grains('#ffffff', '#e8f4ff', .5, 34, .022, r, y + .02, y + h * lv - .03); s.userData.rise = [y + .02, y + h * lv - .02]; g.add(liquid(L, r, r, h * lv, y, .5), s); }
      return g;
    }
    const sand = SAND.includes(other), sh = sand ? Math.max(.05, h * .34 * (1 - part * .5)) : 0;
    let solidTop = y;
    if (sand) {
      const c = new THREE.Color(col(other)); if (dry) c.offsetHSL(0, -.1 * dry, .18 * dry);
      g.add(bed('#' + c.getHexString(), r, y, sh, other === 'sand' ? 260 : 150, other === 'sand' ? .012 : .019)); solidTop = y + sh;
    } else if (LUMPS.includes(other)) { g.add(pebbles(col(other), r, y, other)); solidTop = y + r * .5; }
    const H = h * lv;
    if (H > .006) {
      // Water stays on top of the settled solid; muddy water is opaque and brown.
      const muddy = other === 'soil' || other === 'clay', water = muddy ? color : L;
      const from = sand ? solidTop : y, height = Math.max(.006, sand ? (h - sh) * lv : H);
      g.add(liquid(water, r, r, height, from, muddy ? .86 : .42));
      if (!sand && !LUMPS.includes(other)) {
        const floats = materials[other].density < materials[liq[0]].density;
        g.add(grains(col(other), col(other), 1, floats ? 12 : 70, floats ? .06 : .03, r, floats ? y + H - .04 : y + .03, floats ? y + H + .03 : y + h * .25, true));
      }
    } else if (!sand && !LUMPS.includes(other)) g.add(grains(col(other), col(other), 1, 30, .045, r, y + .03, y + .12, true));
    return g;
  }
  if (info.kind === 'grains') g.add(grains(col(a), col(b), share, 260, .04, r, y + .02, y + h * .85, true));
  else g.add(liquid(color, r, r, h, y, .22, false));
  return g;
}


const BUILD = {
  sphere: (g, m) => g.add(ball(.5, m, 0, .5)),
  cube: (g, m) => g.add(box(.9, .9, .9, m, 0, 0, 0, .06)),
  prism: (g, m, o) => g.add(wedge(1, .82, .7, o.material === 'glass' ? glass('#bfe2ff', .5) : m, 0)),
  ramp: (g, m) => g.add(wedge(1.15, .55, .7, m, .575)),
  beaker(g, m, o, ctx) {
    const gl = glass();
    g.add(lathe([[0, .02], [.3, .02], [.33, .06], [.33, .9], [.365, .96]], gl));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.362, .012, 8, 48), glass('#cfe9f8', .7)); rim.rotation.x = Math.PI / 2; rim.position.y = .96; g.add(rim);
    if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .31, .035, .56)); else if (ctx.fill) g.add(liquid(ctx.fill, .312, .3, .5 * ctx.level, .035));
    g.add(ticks(.334, .16, .8, 10));
  },
  flask(g, m, o, ctx) {
    g.add(lathe([[0, .015], [.4, .015], [.43, .07], [.13, .68], [.12, .94], [.155, .98]], glass()));
    if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .25, .04, .34)); else if (ctx.fill) g.add(liquid(ctx.fill, .395 - .155 * ctx.level, .395, .34 * ctx.level, .04));
    g.add(ticks(.2, .5, .62, 3));
  },
  'test-tube'(g, m, o, ctx) {
    const w = std('#ffffff', .55, 0, { map: wood() });
    g.add(box(.8, .08, .3, w), box(.8, .06, .3, w, 0, .5));
    for (const x of [-.37, .37]) g.add(cyl(.035, .035, .62, w, x, 0));
    for (const x of [-.14, .14]) {
      const t = new THREE.Group(); t.add(lathe([[0, 0], [.05, .012], [.075, .07], [.075, .9], [.09, .93]], glass()));
      if (ctx.mix) t.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .063, .05, .34)); else if (ctx.fill) t.add(liquid(ctx.fill, .064, .06, .34 * ctx.level, .05));
      t.position.set(x, .08, 0); g.add(t);
    }
  },
  'graduated-cylinder'(g, m, o, ctx) {
    g.add(cyl(.28, .3, .06, glass('#d8eef7', .5)), lathe([[0, .06], [.14, .06], [.14, 1.28], [.17, 1.33]], glass()));
    if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .128, .07, .55)); else if (ctx.fill) g.add(liquid(ctx.fill, .128, .128, .55 * ctx.level, .07));
    g.add(ticks(.143, .16, 1.2, 18));
  },
  jar(g, m, o, ctx) {
    g.add(lathe([[0, .015], [.34, .015], [.38, .08], [.38, .68], [.28, .8], [.28, .9]], glass()));
    g.add(cyl(.3, .3, .11, std('#c4c9d0', .3, .9), 0, .88));
    if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .34, .04, .42)); else if (ctx.fill) g.add(liquid(ctx.fill, .35, .35, .42 * ctx.level, .04));
  },
  funnel(g) { const gl = glass('#d8eef7', .34); g.add(lathe([[.05, 0], [.06, .42], [.42, .86], [.45, .9]], gl)); },
  pipette(g) {
    const p = new THREE.Group();
    p.add(lathe([[.008, 0], [.022, .18], [.055, .26], [.055, .84]], glass('#d8eef7', .4)));
    p.add(cyl(.085, .075, .14, std('#2b2d30', .5), 0, .82), ball(.11, std('#d63b3b', .35), 0, 1.06));
    p.rotation.z = -.95; p.position.set(-.46, .12, 0); g.add(p);
  },
  spring(g, m) {
    const pts = []; for (let i = 0; i <= 240; i++) { const t = i / 240, a = t * Math.PI * 2 * 9; pts.push([-.45 + t * .9, .25 + Math.sin(a) * .21, Math.cos(a) * .21]); }
    g.add(tube(pts, .028, m));
  },
  lens(g) {
    const l = ball(.46, glass('#cdeeff', .38), 0, .5); l.scale.z = .24; g.add(l);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.462, .028, 12, 56), std('#9aa3ad', .25, 1)); rim.position.y = .5; rim.castShadow = true; g.add(rim);
    g.add(box(.34, .05, .2, std('#4b525b', .4, .6)));
  },
  molecule(g) {
    const red = std('#d8262f', .22), white = std('#f2f3f5', .25), bond = std('#b9bec6', .3, .7);
    g.add(ball(.3, red, 0, .52));
    for (const s of [-1, 1]) { g.add(ball(.19, white, s * .4, .2, .05)); const b = cyl(.055, .055, .52, bond); b.position.set(s * .2, .36, .025); b.rotation.z = -s * .9; g.add(b); }
  },
  stove(g, m, o, ctx) {
    g.add(box(1.1, .28, .9, std('#e6e8ec', .35, .2), 0, .02, 0, .08));
    const plate = std('#2b2f35', .35, .8); if (ctx.hot) { plate.emissive = new THREE.Color('#ff4a17'); plate.emissiveIntensity = .8; }
    g.add(cyl(.34, .35, .06, plate, 0, .3, -.06));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.24, .012, 8, 48), std(ctx.hot ? '#ffb070' : '#b5523a', .4)); ring.rotation.x = Math.PI / 2; ring.position.set(0, .362, -.06); g.add(ring);
    for (const x of [-.3, .3]) { const k = cyl(.075, .075, .07, std('#30343b', .4)); k.rotation.x = Math.PI / 2; k.position.set(x, .16, .47); g.add(k); }
    g.add(box(.22, .08, .02, std('#1b0d0d', .2, 0, { emissive: '#c22', emissiveIntensity: ctx.hot ? .9 : .25 }), 0, .12, .455));
  },
  furnace(g, m, o, ctx) {
    const body = std('#d9dce0', .45, .45);
    g.add(box(.95, .95, .85, body, 0, .04, 0, .05), box(.66, .5, .06, std('#aab0b8', .35, .8), 0, .34, .43));
    g.add(box(.44, .24, .03, std('#220b05', .5, 0, { emissive: '#ff6a1a', emissiveIntensity: ctx.hot ? 1.2 : .15 }), 0, .47, .465));
    g.add(box(.05, .26, .07, std('#22252a', .3, .7), .26, .46, .5), cyl(.24, .24, .08, std('#b98a5a', .8), 0, .99));
    for (const x of [-.18, 0, .18]) g.add(cyl(.035, .035, .03, std('#30343b', .4), x, .17, .44));
  },
  crucible(g, m, o, ctx) {
    const c = std('#f3f1ea', .2);
    if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .24, .08, .3)); else if (ctx.fill) g.add(liquid(ctx.fill, .28, .2, .3 * ctx.level, .08));
    g.add(lathe([[0, .02], [.2, .02], [.33, .48], [.36, .5], [.31, .5], [.19, .07], [0, .07]], c));
    const s = std('#5d646d', .3, 1);
    for (const d of [-1, 1]) g.add(tube([[.42, .03, d * .02], [.6, .03, d * .08], [.78, .03, -d * .1], [.9, .03, -d * .16]], .018, s));
  },
  'iron-ingot'(g, m) {
    const geo = new THREE.CylinderGeometry(.5, .66, .28, 4, 1); geo.rotateY(Math.PI / 4); geo.scale(1.35, 1, .68);
    const b = mesh(geo.toNonIndexed(), m, 0, .14, 0); b.geometry.computeVertexNormals(); g.add(b);
  },
  pan(g, m, o, ctx) { if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .42, .07, .1)); else if (ctx.fill) g.add(liquid(ctx.fill, .44, .41, .1 * ctx.level, .07)); g.add(lathe([[0, .02], [.42, .02], [.52, .2], [.48, .2], [.4, .07], [0, .07]], std('#3a3d42', .4, .85)), box(.6, .055, .11, std('#24262a', .6), .8, .14)); },
  table(g) { const w = std('#ffffff', .5, 0, { map: wood() }); g.add(box(1.9, .1, 1, w, 0, .74)); for (const x of [-.83, .83]) for (const z of [-.4, .4]) g.add(box(.1, .74, .1, w, x, 0, z)); },
  magnet(g) {
    const red = std('#c9262d', .32, .15), steel = std('#c9ced4', .3, 1);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(.28, .095, 18, 40, Math.PI), red); arc.rotation.x = -Math.PI / 2; arc.position.set(0, .1, -.05); arc.castShadow = true; g.add(arc);
    for (const x of [-.28, .28]) { const a = cyl(.095, .095, .26, red); a.rotation.x = Math.PI / 2; a.position.set(x, .1, .08); const t = cyl(.096, .096, .14, steel); t.rotation.x = Math.PI / 2; t.position.set(x, .1, .28); g.add(a, t); }
  },
  battery(g) { g.add(cyl(.22, .22, .76, std('#2c6cd6', .3, .4)), cyl(.224, .224, .16, std('#20242a', .4), 0, .6), cyl(.08, .08, .09, std('#d4d8de', .2, 1), 0, .76)); },
  thermometer(g) { g.add(cyl(.05, .05, 1.2, glass('#e8f6ff', .45), 0, .08), cyl(.018, .018, .7, std('#d62f36', .4), 0, .08), ball(.1, std('#d62f36', .3), 0, .1)); },
  goggles(g) { const f = std('#2463b5', .35); for (const x of [-.23, .23]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.18, .045, 12, 36), f); r.position.set(x, .23, 0); r.castShadow = true; const l = ball(.17, glass('#bfe3ff', .4), x, .23); l.scale.z = .2; g.add(r, l); } g.add(box(.12, .045, .05, f, 0, .24), tube([[-.42, .23, 0], [-.52, .2, -.35], [.52, .2, -.35], [.42, .23, 0]], .02, f)); },
  shield(g) { g.add(box(.9, .9, .04, glass('#aee3ff', .3), 0, .08)); for (const x of [-.4, .4]) g.add(box(.08, .08, .35, std('#596270', .4, .6), x, 0)); },
  extinguisher(g) { const red = std('#cf2a2a', .3, .2); g.add(cyl(.24, .24, .85, red), ball(.24, red, 0, .85), cyl(.07, .07, .16, std('#30343a', .4, .7), 0, 1.04), box(.3, .045, .08, std('#22252a', .4), .08, 1.19), tube([[0, 1.12, 0], [-.3, 1.05, 0], [-.33, .6, .1]], .03, std('#1d1f23', .7))); },
  shelf(g, m) { for (const y of [.02, .6, 1.2]) g.add(box(1.4, .06, .45, m, 0, y)); for (const x of [-.68, .68]) g.add(box(.06, 1.4, .45, m, x, 0)); },
  balance(g) { g.add(box(.85, .16, .65, std('#e3e6ea', .4, .2), 0, 0, 0, .05), cyl(.06, .06, .08, std('#8b929b', .3, 1), 0, .16), cyl(.3, .3, .04, std('#cfd4da', .25, 1), 0, .23), box(.3, .07, .02, std('#0b1f16', .3, 0, { emissive: '#2fd08a', emissiveIntensity: .5 }), 0, .04, .33)); },
  'sand-pile'(g, m) { g.add(mesh(new THREE.ConeGeometry(.55, .45, 48, 6), std(m.color, 1), 0, .225)); },
  'soil-bin'(g, m) { g.add(box(.95, .34, .65, std('#59666f', .6, .3))); const s = mesh(new THREE.SphereGeometry(.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#7a5c42', 1), 0, .33); s.scale.set(1.05, .4, .7); g.add(s); },
  'clay-lump'(g, m) { const geo = new THREE.IcosahedronGeometry(.4, 2); const b = mesh(geo, m, 0, .3); b.scale.set(1.15, .76, .95); g.add(b); },
  'stone-chunk'(g, m) { const b = mesh(new THREE.DodecahedronGeometry(.42, 0), std(m.color, .95, 0, { flatShading: true }), 0, .3); b.scale.set(1.2, .8, .95); g.add(b); },
  'fuel-drop'(g, m) { g.add(lathe([[0, 0], [.22, .05], [.33, .25], [.27, .48], [.1, .74], [0, .9]], glass('#e2a13a', .72))); },
  'water-puddle'(g) { const d = cyl(.65, .66, .025, glass('#4aaee8', .55)); g.add(d); },
  'wood-block'(g) { g.add(box(1, .5, .6, std('#ffffff', .55, 0, { map: wood() }))); },
  'plastic-block'(g, m) { g.add(box(.85, .55, .6, m, 0, 0, 0, .08)); },
  'aluminum-bar'(g, m) { g.add(box(1.25, .2, .25, m)); },
  'copper-coil'(g) { const pts = []; for (let i = 0; i <= 220; i++) { const a = i / 220 * Math.PI * 2 * 9; pts.push([Math.cos(a) * .3, .04 + i / 220 * .7, Math.sin(a) * .3]); } g.add(tube(pts, .034, std('#d18a64', .26, 1))); },
  scoop(g) { const s = std('#c6ccd3', .28, 1); g.add(mesh(new THREE.SphereGeometry(.22, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), s, -.25, .22), box(.65, .06, .1, std('#2c5f9e', .4), .28, .14)); },
  spatula(g) { g.add(box(.4, .025, .2, std('#c6ccd3', .25, 1), -.36), box(.72, .06, .09, std('#2b2d30', .7), .2)); },
  tongs(g) { const s = std('#7d858f', .28, 1); for (const d of [-1, 1]) g.add(tube([[-.6, .05, d * .16], [-.2, .05, d * .03], [.2, .05, -d * .1], [.6, .05, -d * .13]], .03, s)); },
  burner(g, m, o, ctx) { const s = std('#8b929c', .3, .9); g.add(cyl(.3, .34, .1, s), cyl(.09, .11, .55, s, 0, .1)); if (ctx.hot) g.add(mesh(new THREE.ConeGeometry(.08, .32, 24), std('#4aa8ff', .5, 0, { emissive: '#2b7bff', emissiveIntensity: 1.5, transparent: true, opacity: .8 }), 0, .81)); },
  filter(g) { g.add(lathe([[.03, .1], [.36, .62], [.38, .65]], std('#f4f0e4', .95, 0, { side: THREE.DoubleSide }))); },
  bucket(g, m, o, ctx) { g.add(lathe([[0, .02], [.3, .02], [.4, .7], [.43, .72]], std('#3d7fd1', .4, .2, { side: THREE.DoubleSide }))); if (ctx.mix) g.add(mixtureFill(o, ctx.mix, ctx.color, ctx.materials, .31, .05, .4)); else if (ctx.fill) g.add(liquid(ctx.fill, .34, .3, .4 * ctx.level, .05)); const h = new THREE.Mesh(new THREE.TorusGeometry(.41, .014, 8, 40, Math.PI), std('#aab0b8', .3, 1)); h.position.y = .68; g.add(h); }
};
const VESSELS = HEAT.VESSEL_TYPES;
// Inside size of each vessel: radius, bottom, liquid height and mouth height.
const INSIDE = { beaker: [.3, .04, .54, .96], flask: [.27, .04, .34, .98], 'test-tube': [.06, .13, .34, 1.01], 'graduated-cylinder': [.12, .07, .55, 1.33], jar: [.33, .04, .42, .9], bucket: [.3, .05, .4, .72], pan: [.4, .07, .1, .22], crucible: [.22, .08, .28, .5] };

// [shape, size, position, colour, z-tilt]
const EXTRA = {
  stopwatch: [['c',[.3,.1],[0,.3,0],'#d9dee7',0],['c',[.06,.12],[0,.65,0],'#e5484d',0],['b',[.03,.2,.03],[0,.4,.06],'#222831',0]],
  ruler: [['b',[1.4,.05,.18],[0,.03,0],'#e8c56a',0]],
  tripod: [['c',[.42,.05],[0,.7,0],'#59616e',0],['b',[.05,.75,.05],[-.3,.35,0],'#59616e',-.2],['b',[.05,.75,.05],[.3,.35,0],'#59616e',.2],['b',[.05,.72,.05],[0,.35,-.3],'#59616e',0]],
  bulb: [['s',[.28],[0,.55,0],'#ffe27a',0],['c',[.13,.28],[0,.18,0],'#8b94a3',0]],
  pendulum: [['b',[.7,.06,.4],[0,.03,0],'#7a5b3d',0],['b',[.05,1.1,.05],[-.3,.58,0],'#8b94a3',0],['b',[.5,.05,.05],[-.07,1.12,0],'#8b94a3',0],['b',[.012,.65,.012],[.15,.8,0],'#222831',0],['s',[.13],[.15,.42,0],'#c79a3b',0]],
  weights: [['c',[.3,.14],[0,.07,0],'#59616e',0],['c',[.23,.14],[0,.22,0],'#6d7787',0],['c',[.16,.14],[0,.37,0],'#8b94a3',0]],
  'petri-dish': [['c',[.42,.09],[0,.05,0],'#bfe4f5',0],['c',[.34,.03],[0,.1,0],'#8fd18a',0]],
  microscope: [['b',[.55,.1,.4],[0,.05,0],'#2d3440',0],['b',[.1,.7,.12],[-.18,.45,0],'#2d3440',0],['c',[.09,.55],[0,.72,0],'#d9dee7',.5],['b',[.34,.04,.3],[.03,.36,0],'#59616e',0]],
  'tuning-fork': [['b',[.06,.4,.06],[0,.2,0],'#aab3c0',0],['b',[.26,.06,.06],[0,.42,0],'#aab3c0',0],['b',[.06,.55,.06],[-.1,.7,0],'#aab3c0',0],['b',[.06,.55,.06],[.1,.7,0],'#aab3c0',0]],
  globe: [['c',[.25,.06],[0,.03,0],'#7a5b3d',0],['c',[.04,.3],[0,.2,0],'#c79a3b',0],['s',[.32],[0,.65,0],'#2f7fd1',0]],
  'test-rack': [['b',[.9,.07,.28],[0,.04,0],'#7a5b3d',0],['b',[.9,.07,.28],[0,.4,0],'#7a5b3d',0],['c',[.07,.6],[-.25,.4,0],'#bfe4f5',0],['c',[.07,.6],[0,.4,0],'#f3a6b8',0],['c',[.07,.6],[.25,.4,0],'#a9e3b0',0]]
};
function buildExtra(parts) {
  const g = new THREE.Group();
  for (const [k, s, p, c, tilt] of parts) {
    const geo = k === 'b' ? new THREE.BoxGeometry(...s) : k === 's' ? new THREE.SphereGeometry(s[0], 20, 14) : new THREE.CylinderGeometry(s[0], s[0], s[1], 20);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .4, metalness: .25 }));
    m.position.set(...p); m.rotation.z = tilt; m.castShadow = true; g.add(m);
  }
  return g;
}

const spillStart = new Map();
// Liquids run out into a thin uneven puddle; loose solids pile into a cone (about 34 degrees).
function buildSpill(o, mat, color, materials) {
  const g = new THREE.Group(), wet = mat?.state === 'Liquid' || (mat?.parts || []).some(k => materials?.[k]?.state === 'Liquid');
  if (!spillStart.has(o.id)) spillStart.set(o.id, performance.now());
  const R = Math.min(1.5, .35 + Math.cbrt(o.mass || 1) * .28) * (wet ? 1.25 : .8);
  const geo = wet ? new THREE.CylinderGeometry(R, R, .025, 64) : new THREE.ConeGeometry(R, R * .67, 48, 8);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = wet ? 1 + .18 * Math.sin(3 * a) + .1 * Math.sin(7 * a + 1) : 1 + .05 * Math.sin(9 * a + p.getY(i) * 30);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: wet ? .08 : .95, transparent: wet, opacity: wet ? .8 : 1 }));
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.035, .025, 1, 10), m.material);
  stream.position.y = .5; m.receiveShadow = true;
  m.onBeforeRender = () => {
    const t = Math.min(1, (performance.now() - spillStart.get(o.id)) / 2800), s = Math.max(.05, Math.sqrt(t)), h = wet ? 1 : s;
    m.scale.set(s, h, s); m.position.y = wet ? .015 : R * .335 * h; m.updateMatrixWorld(); stream.visible = t < .9;
  };
  g.add(m, stream); return g;
}

function buildObject(o, mat, color, hot, materials) {
  if (o.type === 'spill') return buildSpill(o, mat, color, materials);
  if (EXTRA[o.type]) return buildExtra(EXTRA[o.type]);
  const g = new THREE.Group(), liq = HEAT.liquidOf(o, materials || {});
  const mix = mat?.parts && materials && VESSELS.includes(o.type) ? mat : null;
  let fill = '', level = liq ? liq.level : 1;
  if (VESSELS.includes(o.type) && !mix) {
    if (o.contents === 'water') fill = o.type === 'flask' ? '#2fb567' : '#3b9fe0';
    else if (['water', 'oil', 'fuel'].includes(o.material)) fill = PRESET[o.material].color;
    if (level <= .012) fill = '';
  }
  (BUILD[o.type] || BUILD.cube)(g, surface(o, mat, color), o, { fill, level: Math.max(.02, level), hot, mix, color, materials });
  // A loose drop or puddle shrinks as it evaporates.
  if (!VESSELS.includes(o.type) && liq && !mat?.parts) { const k = Math.sqrt(Math.max(0, level)); for (const c of g.children) { c.scale.x *= k; c.scale.z *= k; c.visible = level > .02; } }
  if (o.burning) {
    const flame = new THREE.Group(); flame.name = 'flame';
    for (let i = 0; i < 9; i++) {
      const big = i === 0, a = i * 2.4, d = big ? 0 : .1 + (i % 4) * .065;
      for (const [r, h, c, op] of [[big ? .26 : .11, big ? .9 : .42 + (i % 3) * .1, '#ff6a12', .72], [big ? .13 : .055, big ? .55 : .24, '#ffd54a', .92]]) {
        const cone = mesh(new THREE.ConeGeometry(r, h, 14, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }), Math.cos(a) * d, h / 2, Math.sin(a) * d);
        cone.userData.seed = i; flame.add(cone);
      }
    }
    flame.position.y = VESSELS.includes(o.type) ? (INSIDE[o.type]?.[3] || .8) * .6 : .25; g.add(flame);
  }
  return g;
}

/* ---------- heating effects: bubbles, steam, smoke, glow, readout ---------- */
let soft;
function softTex() {
  if (soft) return soft;
  soft = canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  return soft;
}
const effects = new Map(); // object id -> effect group
function puffs(group, n) {
  return Array.from({ length: n }, (_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; group.add(sp); return { sp, age: i / n * 1.9, a: Math.random() * 6.28, d: Math.random(), on: false }; });
}
function makeEffect() {
  const group = new THREE.Group();
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: .8, depthWrite: false }), 60);
  bubbles.count = 0; bubbles.renderOrder = 3; bubbles.frustumCulled = false; group.add(bubbles);
  scene.add(group);
  return { group, bubbles, seeds: Array.from({ length: 60 }, () => ({ a: Math.random() * 6.28, d: Math.sqrt(Math.random()), y: Math.random(), v: .7 + Math.random() * .8, k: .6 + Math.random() * .8 })), steam: puffs(group, 26), smoke: puffs(group, 16), tag: null, text: '' };
}
function dropEffect(e) { scene.remove(e.group); e.bubbles.geometry.dispose(); e.bubbles.material.dispose(); e.bubbles.dispose(); for (const p of [...e.steam, ...e.smoke]) p.sp.material.dispose(); if (e.tag) { e.tag.material.map.dispose(); e.tag.material.dispose(); } }
function flow(list, amount, dt, color, radius, y0, rise, grow, opacity) {
  for (const p of list) {
    p.age += dt;
    if (p.age > 1.9) { p.age %= 1.9; p.on = Math.random() < amount; p.a = Math.random() * 6.28; p.d = Math.random(); }
    const t = p.age / 1.9;
    p.sp.visible = p.on && amount > 0;
    if (!p.sp.visible) continue;
    const spread = radius * p.d * .8 + t * .12;
    p.sp.position.set(Math.cos(p.a + t * 2) * spread, y0 + t * rise, Math.sin(p.a + t * 2) * spread);
    p.sp.scale.setScalar(.12 + t * grow);
    p.sp.material.opacity = opacity * Math.min(1, t * 5) * (1 - t) * (.45 + amount * .55);
    p.sp.material.color.set(color);
  }
}
const GLOW = [[450, '#1a0000'], [600, '#7a1200'], [850, '#e03a00'], [1100, '#ff8a10'], [1350, '#ffc84a'], [1600, '#fff1c4']];
function glowColor(T) { let i = 0; while (i < GLOW.length - 2 && T > GLOW[i + 1][0]) i++; const [a, ca] = GLOW[i], [b, cb] = GLOW[i + 1]; return new THREE.Color(ca).lerp(new THREE.Color(cb), Math.max(0, Math.min(1, (T - a) / (b - a)))); }
function paintHeat(group, o) {
  const T = o.temperature, char = o.char || 0, hotNow = T > 450 && !o.burning;
  group.traverse(c => {
    const m = c.material;
    if (!c.isMesh || !m || !m.emissive || m.transparent || c.parent?.name === 'flame') return;
    if (!m.userData.c0) { m.userData.c0 = m.color.clone(); m.userData.e0 = m.emissive.clone(); m.userData.i0 = m.emissiveIntensity; }
    m.color.copy(m.userData.c0); if (char > 0) m.color.lerp(new THREE.Color(o.ash ? '#8b8b88' : '#17110d'), char * .88);
    if (hotNow) { m.emissive.copy(glowColor(T)); m.emissiveIntensity = Math.min(1.35, (T - 450) / 650); }
    else { m.emissive.copy(m.userData.e0); m.emissiveIntensity = m.userData.i0; }
  });
}
function heatEffect(n, o, materials, dt, dark, showTag) {
  const look = HEAT.look(o, materials), vessel = VESSELS.includes(o.type);
  const relevant = look.busy || Math.abs(look.temperature - 22) > 6 || (look.liquid && look.liquid.level < .99);
  let e = effects.get(o.id);
  if (!relevant) { if (e) { dropEffect(e); effects.delete(o.id); } return false; }
  if (!e) { e = makeEffect(); effects.set(o.id, e); }
  e.group.position.set(o.x, o.y, o.z); e.group.scale.setScalar(o.size); e.group.visible = true;
  const [r, bottom, height, mouth] = vessel ? (INSIDE[o.type] || INSIDE.beaker) : [.42, .03, .05, .12];
  const level = look.liquid ? look.liquid.level : 1, top = bottom + height * Math.max(.04, level);
  // Bubbles start small on the bottom, then the whole liquid boils.
  const count = look.wet ? Math.round(Math.max(look.boil * 60, look.simmer * 16) * fx.detail) : 0, size = Math.min(1, r / .3);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const s = e.seeds[i]; s.y += dt * s.v * (.45 + look.boil * 1.3); if (s.y > 1) { s.y %= 1; s.a = Math.random() * 6.28; s.d = Math.sqrt(Math.random()); }
    const rad = s.d * r * .9, y = bottom + (top - bottom) * (look.boil > 0 ? s.y : s.y * s.y * .7);
    dummy.position.set(Math.cos(s.a) * rad + Math.sin(s.y * 14 + i) * .008, y, Math.sin(s.a) * rad);
    dummy.scale.setScalar((.008 + .026 * s.k * look.boil * s.y + .006 * s.k) * size);
    dummy.updateMatrix(); e.bubbles.setMatrixAt(i, dummy.matrix);
  }
  e.bubbles.count = count; e.bubbles.instanceMatrix.needsUpdate = true;
  flow(e.steam, look.steam, dt, dark ? '#e9f1f8' : '#aebfce', r, look.wet ? mouth - .1 : .2, 1.05, .42, dark ? .7 : .8);
  flow(e.smoke, look.smoke, dt, o.burning ? '#3e3c3c' : '#77736f', r, mouth + (o.burning ? .45 : 0), 1.2, .5, .62);
  if (look.boil > .05 && n.liquids.length) { n.wave.amp = Math.max(n.wave.amp, .018 + .025 * look.boil); }
  const wet = look.liquid && look.liquid.type === 'water' ? 'paani' : look.liquid?.type === 'oil' ? 'tel' : 'fuel';
  const text = showTag ? Math.round(look.temperature) + ' °C' + (look.liquid ? ' · ' + wet + ' ' + Math.round(look.liquid.level * 100) + '%' : '') : '';
  if (text !== e.text) {
    if (e.tag) { e.group.remove(e.tag); e.tag.material.map.dispose(); e.tag.material.dispose(); e.tag = null; }
    if (text) { e.tag = label(text, look.temperature >= 100 ? '#ffcf8a' : '#ffffff', .15); e.tag.scale.multiplyScalar(1 / o.size); e.group.add(e.tag); }
    e.text = text;
  }
  if (e.tag) e.tag.position.set(0, Math.max(mouth, .9) + .42, 0);
  return look.busy;
}

/* ---------- burner flame under the sample ---------- */
let burner, fireLight;
function makeBurner() {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.33, .025, 10, 48), std('#565d66', .35, .9)); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.userData.tongues = Array.from({ length: 18 }, (_, i) => {
    const t = new THREE.Group(), a = i / 18 * Math.PI * 2;
    for (const [r, h, c, op] of [[.048, .2, '#ff7a14', .6], [.028, .12, '#ffe071', .85], [.042, .085, '#2b74ff', .95]]) {
      const geo = new THREE.ConeGeometry(r, h, 12, 1, true); geo.translate(0, h / 2, 0);
      t.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })));
    }
    t.position.set(Math.cos(a) * .33, .01, Math.sin(a) * .33); t.rotation.z = -Math.cos(a) * .2; t.rotation.x = Math.sin(a) * .2; g.add(t); return t;
  });
  g.position.set(1.2, 1.125, .18); g.visible = false; return g;
}
function flicker(now, power) {
  burner.userData.tongues.forEach((t, i) => t.scale.set(1, power * (.82 + .2 * Math.sin(now / 70 + i * 2.1) + .1 * Math.sin(now / 37 + i * 5)), 1));
}

/* ---------- optics bench: light follows the real position of prism and lens ---------- */
let optics = null, opticsKey = '';
function buildOptics(here) {
  if (optics) { scene.remove(optics); disposeGroup(optics); }
  optics = new THREE.Group(); scene.add(optics);
  const prism = here.find(o => o.type === 'prism'), lens = here.find(o => o.type === 'lens'), Y = 1.02;
  const line = (a, b, c, r = .011, op = .95) => {
    for (const [rr, oo] of [[r, op], [r * 3.2, op * .2]]) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, va.distanceTo(vb), 8, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: oo, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.position.copy(va).add(vb).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize()); optics.add(m);
    }
  };
  const source = (z, name) => {
    optics.add(box(.36, .2, .24, std('#2a2f37', .4, .7), -2.02, Y - .1, z, .04), box(.3, .12, .2, std('#3a414c', .5, .6), -2.02, .78, z), box(.02, .1, .06, new THREE.MeshBasicMaterial({ color: '#fff6c9' }), -1.83, Y - .05, z));
    const t = label(name, '#ffe9a8', .11); t.position.set(-1.95, Y + .28, z); optics.add(t);
  };
  const screen = (z, w) => optics.add(box(.04, .62, w, std('#eef0f2', .9), 2.02, .78, z, .008));
  const px = prism ? prism.x : 0, pz = prism ? prism.z : -.2, ps = prism ? prism.size : .6;
  if (prism) {
    source(pz, 'Safed roshni');
    const inX = px - .24 * ps, outX = px + .24 * ps;
    line([-1.84, Y, pz], [inX, Y, pz], '#ffffff', .016);
    line([inX, Y, pz], [outX, Y, pz - .06 * ps], '#ffffff', .014, .6);
    const colours = ['#ff2b2b', '#ff8a1f', '#ffe11f', '#33e05a', '#22cfff', '#3b6bff', '#a14bff'], zs = [];
    colours.forEach((c, i) => { const z = pz - .06 * ps - (.3 + i * .075) * Math.max(.2, 2 - outX) / 2; zs.push(z); line([outX, Y, pz - .06 * ps], [1.99, Y, z], c, .009); optics.add(box(.008, .26, .05, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), 1.995, Y - .13, z, .002)); });
    screen((zs[0] + zs[6]) / 2, .75);
    const t = label('Spectrum: 7 rang', '#ffffff', .11); t.position.set(1.75, 1.62, (zs[0] + zs[6]) / 2); optics.add(t);
  }
  if (lens) {
    const lz = lens.z, lx = lens.x, focus = lx + .62, mid = lens.y + .5 * lens.size;
    source(lz, 'Samaantar kirne');
    for (const d of [-2, -1, 0, 1, 2]) {
      const z = lz + d * .07 * lens.size / .72;
      line([-1.84, Y, z], [lx, Y, z], '#ffd166', .006);
      line([lx, Y, z], [focus, Y, lz], '#ffd166', .006);
      line([focus, Y, lz], [1.99, Y, lz - (z - lz) * (1.99 - focus) / (focus - lx)], '#ffd166', .006, .6);
    }
    optics.add(box(.06, Math.max(.02, mid - .78 - .2), .06, std('#4b525b', .4, .6), lx, .78, lz), mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }), focus, Y, lz));
    const t = label('Focus (F)', '#ffd166', .11); t.position.set(focus, Y + .26, lz); optics.add(t);
    screen(lz, .5);
  }
}

/* ---------- room decoration that matches the chosen environment ---------- */
function poster(title, lines, accent) {
  const t = canvasTexture(1024, 512, (g, w, h) => {
    g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, 0, w, 104);
    g.fillStyle = '#fff'; g.font = 'bold 56px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(title, 44, 56);
    g.fillStyle = '#1f2a3d'; g.font = '42px system-ui,sans-serif'; lines.forEach((x, i) => g.fillText(x, 44, 180 + i * 82));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: t, color: '#c9ced6' }));
  return m;
}
function decorate(g, envName, room) {
  if (room === 'bench' && envName === 'chemistry') { const st = std('#aab2bc', .3, .9); g.add(box(.4, .04, .3, std('#2b2f35', .5, .6), -1.8, .78, -.6), cyl(.02, .02, 1.3, st, -1.9, .82, -.6), box(.36, .03, .04, st, -1.74, 1.85, -.6), cyl(.035, .035, .85, glass('#d8eef7', .4), -1.58, 1.15, -.6), cyl(.028, .028, .5, std('#7c3aed', .3, 0, { transparent: true, opacity: .8 }), -1.58, 1.18, -.6)); }
}

function disposeGroup(g) { g.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map && n.material.map !== woodTex && n.material.map !== soft && !n.material.map.userData.keep) n.material.map.dispose(); n.material.dispose(); } if (n.isInstancedMesh) n.dispose(); }); }

function buildRoom(world, dark) {
  if (roomGroup) { scene.remove(roomGroup); disposeGroup(roomGroup); }
  const room = world.room, g = roomGroup = new THREE.Group();
  const lab = buildLab(world, dark); g.add(lab.group); g.userData.walls = lab.walls;
  const night = dark || world.environment === 'optics';
  scene.environmentIntensity = night ? .42 : .9; scene.children.find(c => c.isHemisphereLight).intensity = night ? .3 : .5; sun.intensity = night ? 1.35 : 1.7;
  if (room === 'mixing') for (const [x, c] of [[-1.5, '#d8bd80'], [-.95, '#7a5c42'], [-.4, '#8d9294']]) { g.add(box(.46, .1, .34, std('#cfd5db', .3, .9), x, .78, -.66)); g.add(box(.4, .05, .28, std(c, 1), x, .86, -.66)); }
  if (room === 'heating') {
    // Hot plate surface sits at y = 1.12 to match the simulation support height.
    g.add(box(1.2, .29, 1, std('#e4e7eb', .35, .25), 1.2, .78, .18, .07));
    const plate = std('#2b2f35', .35, .8); if (world.heaterOn) { plate.emissive = new THREE.Color('#ff4a17'); plate.emissiveIntensity = .85; }
    g.add(cyl(.42, .43, .05, plate, 1.2, 1.07, .18));
    for (const x of [.9, 1.5]) { const k = cyl(.07, .07, .06, std('#30343b', .4)); k.rotation.x = Math.PI / 2; k.position.set(x, .93, .7); g.add(k); }
  }
  decorate(g, world.environment, room);
  scene.add(g);
}

function makeScene() {
  const s = new THREE.Scene();
  s.environment = env;
  s.add(new THREE.HemisphereLight('#ffffff', '#9aa4b0', .45));
  const d = new THREE.DirectionalLight('#fff6ea', 1.7); d.position.set(3.2, 6, 2.6); s.add(d);
  return [s, d];
}
function init(canvas) {
  if (renderer) return true;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  [scene, sun] = makeScene(); scene.background = new THREE.Color('#dfe3e7');
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 16 }); sun.shadow.radius = 4; sun.shadow.bias = -.0005;
  camera = new THREE.PerspectiveCamera(38, 1, .1, 60);
  halo = new THREE.Mesh(new THREE.RingGeometry(.92, 1.06, 56), new THREE.MeshBasicMaterial({ color: '#2f9bff', transparent: true, opacity: .9, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; scene.add(halo);
  burner = makeBurner(); scene.add(burner);
  fireLight = new THREE.PointLight('#ff8a30', 0, 4, 2); fireLight.position.set(1.2, 1.45, .5); scene.add(fireLight);
  roomKey = ''; nodes.clear();
  canvas.addEventListener('webglcontextrestored', () => { roomKey = ''; fx.sig = ''; fx.scenery = ''; });
  return true;
}

const fx = { drops: [], last: 0, sig: '', scale: 1, slow: 0, fast: 0, frames: 0, vp: null, busy: false, changed: 0, sharp: false, drawn: 0, detail: 1, noShadow: false };
const newWave = o => ({ tx: 0, tz: 0, vx: 0, vz: 0, amp: 0, phase: 0, px: o.x, py: o.y, pz: o.z, ux: 0, uy: 0, uz: 0 });
function splash(x, y, z, color, power) {
  for (let i = 0; i < Math.min(16, power * 3); i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.018 + Math.random() * .014, 6, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85 }));
    const a = Math.random() * Math.PI * 2, v = .25 + Math.random() * .5; m.position.set(x + Math.cos(a) * .1, y, z + Math.sin(a) * .1);
    scene.add(m); fx.drops.push({ m, vx: Math.cos(a) * v, vy: 1 + Math.random() * power * .3, vz: Math.sin(a) * v, floor: y - .5, life: .9 });
  }
}
// Returns true while something is still moving on its own.
function animateNode(n, o, dt, now) {
  let busy = false;
  if (n.liquids.length) {
    const w = n.wave;
    if (dt > 0) {
      const ux = (o.x - w.px) / dt, uy = (o.y - w.py) / dt, uz = (o.z - w.pz) / dt, clamp = v => Math.max(-6, Math.min(6, v));
      w.vx -= clamp(ux - w.ux) * .9; w.vz -= clamp(uz - w.uz) * .9;
      const hit = uy - w.uy;
      if (hit > .8 && w.uy < -.8) { w.amp = Math.min(.075, w.amp + hit * .014); w.vx += (Math.random() - .5) * hit * .5; w.vz += (Math.random() - .5) * hit * .5; if (hit > 3 && n.fill) splash(o.x, o.y + o.size * .75, o.z, n.fill, hit); }
      w.ux = ux; w.uy = uy; w.uz = uz; w.px = o.x; w.py = o.y; w.pz = o.z;
      for (const k of ['x', 'z']) { w['v' + k] += (-90 * w['t' + k] - 2.6 * w['v' + k]) * dt; w['t' + k] = Math.max(-.6, Math.min(.6, w['t' + k] + w['v' + k] * dt)); }
      w.amp *= Math.exp(-1.5 * dt); w.phase += dt * 13;
    }
    const live = Math.abs(w.tx) + Math.abs(w.tz) + Math.abs(w.vx) * .1 + Math.abs(w.vz) * .1 + w.amp > .004;
    if (live || n.wavy) { if (!live) w.tx = w.tz = w.amp = w.vx = w.vz = 0; for (const l of n.liquids) shapeLiquid(l, w); n.wavy = live; busy = live; }
  }
  for (const m of n.particles) {
    const d = m.userData, q = new THREE.Object3D();
    const put = (p, i) => { q.position.set(Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r); q.updateMatrix(); m.setMatrixAt(i, q.matrix); };
    if (d.rise) { d.p.forEach((p, i) => { p.y += dt * (.12 + (i % 5) * .03); if (p.y > d.rise[1]) p.y = d.rise[0]; put(p, i); }); busy = true; m.instanceMatrix.needsUpdate = true; }
    else if (d.settle !== undefined && !d.done) { let moving = false; d.p.forEach((p, i) => { const floor = d.settle + (i % 9) * .008; if (p.y > floor) { p.y = Math.max(floor, p.y - dt * .045); moving = true; } put(p, i); }); d.done = !moving; m.instanceMatrix.needsUpdate = true; busy = busy || moving; }
  }
  if (n.pour) busy = animatePour(n, now) || busy;
  return busy;
}
let pending = null;
function mix(id, colorA, colorB) { pending = { id, colorA, colorB }; fx.sig = ''; }
function startPour(n, p, now) {
  const rig = new THREE.Group(), cups = [], fill = n.group.children.find(c => c.isGroup);
  for (const [side, color] of [[-1, p.colorA], [1, p.colorB]]) {
    const cup = new THREE.Group(); cup.add(lathe([[0, 0], [.14, .005], [.15, .3], [.17, .33]], glass()), liquid(color, .135, .13, .2, .02, .85, false));
    cup.position.set(side * .62, 1.3, 0);
    const stream = mesh(new THREE.CylinderGeometry(.022, .016, 1, 10), new THREE.MeshStandardMaterial({ color, roughness: .15, transparent: true, opacity: .85 }));
    rig.add(cup, stream); cups.push({ cup, stream, side });
  }
  n.group.add(rig); n.pour = { t0: now, rig, cups, fill };
}
function animatePour(n, now) {
  const { t0, rig, cups, fill } = n.pour, t = (now - t0) / 1000, ease = v => Math.max(0, Math.min(1, v));
  for (const c of cups) {
    c.cup.rotation.z = c.side * 1.9 * (ease(t / .6) - ease((t - 2.2) / .5));
    c.stream.visible = t > .55 && t < 2.2;
    if (c.stream.visible) { const a = new THREE.Vector3(c.side * .36, 1.37, 0), d = new THREE.Vector3(c.side * .08, .25 + .3 * ease((t - .55) / 1.65), 0).sub(a); c.stream.position.copy(a).addScaledVector(d, .5); c.stream.scale.y = d.length(); c.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); }
  }
  if (fill) { fill.scale.y = .02 + .98 * ease((t - .7) / 1.6); fill.rotation.y = t < 3 ? Math.sin(t * 5) * 1.6 * (1 - ease(t - 2)) : 0; }
  if (t > .7 && t < 2.6) n.wave.amp = Math.max(n.wave.amp, .035);
  if (t > 3) { n.group.remove(rig); disposeGroup(rig); if (fill) { fill.scale.y = 1; fill.rotation.y = 0; } n.pour = null; return false; }
  return true;
}

/* ---------- law experiments ---------- */
let exp = null;
function label(text, color = '#ffffff', size = .16) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.scale(2, 2);
  x.fillStyle = 'rgba(15,23,42,.82)'; x.fillRect(4, 6, 248, 52); x.fillStyle = color; x.font = 'bold 30px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33, 232);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(size * 4, size, 1); sp.renderOrder = 9; return sp;
}
function arrow(color) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color });
  const shaft = mesh(new THREE.CylinderGeometry(.025, .025, 1, 10), m), head = mesh(new THREE.ConeGeometry(.07, .16, 14), m); shaft.castShadow = head.castShadow = false; g.add(shaft, head);
  g.set = (x, y, z, dx, dy) => { const len = Math.hypot(dx, dy); g.visible = len > .03; if (!g.visible) return; g.position.set(x, y, z); g.rotation.z = Math.atan2(-dx, dy); shaft.scale.y = Math.max(.01, len - .14); shaft.position.y = Math.max(.005, (len - .14) / 2); head.position.y = len - .08; };
  return g;
}
const RED = () => std('#d9363e', .35, .2), BLUE = () => std('#2f6fdd', .35, .2), STEEL = () => std('#c3c7cc', .22, 1), DARK = () => std('#3b4252', .5, .5), WOOD = () => std('#ffffff', .55, 0, { map: wood() });
function cart(mat) { const g = new THREE.Group(); g.add(box(.5, .18, .34, mat, 0, .09, 0, .04)); for (const x of [-.17, .17]) for (const z of [-.18, .18]) { const w = cyl(.07, .07, .05, DARK()); w.rotation.x = Math.PI / 2; w.position.set(x, .07, z); g.add(w); } return g; }
const rod = (mat, r = .012) => mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat);
function between(m, a, b) { const d = new THREE.Vector3().subVectors(b, a); m.position.copy(a).addScaledVector(d, .5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TOP = .78;
function track(g, len = 4.1) { g.add(box(len, .05, .42, std('#8d97a8', .35, .8), 0, TOP)); for (let i = 0; i <= 10; i++) g.add(box(.012, .012, .42, std('#f8fafc', .5), -len / 2 + .05 + i * (len - .1) / 10, TOP + .05)); }
function stand(g, h) { for (const x of [-.75, .75]) g.add(cyl(.035, .035, h, STEEL(), x, TOP, -.25)); g.add(box(1.6, .07, .07, STEEL(), 0, TOP + h - .04, -.25), box(.07, .05, .3, STEEL(), 0, TOP + h - .04, -.12)); }
function coil(turns, r, mat) { const pts = []; for (let i = 0; i <= turns * 16; i++) { const a = i / 16 * Math.PI * 2; pts.push([Math.cos(a) * r, i / (turns * 16), Math.sin(a) * r]); } return tube(pts, .012, mat); }

// Each entry builds its apparatus once and returns update(state, params).
const EXPVIEW = {
  newton1(g) { track(g); const c = cart(RED()), v = arrow('#22c55e'), fr = arrow('#f59e0b'), l = label('speed'), l2 = label('friction', '#fbbf24', .13); g.add(c, v, fr, l, l2);
    return (s, p) => { const x = ((s.x * .6 + 1.75) % 3.5) - 1.75; c.position.set(x, TOP + .05, 0); v.set(x, TOP + .42, 0, s.v * .3, 0); l.position.set(x, TOP + .65, 0); l.visible = s.v > 0; fr.set(x, TOP + .16, .25, s.v > 0 ? -p.mu * 2.2 : 0, 0); l2.visible = fr.visible; l2.position.set(x - .4, TOP + .02, .45); }; },
  newton2(g) { track(g); const c = cart(BLUE()), a = arrow('#ef4444'), l = label('bal F', '#fca5a5', .13), w = []; for (let i = 0; i < 9; i++) { const b = box(.15, .08, .2, STEEL()); w.push(b); c.add(b); } g.add(c, a, l);
    return (s, p) => { const x = -1.75 + s.x * .35; c.position.set(x, TOP + .05, 0); w.forEach((b, i) => { b.visible = i < Math.round(p.m) - 1; b.position.set((i % 3 - 1) * .16, .31 + Math.floor(i / 3) * .085, 0); }); a.set(x + .27, TOP + .2, 0, p.F * .05, 0); l.position.set(x + .5 + p.F * .025, TOP + .42, 0); }; },
  newton3(g) { track(g); const a = cart(RED()), b = cart(BLUE()), sp = coil(7, .09, STEEL()), fa = arrow('#ef4444'), fb = arrow('#3b82f6'), la = label('−F', '#fca5a5'), lb = label('+F', '#93c5fd'); sp.rotation.z = -Math.PI / 2; g.add(a, b, sp, fa, fb, la, lb);
    return s => { const x1 = -.34 + Math.max(-1.45, s.x1 * .6), x2 = .34 + Math.min(1.45, s.x2 * .6); a.position.set(x1, TOP + .05, 0); b.position.set(x2, TOP + .05, 0); sp.position.set(x1 + .25, TOP + .2, 0); sp.scale.y = Math.max(.02, Math.min(.5, x2 - x1 - .5)); const push = s.F > 0; fa.set(x1, TOP + .42, 0, push ? -.55 : s.v1 * .25, 0); fb.set(x2, TOP + .42, 0, push ? .55 : s.v2 * .25, 0); la.visible = lb.visible = push; la.position.set(x1 - .3, TOP + .66, 0); lb.position.set(x2 + .3, TOP + .66, 0); }; },
  freefall(g) { const H = 2; g.add(box(.05, H + .1, .05, WOOD(), -1.1, TOP, -.1)); for (let i = 0; i <= 10; i++) g.add(box(.18, .012, .02, DARK(), -1.02, TOP + i * H / 10, -.1));
    const b = ball(.13, STEEL()), f = new THREE.Group(), q = mesh(new THREE.SphereGeometry(.14, 16, 10), std('#f8fafc', .9)); q.scale.set(.45, 1.15, .12); f.add(q, box(.014, .34, .014, std('#b08968', .8), 0, -.19)); const l1 = label('Gend', '#fff', .13), l2 = label('Pankh', '#fff', .13); g.add(b, f, l1, l2);
    return (s, p) => { const y1 = TOP + .13 + s.y1 / p.h * H, y2 = TOP + .19 + s.y2 / p.h * H; b.position.set(-.4, y1, 0); f.position.set(.4, y2, 0); f.rotation.z = p.air && s.y2 > 0 ? Math.sin(s.t * 5) * .5 : 0; l1.position.set(-.4, y1 + .3, 0); l2.position.set(.4, y2 + .34, 0); }; },
  projectile(g) { const gun = new THREE.Group(); gun.add(cyl(.09, .09, .45, DARK())); gun.position.set(-1.8, TOP + .12, 0); g.add(gun, box(.3, .12, .3, WOOD(), -1.8, TOP)); const b = ball(.09, RED()), v = arrow('#22c55e'), dots = []; for (let i = 0; i < 90; i++) { const d = mesh(new THREE.SphereGeometry(.018, 6, 4), new THREE.MeshBasicMaterial({ color: '#f59e0b' })); d.castShadow = false; dots.push(d); g.add(d); } g.add(b, v); let n = 0, last = 1e9;
    return (s, p) => { const k = 3.6 / 20; gun.rotation.z = -(90 - p.a) * Math.PI / 180; const x = -1.8 + s.x * k, y = TOP + .12 + s.y * k; b.position.set(x, y, 0); if (s.t < last) { n = 0; dots.forEach(d => d.visible = false); } last = s.t; while (n < dots.length && s.t >= n * .04) { dots[n].position.set(x, y, 0); dots[n].visible = true; n++; } v.set(x, y, .06, s.done ? 0 : s.vx * .04, s.done ? 0 : s.vy * .04); }; },
  pendulum(g) { stand(g, 1.85); const str = rod(DARK(), .006), b = ball(.11, STEEL()); g.add(str, b); const pivot = V3(0, TOP + 1.81);
    return (s, p) => { const L = p.L * .8, e = V3(Math.sin(s.th) * L, pivot.y - Math.cos(s.th) * L); b.position.copy(e); between(str, pivot, e); }; },
  hooke(g) { stand(g, 1.85); const sp = coil(11, .1, STEEL()), w = new THREE.Group(), fa = arrow('#22c55e'), fg = arrow('#ef4444'), ref = box(.5, .008, .008, std('#f59e0b', .5), .35); w.add(cyl(.14, .14, .2, BLUE(), 0, -.2)); g.add(sp, w, fa, fg, ref);
    return (s, p) => { const top = TOP + 1.81, len = Math.max(.1, .4 + s.x * .45), k = .7 + p.m * .15; sp.position.set(0, top - len, 0); sp.scale.y = len; w.position.set(0, top - len, 0); w.scale.setScalar(k); ref.position.y = top - .4 - p.m * 9.8 / p.k * .45; fa.set(-.24, top - len - .1, 0, 0, Math.min(.6, p.k * Math.max(0, s.x) * .025)); fg.set(.24, top - len - .1, 0, 0, -Math.min(.6, p.m * 9.8 * .025)); }; },
  collision(g) { track(g, 5.4); const a = ball(.22, RED()), b = ball(.22, BLUE()), va = arrow('#ef4444'), vb = arrow('#3b82f6'); g.add(a, b, va, vb);
    return (s, p) => { const k = .8, ra = (.8 + p.m1 * .07) * .8, rb = (.8 + p.m2 * .07) * .8, gap = .22 * (ra + rb) - .44 * k; a.scale.setScalar(ra); b.scale.setScalar(rb); a.position.set(s.x1 * k - gap / 2, TOP + .05 + .22 * ra, 0); b.position.set(s.x2 * k + gap / 2, TOP + .05 + .22 * rb, 0); va.set(a.position.x, TOP + .7, 0, s.v1 * .25, 0); vb.set(b.position.x, TOP + .88, 0, s.v2 * .25, 0); }; },
  cradle(g) { for (const z of [-.3, .3]) { for (const x of [-.8, .8]) g.add(cyl(.025, .025, 1.55, STEEL(), x, TOP, z)); g.add(box(1.65, .05, .05, STEEL(), 0, TOP + 1.5, z)); } g.add(box(1.9, .05, .8, DARK(), 0, TOP));
    const items = [0, 1, 2, 3, 4].map(i => { const b = ball(.12, STEEL()), a = rod(DARK(), .005), c = rod(DARK(), .005); g.add(b, a, c); return { b, a, c, x: (i - 2) * .24 }; });
    return s => items.forEach((it, i) => { const e = V3(it.x + Math.sin(s.th[i]) * 1.1, TOP + 1.5 - Math.cos(s.th[i]) * 1.1); it.b.position.copy(e); between(it.a, V3(it.x, TOP + 1.52, -.3), e); between(it.c, V3(it.x, TOP + 1.52, .3), e); }); },
  incline(g) { const ramp = new THREE.Group(), block = box(.32, .22, .3, RED(), 0, 0, 0, .02), prop = rod(STEEL(), .03); ramp.add(box(3.2, .05, .5, WOOD(), -1.6, -.05), block); g.add(ramp, prop);
    return (s, p) => { const a = p.a * Math.PI / 180, lift = TOP + 3.2 * Math.sin(a) * 0 + .05; const low = V3(1.6 * Math.cos(a), lift); ramp.position.copy(low); ramp.rotation.z = -a; block.position.set(-3 + s.x * .7, .11, 0); const hx = low.x - 3.1 * Math.cos(a), hy = low.y + 3.1 * Math.sin(a); between(prop, V3(hx, TOP), V3(hx, Math.max(TOP + .02, hy - .06))); }; },
  archimedes(g) { const gl = glass('#d8eef7', .16); g.add(box(1.5, .04, .9, gl, 0, TOP)); for (const [w, d, x, z] of [[1.5, .03, 0, -.45], [1.5, .03, 0, .45], [.03, .9, -.75, 0], [.03, .9, .75, 0]]) g.add(box(w, 1.1, d, gl, x, TOP, z, .005));
    const water = mesh(new THREE.BoxGeometry(1.46, 1, .86, 24, 1, 8), new THREE.MeshStandardMaterial({ color: '#38a3e8', transparent: true, opacity: .45, depthWrite: false, roughness: .05 })); g.add(water);
    const blockMat = std('#c99a62', .5), b = box(.4, .4, .4, blockMat, 0, 0, 0, .03), up = arrow('#22c55e'), dn = arrow('#ef4444'); g.add(b, up, dn); const base = water.geometry.attributes.position.array.slice();
    return (s, p) => { const y = TOP + .04 + s.y; b.position.set(0, y + .2, 0); blockMat.color.set(p.d < 800 ? '#c99a62' : p.d < 1600 ? '#cf7b9a' : '#6b7280'); const level = .6 + .06 * s.sub, pos = water.geometry.attributes.position, wave = (s.splash || 0) * Math.exp(-s.t * .9); for (let i = 0; i < pos.count; i++) if (base[i * 3 + 1] > 0) pos.setY(i, .5 + Math.sin(base[i * 3] * 9 - s.t * 9) * wave * .09); pos.needsUpdate = true; water.geometry.computeVertexNormals(); water.scale.y = level; water.position.y = TOP + .04 + level / 2; up.set(-.34, y + .1, .48, 0, p.l * s.sub * .00045); dn.set(.34, y + .3, .48, 0, -p.d * .00022 - .08); }; },
  lever(g) { const beam = new THREE.Group(), pivot = TOP + .55; g.add(mesh(new THREE.ConeGeometry(.28, .52, 4), DARK(), 0, TOP + .26)); beam.position.y = pivot; beam.add(box(3.3, .07, .34, WOOD(), 0, -.01)); for (let i = -7; i <= 7; i++) beam.add(box(.01, .01, .34, DARK(), i * .2, .06)); const a = cyl(.18, .18, .25, RED()), b = cyl(.18, .18, .25, BLUE()); beam.add(a, b); g.add(beam);
    return (s, p) => { beam.rotation.z = s.a; for (const [m, d, n, side] of [[a, p.d1, p.m1, -1], [b, p.d2, p.m2, 1]]) { const k = .55 + Math.cbrt(n) * .3; m.scale.setScalar(k); m.position.set(side * d, .06 + .125 * k, 0); } }; },
  atwood(g) { stand(g, 1.85); const y = TOP + 1.55, wheel = new THREE.Group(), w = mesh(new THREE.CylinderGeometry(.2, .2, .07, 40), std('#c9a227', .3, .9)); w.rotation.x = Math.PI / 2; wheel.add(w, box(.3, .035, .02, DARK(), 0, -.018, .045), box(.035, .3, .02, DARK(), 0, -.15, .045)); wheel.position.set(0, y, 0); g.add(wheel, box(.06, .34, .06, STEEL(), 0, y, -.1), box(.06, .06, .34, STEEL(), 0, y + .28, -.11));
    const a = cyl(.13, .13, .22, RED()), b = cyl(.13, .13, .22, BLUE()), r1 = rod(DARK(), .007), r2 = rod(DARK(), .007); g.add(a, b, r1, r2);
    return (s, p) => { const base = y - .8; wheel.rotation.z = -s.d / .2; for (const [m, r, x, d, mass] of [[a, r1, -.2, s.d, p.m1], [b, r2, .2, -s.d, p.m2]]) { const k = .7 + mass * .08, h = base + d; m.scale.set(k, k, k); m.position.set(x, h, 0); between(r, V3(x, y), V3(x, h + .22 * k)); } }; },
  circular(g) { g.add(cyl(.05, .07, .45, STEEL(), 0, TOP)); const str = rod(DARK(), .008), b = ball(.11, RED()), path = mesh(new THREE.TorusGeometry(1, .006, 8, 96), new THREE.MeshBasicMaterial({ color: '#f59e0b' })); path.rotation.x = Math.PI / 2; path.castShadow = false;
    const vec = color => { const mat = new THREE.MeshBasicMaterial({ color }), line = rod(mat, .016), tip = mesh(new THREE.ConeGeometry(.05, .13, 14), mat); g.add(line, tip); return (from, to, on) => { line.visible = tip.visible = on; if (!on) return; between(line, from, to); tip.position.copy(to); tip.quaternion.setFromUnitVectors(V3(0, 1), to.clone().sub(from).normalize()); }; };
    const vel = vec('#22c55e'), force = vec('#ef4444'), lv = label('v', '#86efac', .12), lf = label('F', '#fca5a5', .12); g.add(str, b, path, lv, lf);
    return (s, p) => { const k = 1, y = TOP + .42, at = V3(s.x * k, y, s.z * k * .75); b.position.copy(at); path.position.y = y; path.scale.set(p.r * k, p.r * k * .75, 1); str.visible = !s.cut; between(str, V3(0, y), at); const t = V3(-Math.sin(s.th), 0, Math.cos(s.th) * .75).multiplyScalar(p.v * .13), v1 = at.clone().add(t); vel(at, v1, true); const c = at.clone().lerp(V3(0, y), .55); force(at, c, !s.cut); lv.position.copy(v1).y += .14; lf.position.copy(c).y += .14; lf.visible = !s.cut; }; },
  boyle(g) { const R = .42, H = 1.25, base = TOP + .08, gl = glass('#d8eef7', .22); g.add(cyl(R + .05, R + .05, .08, DARK(), 0, TOP, 0, 48)); const tube = mesh(new THREE.CylinderGeometry(R, R, H + .2, 48, 1, true), gl, 0, base + (H + .2) / 2); tube.castShadow = false; g.add(tube);
    const piston = cyl(R - .012, R - .012, .08, STEEL(), 0, 0, 0, 48), shaft = cyl(.04, .04, .32, STEEL()), top = cyl(.3, .3, .05, DARK()), weights = Array.from({ length: 10 }, (_, i) => box(.2, .055, .2, std(i % 2 ? '#475569' : '#64748b', .4, .7))); g.add(piston, shaft, top, ...weights);
    const dot = std('#38bdf8', .4), atoms = Array.from({ length: 46 }, () => { const m = mesh(new THREE.SphereGeometry(.028, 10, 8), dot); m.castShadow = false; g.add(m); return m; });
    const tri = v => 1 - Math.abs((v % 2) - 1);
    return (s, p) => { const h = H * s.V; piston.position.y = base + h + .04; shaft.position.y = base + h + .24; top.position.y = base + h + .42; weights.forEach((w, i) => { w.visible = i < p.m; w.position.set(i % 2 ? .11 : -.11, base + h + .47 + Math.floor(i / 2) * .058, 0); }); atoms.forEach((m, i) => { const a = i * 2.4, rr = (R - .05) * Math.sqrt(tri(i * .37 + s.t * (.5 + i % 5 * .13))); m.position.set(Math.cos(a + s.t * .4) * rr, base + .03 + tri(i * .618 + s.t * (.7 + i % 7 * .11)) * (h - .06), Math.sin(a + s.t * .4) * rr); }); }; },
  snell(g) { const mid = TOP + .7, block = mesh(new THREE.BoxGeometry(2, .66, .4), glass('#7cc4f0', .34), 0, mid - .33); block.castShadow = false; g.add(block);
    for (let i = 0; i < 9; i++) g.add(box(.012, .06, .012, DARK(), 0, mid - .6 + i * .15, .01));
    const beam = color => { const m = mesh(new THREE.CylinderGeometry(.017, .017, 1, 10), new THREE.MeshBasicMaterial({ color, toneMapped: false })); m.castShadow = false; g.add(m); return m; };
    const inc = beam('#ef4444'), ref = beam('#f97316'), bounce = beam('#fca5a5'), dot = mesh(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshBasicMaterial({ color: '#fde047', toneMapped: false })), li = label('i', '#fecaca', .13), lr = label('r', '#fed7aa', .13); g.add(dot, li, lr, box(.3, .14, .16, DARK()));
    const source = g.children[g.children.length - 1];
    return (s, p) => { const i = p.i * Math.PI / 180, r = Math.asin(Math.sin(i) / p.n), o = V3(0, mid, .22), from = V3(-Math.sin(i), mid + Math.cos(i), .22), to = V3(Math.sin(r) * .66 / Math.cos(r), mid - .66, .22), back = V3(Math.sin(i) * .6, mid + Math.cos(i) * .6, .22); if (Math.abs(to.x) > 1) to.lerp(o, 1 - 1 / Math.abs(to.x));
      between(inc, from, o); between(ref, o, to); between(bounce, o, back); bounce.scale.x = bounce.scale.z = .4; source.position.copy(from); source.rotation.z = i;
      const u = (s.t * .7) % 2; if (u < 1) dot.position.lerpVectors(from, o, u); else dot.position.lerpVectors(o, to, Math.min(1, (u - 1) * (2 - 1 / p.n))); li.position.set(-.16 - Math.sin(i / 2) * .12, mid + .34, .26); lr.position.set(.16 + Math.sin(r / 2) * .12, mid - .34, .26); }; },
  ohm(g) { const y0 = TOP + .34, y1 = TOP + 1.3, x = 1.15, z = 0; g.add(box(2.8, 1.45, .05, std('#e8edf3', .9), 0, TOP + .08, -.09));
    const corners = [V3(-x, y0, z), V3(x, y0, z), V3(x, y1, z), V3(-x, y1, z)], len = corners.map((c, i) => c.distanceTo(corners[(i + 1) % 4])), total = len.reduce((a, b) => a + b, 0);
    corners.forEach((c, i) => { const w = rod(std('#c2703d', .35, .9), .018); between(w, c, corners[(i + 1) % 4]); g.add(w); });
    g.add(box(.5, .26, .16, std('#1f6f4a', .5), 0, y0 - .13), box(.06, .12, .1, STEEL(), .28, y0 - .06), box(.55, .17, .15, std('#d8b37a', .7), x, (y0 + y1) / 2 - .08, 0, .05));
    for (const [dx, c] of [[-.14, '#7c2d12'], [0, '#111827'], [.14, '#dc2626']]) g.add(box(.05, .18, .16, std(c, .5), x + dx, (y0 + y1) / 2 - .085));
    const glow = new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#ffb020', transparent: true, opacity: .92, roughness: .2 }); g.add(ball(.17, glow, 0, y1 + .1), cyl(.08, .08, .1, STEEL(), 0, y1 - .08));
    const halo2 = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffc440', map: softTex(), transparent: true, depthWrite: false })); halo2.position.set(0, y1 + .1, .05); g.add(halo2);
    const charge = new THREE.MeshBasicMaterial({ color: '#2563eb' }), es = Array.from({ length: 28 }, () => { const m = mesh(new THREE.SphereGeometry(.033, 10, 8), charge); m.castShadow = false; g.add(m); return m; });
    const la = label('Battery', '#bbf7d0', .11), lb = label('Resistor', '#fed7aa', .11); la.position.set(0, y0 - .26, .15); lb.position.set(x, (y0 + y1) / 2 + .2, .15); g.add(la, lb);
    return (s, p) => { const power = Math.min(1, p.V * p.V / p.R / 36); glow.emissiveIntensity = .1 + power * 1.6; halo2.scale.setScalar(.3 + power * .9); halo2.material.opacity = power * .75; es.forEach((m, i) => { let d = (s.q + i / es.length * total) % total, k = 0; while (d > len[k]) d -= len[k++]; m.position.lerpVectors(corners[k], corners[(k + 1) % 4], d / len[k]); m.position.z = .03; }); }; },
  pascal(g) { const base = TOP + .06, liquid = std('#2f9bdc', .25, .1), wall = glass('#d8eef7', .22); g.add(box(1.9, .16, .42, liquid, -.05, base, 0, .05));
    const tube = (x, r, h) => { const m = mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), wall, x, base + .14 + h / 2); m.castShadow = false; g.add(m); };
    const x1 = -.75, x2 = .45; tube(x1, .14, .85); tube(x2, .45, .6);
    const c1 = cyl(.135, .135, 1, liquid), c2 = cyl(.44, .44, 1, liquid), p1 = cyl(.135, .135, .07, STEEL()), p2 = cyl(.44, .44, .08, STEEL(), 0, 0, 0, 48), shaft = cyl(.035, .035, .3, STEEL()), knob = box(.22, .08, .16, RED()), car = new THREE.Group();
    car.add(box(.62, .16, .34, BLUE(), 0, .08, 0, .05), box(.32, .14, .3, std('#bfe3ff', .2), -.02, .23, 0, .05)); for (const x of [-.2, .2]) for (const z of [-.18, .18]) { const w = cyl(.08, .08, .05, DARK()); w.rotation.x = Math.PI / 2; w.position.set(x, .08, z); car.add(w); } g.add(c1, c2, p1, p2, shaft, knob, car);
    return (s, p) => { const h1 = .62 - s.x * .45, h2 = .14 + s.x * .45 / p.k; c1.scale.y = h1; c2.scale.y = h2; c1.position.set(x1, base + .14 + h1 / 2, 0); c2.position.set(x2, base + .14 + h2 / 2, 0); p1.position.set(x1, base + .14 + h1 + .035, 0); shaft.position.set(x1, base + .14 + h1 + .22, 0); knob.position.set(x1, base + .14 + h1 + .4, 0); p2.position.set(x2, base + .14 + h2 + .04, 0); car.position.set(x2, base + .14 + h2 + .08, 0); }; },
  bernoulli(g) { const y = TOP + .36, wall = glass('#d8eef7', .24), water = std('#38a9e8', .3, 0, { transparent: true, opacity: .65 });
    const part = (r1, r2, len, x) => { const m = mesh(new THREE.CylinderGeometry(r1, r2, len, 36, 1, true), wall, x, y); m.rotation.z = Math.PI / 2; m.castShadow = false; g.add(m); return m; };
    const left = part(.22, .22, .7, -.75), neckL = part(.22, .22, .3, -.25), mid = part(.22, .22, .3, .05), neckR = part(.22, .22, .3, .35), right = part(.22, .22, .7, .85);
    for (const x of [-.95, 1.05]) g.add(box(.12, .18, .2, DARK(), x, TOP));
    const xs = [-.75, .05, .85], cols = xs.map(x => { const t = mesh(new THREE.CylinderGeometry(.055, .055, .95, 20, 1, true), wall, x, y + .66); t.castShadow = false; const c = cyl(.045, .045, 1, water); g.add(t, c); return c; });
    const dot = new THREE.MeshBasicMaterial({ color: '#1d4ed8' }), dots = Array.from({ length: 54 }, () => { const m = mesh(new THREE.SphereGeometry(.024, 8, 6), dot); m.castShadow = false; g.add(m); return m; });
    const body = mesh(new THREE.BufferGeometry(), std('#7dc4ee', .2, 0, { transparent: true, opacity: .42, depthWrite: false }), 0, y); body.rotation.z = -Math.PI / 2; body.castShadow = false; g.add(body);
    for (const x of [-1.1, 1.2]) { const rim = mesh(new THREE.TorusGeometry(.22, .016, 10, 40), STEEL(), x, y); rim.rotation.y = Math.PI / 2; g.add(rim); }
    let shape = 0;
    return (s, p) => { const rn = .22 / Math.sqrt(p.k); if (shape !== p.k) { shape = p.k; for (const [m, a, b, len] of [[neckL, rn, .22, .3], [mid, rn, rn, .3], [neckR, .22, rn, .3]]) { m.geometry.dispose(); m.geometry = new THREE.CylinderGeometry(a, b, len, 36, 1, true); } }
      const radius = x => x < -.4 ? .22 : x < -.1 ? .22 + (rn - .22) * (x + .4) / .3 : x < .2 ? rn : x < .5 ? rn + (.22 - rn) * (x - .2) / .3 : .22;
      if (body.userData.k !== p.k) { body.userData.k = p.k; body.geometry.dispose(); body.geometry = new THREE.LatheGeometry([[0, -1.1], [.21, -1.1], [.21, -.4], [rn - .01, -.1], [rn - .01, .2], [.21, .5], [.21, 1.2], [0, 1.2]].map(([r, x]) => new THREE.Vector2(r, x)), 36); }
      const drop = Math.min(.55, .5 * ((p.v * p.k) ** 2 - p.v ** 2) * .032);
      cols.forEach((c, i) => { const h = i === 1 ? .7 - drop : .7, from = y + radius(xs[i]) - .02; c.scale.y = h; c.position.set(xs[i], from + h / 2, 0); });
      // Positions follow travel time, so dots spread out and speed up in the narrow part.
      const times = [0]; for (let i = 1; i <= 60; i++) { const x = -1.1 + 2.3 * (i - .5) / 60; times.push(times[i - 1] + (2.3 / 60) * (radius(x) / .22) ** 2); }
      const T = times[60]; dots.forEach((m, n) => { const u = (s.t * p.v * .45 + (n / dots.length) * T) % T; let i = 1; while (i < 60 && times[i] < u) i++; const x = -1.1 + 2.3 * (i - 1 + (u - times[i - 1]) / (times[i] - times[i - 1])) / 60, r = radius(x) * (.2 + (n % 4) * .2); m.position.set(x, y + Math.sin(n * 2.4) * r, Math.cos(n * 2.4) * r); }); }; },
  coulomb(g) { const y = TOP + .8; const post = () => { const a = cyl(.025, .025, .68, std('#f1f5f9', .5)), b = cyl(.14, .16, .06, DARK()); g.add(a, b); return x => { a.position.set(x, TOP + .4, 0); b.position.set(x, TOP + .03, 0); }; };
    const make = () => { const mat = new THREE.MeshStandardMaterial({ roughness: .3, metalness: .3 }); const m = ball(.17, mat, 0, y, 0); g.add(m); return { m, mat, post: post(), arrow: arrow('#f59e0b'), sign: null, key: '' }; };
    const A = make(), B = make(); g.add(A.arrow, B.arrow);
    return (s, p) => { const half = p.r * 1.05, F = Math.abs(p.a * p.b) / p.r ** 2, len = F ? Math.min(.75, .18 + Math.log10(1 + F) * .26) : 0;
      for (const [o, x, q, other] of [[A, -half, p.a, p.b], [B, half, p.b, p.a]]) { o.m.position.x = x; o.post(x); o.mat.color.set(q > 0 ? '#ef4444' : q < 0 ? '#3b82f6' : '#94a3b8'); const text = q > 0 ? '+' + q : String(q); if (o.key !== text) { o.key = text; if (o.sign) { g.remove(o.sign); o.sign.material.map?.dispose(); o.sign.material.dispose(); } o.sign = label(text + ' µC', '#ffffff', .12); g.add(o.sign); } o.sign.position.set(x, y + .32, 0);
        const dir = (q * other > 0 ? Math.sign(x) : -Math.sign(x)); o.arrow.set(x + dir * .19, y, .06, dir * len, 0); } }; },
  faraday(g) { const y = TOP + .5, copper = std('#c2703d', .35, .9); const rings = Array.from({ length: 16 }, (_, i) => { const t = mesh(new THREE.TorusGeometry(.27, .018, 10, 48), copper, -.35 + i * .032, y, 0); t.rotation.y = Math.PI / 2; g.add(t); return t; });
    g.add(box(.56, .2, .34, WOOD(), -.11, TOP));
    const magnet = new THREE.Group(); magnet.add(box(.26, .15, .15, RED(), -.13, -.075, 0, .02), box(.26, .15, .15, BLUE(), .13, -.075, 0, .02)); const n = label('N', '#ffffff', .1), so = label('S', '#ffffff', .1); n.position.set(-.18, .17, 0); so.position.set(.18, .17, 0); magnet.add(n, so); g.add(magnet);
    g.add(box(.62, .52, .14, std('#e8edf3', .7), .85, TOP, -.1, .04)); for (let i = -4; i <= 4; i++) { const a = i * .25, tick = box(.012, .06, .01, DARK()); tick.position.set(.85 + Math.sin(a) * .28, TOP + .12 + Math.cos(a) * .28, -.02); tick.rotation.z = -a; g.add(tick); }
    const needle = new THREE.Group(); needle.add(box(.016, .28, .012, RED(), 0, 0, 0)); needle.position.set(.85, TOP + .12, 0); g.add(needle, ball(.03, DARK(), .85, TOP + .12, 0));
    const w1 = rod(copper, .012), w2 = rod(copper, .012); between(w1, V3(-.35, y - .27, 0), V3(.66, TOP + .05, 0)); between(w2, V3(.13, y - .27, 0), V3(1.04, TOP + .05, 0)); g.add(w1, w2);
    return (s, p) => { const shown = Math.round(4 + p.N / 200 * 12); rings.forEach((r, i) => r.visible = i < shown); magnet.position.set(-.11 + s.x * 1.25, y, 0); needle.rotation.z = -Math.max(-1, Math.min(1, s.e / 400)) * 1.05; }; },
  kepler(g) { const c = V3(0, TOP + .55, 0), sun = mesh(new THREE.SphereGeometry(.14, 32, 20), new THREE.MeshBasicMaterial({ color: '#ffb72b', toneMapped: false }), 0, c.y, 0); sun.castShadow = false;
    const planet = ball(.075, BLUE()), path = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#2563eb' })), ray = rod(std('#64748b'), .006);
    const fan = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
    const fanPos = new Float32Array(20 * 9); fan.geometry.setAttribute('position', new THREE.BufferAttribute(fanPos, 3)); fan.frustumCulled = false;
    g.add(sun, planet, path, ray, fan, cyl(.02, .02, .42, STEEL(), 0, TOP), cyl(.16, .18, .05, DARK(), 0, TOP)); let shape = '';
    return (s, p) => { const R = .95 * p.a, at = M => { const o = EXP.orbit(M, p.e); return V3(o.x * R + p.e * R * .5, c.y, o.z * R * .8); }; const sunAt = V3(p.e * R * .5, c.y, 0); sun.position.copy(sunAt);
      if (shape !== p.e + ':' + p.a) { shape = p.e + ':' + p.a; path.geometry.setFromPoints(Array.from({ length: 120 }, (_, i) => at(i / 120 * Math.PI * 2))); }
      const now = at(s.M); planet.position.copy(now); between(ray, sunAt, now);
      for (let i = 0; i < 20; i++) { const a = at(s.M - .9 * i / 20), b = at(s.M - .9 * (i + 1) / 20); [sunAt, a, b].forEach((v, k) => fanPos.set([v.x, v.y - .004, v.z], i * 9 + k * 3)); } fan.geometry.attributes.position.needsUpdate = true; }; }
};
// How close the camera stands for each experiment, and the height it looks at.
const FRAME = { newton1: [.66, 1.12], newton2: [.66, 1.12], newton3: [.66, 1.12], freefall: [.98, 1.95], projectile: [.76, 1.32], pendulum: [.74, 1.68], hooke: [.68, 1.95], collision: [.82, 1.12], cradle: [.62, 1.5], incline: [.76, 1.38], archimedes: [.6, 1.3], lever: [.7, 1.25], atwood: [.68, 1.85], circular: [.72, 1.1], boyle: [.66, 1.55], snell: [.66, 1.5], ohm: [.72, 1.55], pascal: [.68, 1.45], bernoulli: [.64, 1.45], coulomb: [.68, 1.6], faraday: [.66, 1.3], kepler: [.62, 1.3] };
// Graphics levels. Even Low keeps the resting picture sharp; it saves on shadows, frame rate and particles.
const QUALITY = { low: { still: [1.25, 1.5], move: [1, 1], shadow: 0, gap: 30, detail: .5 }, medium: { still: [1.5, 1.75], move: [1.15, 1.35], shadow: 1024, gap: 0, detail: .75 }, high: { still: [2, 2.5], move: [1.25, 1.75], shadow: 2048, gap: 0, detail: 1 } };
function setExperiment(run) {
  if (run && exp?.id === run.def.id) return;
  if (exp) { scene.remove(exp.group); disposeGroup(exp.group); exp = null; fx.sig = ''; }
  if (!run) return;
  const group = new THREE.Group(); scene.add(group);
  exp = { id: run.def.id, group, update: EXPVIEW[run.def.id](group) }; fx.sig = '';
}

function render(world, view) {
  if (!renderer) return null;
  const { width, height, dpr = 1, camera: cam, materials, colorOf, selectedId, dark, run } = view;
  const q = QUALITY[view.quality] || QUALITY.high;
  const now = performance.now(), dt = fx.last ? Math.min(.05, (now - fx.last) / 1000) : 0;
  setExperiment(run);
  const hot = o => world.heaterOn && ['stove', 'furnace', 'burner'].includes(o.type);
  const here = world.objects.filter(o => (o.room || 'bench') === world.room);
  // Nothing changed and nothing is animating: keep the last frame.
  let sig = [view.quality, width, height, dpr, dark, world.room, world.environment, world.heaterOn, world.ignitionOn, world.setTemp, selectedId, cam.yaw.toFixed(4), world.room, cam.pitch.toFixed(4), cam.zoom.toFixed(4)].join();
  if (run) sig += run.def.id + run.s.t.toFixed(4) + JSON.stringify(run.p);
  else for (const o of here) sig += '|' + [o.id, o.type, o.material, colorOf(o), o.contents, o.burning, o.x.toFixed(3), o.y.toFixed(3), o.z.toFixed(3), o.size, Math.round(o.temperature), (o.level ?? 1).toFixed(2), (o.level2 ?? 1).toFixed(2), (o.melt || 0).toFixed(2), (o.char || 0).toFixed(2), o.ash].join();
  const moving = pending || (!run && (fx.busy || fx.drops.length || world.ignitionOn || here.some(o => o.burning)));
  const still = sig === fx.sig && !moving;
  if (!still) { fx.changed = now; fx.sharp = false; }
  // Once everything rests, draw one extra-sharp frame.
  else if (fx.sharp || now - fx.changed < 220) { fx.last = 0; return fx.vp; }
  else fx.sharp = true;
  if (!still && q.gap && now - fx.drawn < q.gap) return fx.vp; // Low: about 30 frames a second
  fx.drawn = now; fx.sig = sig; fx.last = still ? 0 : now; fx.frames++; fx.detail = q.detail;
  const [lo, hi] = still ? q.still : q.move;
  let ratio = Math.min(hi, Math.max(lo, dpr)) * (still ? 1 : q.gap ? Math.max(.9, fx.scale) : fx.scale);
  const shadows = q.shadow > 0 && !fx.noShadow; if (sun.castShadow !== shadows) sun.castShadow = shadows;
  if (q.shadow && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  ratio = Math.min(ratio, Math.sqrt((still ? 4.2e6 : 2.4e6) / Math.max(1, width * height)));
  const w = Math.max(2, Math.round(width * ratio)), h = Math.max(2, Math.round(height * ratio));

  const size = renderer.getSize(V2(0, 0));
  if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
  // Shadows depend on the objects and lights, not the camera, so orbiting and zooming reuse them.
  const scenery = [view.quality, shadows, world.room, world.environment, world.heaterOn, world.ignitionOn, dark, run ? run.def.id + run.s.t.toFixed(4) + JSON.stringify(run.p) : sig.slice(sig.indexOf('|'))].join();
  if (moving || scenery !== fx.scenery || !sun.shadow.map) renderer.shadowMap.needsUpdate = true;
  fx.scenery = scenery;
  const key = [world.room, world.environment, world.heaterOn, world.ignitionOn, dark, !!run].join();
  if (key !== roomKey) { roomKey = key; buildRoom(run ? { room: 'bench', environment: 'physics' } : world, dark); scene.background.set(dark ? '#111827' : '#dfe3e7'); const dim = !run && world.environment === 'optics'; if (dim) scene.background.set('#1a2030'); renderer.toneMappingExposure = dim ? .62 : dark ? .72 : .8; }
  const aspect = w / h;
  const dist = (run ? Math.min(13, Math.max(5.1, 2.3 / (.344 * aspect))) : Math.min(11.5, Math.max(5, 2.2 / (.344 * aspect)))) / cam.zoom * (run ? (aspect > 1.2 ? FRAME[run.def.id]?.[0] ?? 1 : 1) : world.room === 'heating' ? .6 : world.room === 'mixing' ? .72 : 1.16);
  // Move in on the hot plate and the mixing area so the glassware is large and clear.
  const target = run ? new THREE.Vector3(0, FRAME[run.def.id]?.[1] ?? 1.45, 0) : world.room === 'heating' ? new THREE.Vector3(.95, 1.38, .1) : world.room === 'mixing' ? new THREE.Vector3(0, 1.08, 0) : new THREE.Vector3(0, 1.3, 0);
  const pitch = run ? Math.max(.08, cam.pitch - .02) : cam.pitch, yaw = run ? cam.yaw - .16 : cam.yaw;
  camera.aspect = aspect; camera.updateProjectionMatrix();
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(target); camera.updateMatrixWorld();
  // Furniture on the side the camera has moved behind is hidden so it never blocks the bench.
  const walls = roomGroup.userData.walls, at = camera.position;
  walls.left.visible = at.x > -5; walls.right.visible = at.x < 5; walls.back.visible = at.z > -4; walls.roof.visible = at.y < 4.6; walls.front.visible = at.z < 5.9;

  if (run) exp.update(run.s, run.p);
  let busy = false; const live = new Set(); let selected = null;
  for (const o of here) {
    live.add(o.id);
    const mat = materials[o.material], color = colorOf(o);
    const liq = HEAT.liquidOf(o, materials);
    const k = [o.type, o.material, color, o.contents, o.burning, hot(o), liq ? Math.round(liq.level * 60) : '', Math.round((o.level ?? 1) * 60), Math.round((o.dry || 0) * 8), o.ash].join('|');
    let n = nodes.get(o.id);
    if (!n || n.key !== k) {
      const wave = n?.wave;
      if (n) { scene.remove(n.group); disposeGroup(n.group); }
      n = { key: k, group: buildObject(o, mat, color, hot(o), materials), wave: wave || newWave(o), liquids: [], particles: [] };
      n.group.traverse(c => { if (c.userData.liquid) n.liquids.push(c.userData.liquid); if (c.isInstancedMesh) n.particles.push(c); });
      n.fill = n.liquids.length ? '#' + n.liquids[n.liquids.length - 1].top.material.color.getHexString() : '';
      scene.add(n.group); nodes.set(o.id, n);
    }
    n.group.visible = !run;
    n.group.position.set(o.x, o.y, o.z); n.group.scale.setScalar(o.size);
    if (!run) {
      if (pending && pending.id === o.id) { startPour(n, pending, now); pending = null; }
      busy = heatEffect(n, o, materials, dt, dark || world.environment === 'optics', true) || busy;
      busy = animateNode(n, o, dt, now) || busy;
      const m = HEAT.meltable(o, materials) ? o.melt || 0 : 0;
      if (m > 0) n.group.scale.set(o.size * (1 + .55 * m), o.size * (1 - .8 * m), o.size * (1 + .55 * m));
      if (o.temperature > 450 || o.char || n.painted) { paintHeat(n.group, o); n.painted = o.temperature > 450 || !!o.char; }
    } else { const e = effects.get(o.id); if (e) e.group.visible = false; }
    const flame = n.group.getObjectByName('flame');
    if (flame) flame.children.forEach((c, i) => { const s = c.userData.seed; c.scale.y = .8 + .22 * Math.sin(now / 75 + s * 2.3) + .12 * Math.sin(now / 41 + i); });
    if (o.id === selectedId) selected = o;
  }
  for (const [id, n] of nodes) if (!live.has(id)) { scene.remove(n.group); disposeGroup(n.group); nodes.delete(id); }
  for (const [id, e] of effects) if (!live.has(id)) { dropEffect(e); effects.delete(id); }
  burner.visible = !run && world.room === 'heating' && !!world.ignitionOn;
  if (burner.visible) flicker(now, .8 + Math.min(1, (world.setTemp || 180) / 900) * .3);
  fireLight.intensity = burner.visible ? 2.2 + Math.sin(now / 60) * .5 : 0;
  const bench = !run && world.environment === 'optics';
  if (bench) { const key = here.filter(o => o.type === 'prism' || o.type === 'lens').map(o => [o.type, o.x.toFixed(2), o.z.toFixed(2), o.size].join()).join() + world.room; if (key !== opticsKey) { opticsKey = key; buildOptics(here); } }
  if (optics) optics.visible = bench;
  fx.drops = fx.drops.filter(d => { d.life -= dt; d.vy -= 6 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.visible = !run; if (d.life > 0 && d.m.position.y > d.floor) return true; scene.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); return false; });
  fx.busy = busy;
  halo.visible = !!selected && !run;
  if (selected) { halo.position.set(selected.x, selected.y + .006, selected.z); halo.scale.setScalar(selected.size * .56); }
  renderer.render(scene, camera);
  // Slow device: lower the moving resolution, then drop shadows; recover when fast again.
  if (dt > 0) {
    fx.slow = dt > (q.gap ? .048 : .034) ? fx.slow + 1 : Math.max(0, fx.slow - 2);
    fx.fast = dt < .02 ? fx.fast + 1 : 0;
    if (fx.slow > 24) { fx.slow = 0; if (fx.scale > .65) fx.scale -= .15; else fx.noShadow = true; }
    if (fx.fast > 150) { fx.fast = 0; if (fx.scale < 1) fx.scale = Math.min(1, fx.scale + .15); else fx.noShadow = false; }
  }
  fx.vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements.slice();
  return fx.vp;
}

// Small studio renders of catalogue items, cached as data URLs.
let thumbR, thumbScene, thumbCam;
const thumbs = new Map();
function thumbnail(type, material, mat, color) {
  const key = [type, material, color].join('|');
  if (thumbs.has(key)) return thumbs.get(key);
  if (!renderer) return '';
  if (!thumbR) {
    thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    thumbR.setSize(144, 144, false); thumbR.toneMapping = THREE.ACESFilmicToneMapping;
    thumbScene = new THREE.Scene(); thumbScene.environment = new THREE.PMREMGenerator(thumbR).fromScene(new RoomEnvironment(), .04).texture;
    const d = new THREE.DirectionalLight('#ffffff', 1.5); d.position.set(2, 4, 3); thumbScene.add(d);
    thumbCam = new THREE.PerspectiveCamera(30, 1, .05, 30);
  }
  const o = { type, material, temperature: 22, contents: ['beaker', 'flask', 'test-tube'].includes(type) ? 'water' : '' };
  const g = type === 'swatch' ? new THREE.Group().add(ball(.5, surface(o, mat, color), 0, .5)) : buildObject(o, mat, color, false);
  thumbScene.add(g);
  const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), r = bb.getSize(new THREE.Vector3()).length() / 2;
  thumbCam.position.set(c.x + r * 1.5, c.y + r * 1.4, c.z + r * 3); thumbCam.lookAt(c);
  thumbR.render(thumbScene, thumbCam);
  const url = thumbR.domElement.toDataURL('image/png');
  thumbScene.remove(g); disposeGroup(g); thumbs.set(key, url); return url;
}

// World point under a screen position (NDC) on a horizontal plane; used for exact drag-follow.
function ground(nx, ny, y) {
  if (!camera) return null;
  const ray = new THREE.Raycaster(); ray.setFromCamera(V2(nx, ny), camera);
  const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
  return hit && { x: hit.x, z: hit.z };
}

window.Lab3D = { init, render, redraw: () => { fx.sig = ''; }, thumbnail, ground, mix, classify, stats: () => ({ frames: fx.frames, scale: fx.scale, shadows: sun.castShadow, calls: renderer.info.render.calls, pixels: renderer.domElement.width }), heat: { step: HEAT.step, look: HEAT.look, liquidOf: HEAT.liquidOf }, exp: { list: EXP.EXPERIMENTS, start: EXP.start, advance: EXP.advance, finished: EXP.finished } };
