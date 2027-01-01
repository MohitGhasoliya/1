// The classroom around the workbench: a day lab in the light theme, a night lab in the dark theme.
// Static pieces are merged into one mesh per material, so the whole room costs few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = new Map();
function texture(key, w, h, draw, repeat) {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.userData.keep = true;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  cache.set(key, t);
  return t;
}
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function concrete(key, base, seam, repeat, panels, contrast = .055) {
  return texture(key, 512, 512, (g, w, h) => {
    const rnd = random(11);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 70, c = rnd() > .5 ? '255,255,255' : '0,0,0';
      const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${contrast})`); q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${.05 + rnd() * .12})`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
    if (panels) {
      g.strokeStyle = seam; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
      g.fillStyle = seam; for (const x of [34, w - 34]) for (const y of [34, h - 34]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    }
  }, repeat);
}
function planks(key, base, dark) {
  return texture(key, 1024, 512, (g, w, h) => {
    const rnd = random(23);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let p = 0; p < 5; p++) { g.fillStyle = `rgba(${rnd() > .5 ? '30,12,4' : '190,130,80'},.16)`; g.fillRect(0, p * h / 5, w, h / 5); g.fillStyle = 'rgba(20,8,2,.55)'; g.fillRect(0, p * h / 5, w, 2); }
    for (let i = 0; i < 420; i++) {
      const y = rnd() * h; g.strokeStyle = rnd() > .3 ? `rgba(${dark},${.1 + rnd() * .28})` : `rgba(205,150,100,${.05 + rnd() * .12})`; g.lineWidth = .6 + rnd() * 2.2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x / 150 + i) * 4); g.stroke();
    }
  });
}
function outside(night) {
  return texture('view' + night, 1024, 384, (g, w, h) => {
    const rnd = random(5), sky = g.createLinearGradient(0, 0, 0, h);
    if (night) { sky.addColorStop(0, '#0b1530'); sky.addColorStop(.6, '#24355c'); sky.addColorStop(1, '#3b3f55'); }
    else { sky.addColorStop(0, '#8fc3ee'); sky.addColorStop(1, '#e8f4fc'); }
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (!night) for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h * .35, 40 + rnd() * 70, 10 + rnd() * 16, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w;) {
      const bw = 50 + rnd() * 90, bh = 70 + rnd() * 170, top = h - 60 - bh;
      g.fillStyle = night ? '#10182b' : ['#c9d0d8', '#d8d2c6', '#b7c4d2'][rnd() * 3 | 0]; g.fillRect(x, top, bw - 6, bh);
      for (let yy = top + 8; yy < h - 70; yy += 15) for (let xx = x + 6; xx < x + bw - 16; xx += 13) {
        const lit = rnd(); g.fillStyle = night ? (lit > .78 ? '#ffd27a' : lit > .7 ? '#cfe6ff' : '#1b2740') : '#8fa9c4'; g.fillRect(xx, yy, 7, 8);
      }
      x += bw;
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = night ? '#0a1411' : ['#5d8f4a', '#4c7d3d', '#74a35a'][rnd() * 3 | 0]; g.beginPath(); g.arc(rnd() * w, h - 30 - rnd() * 34, 18 + rnd() * 26, 0, 7); g.fill(); }
    g.fillStyle = night ? '#090d18' : '#9aa1a8'; g.fillRect(0, h - 28, w, 28);
    if (night) for (let i = 0; i < 70; i++) { g.fillStyle = rnd() > .3 ? '#ffb34d' : '#ffffff'; g.beginPath(); g.arc(rnd() * w, h - 8 - rnd() * 80, 1.4 + rnd() * 1.8, 0, 7); g.fill(); }
  });
}
function chalkboard(env, night) {
  const info = {
    physics: ['Physics', ['F = m a', 'v = u + a t', 's = ut + ½at²', 'E = ½ m v²', 'P = F / A', 'V = I R']],
    chemistry: ['Chemistry', ['H₂O ubalna: 100 °C', 'NaCl + H₂O', '2H₂ + O₂ → 2H₂O', 'pH < 7 : amla', 'Goggles pehno', 'PV = nRT']],
    states: ['Avasthayein', ['Thos → Drav', 'Drav → Gas', 'Gas → Drav', 'Barf: 0 °C', 'Bhap: 100 °C', 'Q = m L']],
    optics: ['Optics', ['i = r', 'n = sin i / sin r', '1/f = 1/v − 1/u', 'c = 3×10⁸ m/s', 'VIBGYOR', 'm = v / u']]
  }[env] || ['Science', ['F = m a', 'E = m c²']];
  return texture('board' + env + night, 1024, 512, (g, w, h) => {
    g.fillStyle = night ? '#1d342f' : '#f7faf8'; g.fillRect(0, 0, w, h);
    const ink = night ? '#dcefe6' : '#24415c';
    g.fillStyle = g.strokeStyle = ink; g.lineWidth = 4; g.font = 'bold 46px system-ui,sans-serif'; g.fillText(info[0] + ' Lab', 36, 62);
    g.font = '34px system-ui,sans-serif'; info[1].forEach((t, i) => g.fillText(t, i < 3 ? 40 : 380, 150 + (i % 3) * 72));
    g.beginPath(); g.moveTo(720, 90); g.lineTo(720, 290); g.lineTo(980, 290); g.stroke(); g.beginPath(); g.moveTo(720, 290); g.quadraticCurveTo(840, 270, 960, 110); g.stroke();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) if (r > 0 || c < 2 || c > 11) g.strokeRect(330 + c * 40, 340 + r * 36, 36, 32);
  });
}

export function buildLab(world, dark) {
  const night = dark || world.environment === 'optics', env = world.environment;
  const std = (color, roughness = .6, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const flat = (color, extra) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
  const see = (color, opacity) => std(color, .08, .2, { transparent: true, opacity, depthWrite: false, envMapIntensity: 1.6 });
  const M = {
    floor: std('#ffffff', night ? .28 : .42, night ? .25 : .08, { map: concrete('floor' + night, night ? '#2b3038' : '#b9bbbc', night ? '#1a1d23' : '#9c9ea0', [4, 4], false, night ? .035 : .055) }),
    wall: std('#ffffff', .88, 0, { map: concrete('wall' + night, night ? '#343944' : '#dcdcda', night ? '#1c2028' : '#b4b4b1', [7, 3], true, night ? .025 : .045) }),
    pillar: std('#ffffff', .85, 0, { map: concrete('pillar' + night, night ? '#4a4f59' : '#c4c3bf', '#888', [1, 4], false, night ? .025 : .055) }),
    cab: std('#ffffff', .48, 0, { map: planks('cab' + night, night ? '#4a3224' : '#b07a48', '45,22,8') }),
    top: std(night ? '#171a20' : '#eef0f2', .25, .1), inside: std(night ? '#11141a' : '#3a3f46', .9),
    metal: std(night ? '#8b929c' : '#b9bec5', .3, .9), frame: std(night ? '#14171d' : '#474c55', .45, .6), white: std(night ? '#9aa0a9' : '#f1f2f3', .4, .1),
    bench: std('#ffffff', .32, .05, { map: planks('bench', '#6b4128', '32,14,5') }), leg: std('#23262d', .42, .75),
    glass: see('#dff1fb', .3), pane: see(night ? '#6f8cc0' : '#d6ecfa', night ? .1 : .08), amber: std('#7a4414', .15, .1), blue: see('#3b9fe0', .75), pink: see('#e0657a', .75), green: see('#2fb567', .75), cap: std('#1d2026', .5),
    lamp: flat(night ? '#f4f8ff' : '#ffffff'), cool: flat(night ? '#9fd4ff' : '#dfeaf2'), warm: flat(night ? '#ffcf8a' : '#efe6d8'),
    view: flat('#ffffff', { map: outside(night) }), board: flat(night ? '#d5ddda' : '#e8ebe9', { map: chalkboard(env, night) })
  };
  const group = new THREE.Group(), walls = {};
  const part = name => {
    const bins = new Map(), g = new THREE.Group(); group.add(g); walls[name] = g;
    const add = (mat, geo, x, y, z, ry = 0, rx = 0, rz = 0) => {
      geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
      if (!bins.has(mat)) bins.set(mat, []);
      bins.get(mat).push(geo);
    };
    const box = (mat, w, h, d, x, y, z, ry, rx, rz) => add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz);
    const cyl = (mat, rt, rb, h, x, y, z, seg = 16) => add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z);
    const plane = (mat, w, h, x, y, z, ry = 0, rx = 0) => add(mat, new THREE.PlaneGeometry(w, h), x, y, z, ry, rx);
    const done = shadow => bins.forEach((list, mat) => {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      list.forEach(x => x.dispose());
      m.receiveShadow = !mat.isMeshBasicMaterial && !mat.transparent; m.castShadow = !!shadow;
      g.add(m);
    });
    const mark = () => new Map([...bins].map(([mat, list]) => [mat, list.length]));
    // Scale everything added since mark() about one point.
    const enlarge = (from, x, y, z, k) => bins.forEach((list, mat) => list.slice(from.get(mat) || 0).forEach(geo => geo.translate(-x, -y, -z).scale(k, k, k).translate(x, y, z)));
    return { add, box, cyl, plane, done, mark, enlarge };
  };
  // Glassware: flask, reagent bottle, beaker.
  const ware = (p, x, y, z, kind, liquid) => {
    const before = p.mark();
    if (kind === 0) { p.cyl(M.glass, .03, .11, .17, x, y, z); p.cyl(M.glass, .032, .032, .1, x, y + .17, z); if (liquid) p.cyl(liquid, .06, .1, .07, x, y + .005, z); }
    else if (kind === 1) { p.cyl(M.amber, .075, .075, .19, x, y, z); p.cyl(M.amber, .03, .075, .045, x, y + .19, z); p.cyl(M.cap, .034, .034, .05, x, y + .23, z); p.cyl(M.white, .077, .077, .07, x, y + .06, z); }
    else { p.cyl(M.glass, .07, .07, .16, x, y, z); if (liquid) p.cyl(liquid, .062, .062, .08, x, y + .005, z); }
    p.enlarge(before, x, y, z, 1.25);
  };
  const liquids = [M.blue, M.pink, M.green, null];
  const microscope = (p, x, y, z, ry) => {
    const s = Math.sin(ry), c = Math.cos(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    p.box(M.white, .24, .05, .32, x, y + .025, z, ry); let [ax, az] = at(0, -.1); p.box(M.white, .07, .34, .08, ax, y + .2, az, ry);
    [ax, az] = at(0, .02); p.box(M.frame, .18, .025, .16, ax, y + .17, az, ry); p.box(M.cap, .06, .2, .06, ax, y + .34, az, ry, -.35); p.cyl(M.metal, .02, .02, .08, ax, y + .2, az);
  };

  // Floor, shared by all sides.
  const base = part('floor'); base.plane(M.floor, 12, 11, 0, 0, .5, 0, -Math.PI / 2); base.done();

  // Back wall: cabinets, shelves of glassware, the board.
  const back = part('back');
  back.plane(M.wall, 11.4, 4.6, 0, 2.3, -4.5);
  back.box(M.cab, 10.2, .74, .6, 0, .45, -4.18); back.box(M.frame, 10.2, .08, .56, 0, .04, -4.2); back.box(M.top, 10.4, .06, .72, 0, .85, -4.14);
  for (let i = 0; i < 12; i++) {
    const x = -4.68 + i * .85;
    if (i % 4 === 2) { back.box(M.inside, .8, .66, .02, x, .43, -3.87); continue; }
    for (let d = 0; d < 3; d++) { back.box(M.cab, .79, .21, .03, x, .2 + d * .23, -3.865); back.box(M.metal, .22, .022, .025, x, .26 + d * .23, -3.84); }
  }
  for (const [cx, width] of [[-3.05, 2.5], [3.25, 2.8]]) for (const y of [1.48, 2.02]) {
    back.box(M.white, width, .045, .3, cx, y, -4.34); back.box(M.cool, width - .1, .018, .04, cx, y - .035, -4.24);
    const n = Math.floor(width / .23);
    for (let i = 0; i < n; i++) ware(back, cx - width / 2 + .16 + i * ((width - .3) / (n - 1)), y + .023, -4.34, (i * 7 + (y > 1.7)) % 3, liquids[(i + (cx > 0)) % 4]);
  }
  back.box(M.metal, 2.62, 1.34, .05, .1, 1.86, -4.46); back.plane(M.board, 2.52, 1.24, .1, 1.86, -4.43); back.box(M.metal, 2.4, .03, .09, .1, 1.19, -4.4);
  microscope(back, -3.9, .88, -4.1, .3); microscope(back, 4.2, .88, -4.1, -.3);
  back.box(M.white, .5, .34, .06, -2.5, 1.14, -4.2); back.plane(M.cool, .42, .26, -2.5, 1.14, -4.165); back.box(M.frame, .08, .1, .08, -2.5, .93, -4.2);
  back.box(M.white, .55, .24, .34, 2.4, 1.0, -4.15); back.box(M.glass, .5, .16, .3, 2.4, 1.2, -4.15);
  for (const x of [-1.5, 1.35]) { back.box(M.frame, .5, .03, .18, x, .895, -4.05); for (let i = 0; i < 5; i++) { back.cyl(M.glass, .026, .026, .24, x - .18 + i * .09, .9, -4.05, 10); back.cyl(liquids[i % 3], .021, .021, .11, x - .18 + i * .09, .905, -4.05, 8); } }
  [-3.2, -1.95, -.7, -.2, .5, .9, 3.2, 3.55].forEach((x, i) => ware(back, x, .88, -4.05 - (i % 2) * .18, i % 3, liquids[(i + 1) % 4]));
  back.done();

  // Left wall: tall windows over a long counter.
  const left = part('left'), L = -5.6;
  left.plane(M.wall, 11, .95, L, .475, .5, Math.PI / 2); left.plane(M.wall, 11, 1.35, L, 3.925, .5, Math.PI / 2);
  left.plane(M.wall, 1.3, 2.3, L, 2.1, -4.35, Math.PI / 2); left.plane(M.wall, 2.9, 2.3, L, 2.1, 4.55, Math.PI / 2);
  left.plane(M.view, 6.8, 2.3, L - .06, 2.1, -.3, Math.PI / 2); left.plane(M.pane, 6.8, 2.3, L + .01, 2.1, -.3, Math.PI / 2);
  for (let i = 0; i <= 5; i++) left.box(M.frame, .1, 2.34, .07, L + .03, 2.1, -3.7 + i * 1.36);
  for (const y of [.96, 1.62, 3.24]) left.box(M.frame, .11, .07, 6.87, L + .03, y, -.3);
  left.box(M.cab, .6, .74, 6.6, L + .33, .45, -.55); left.box(M.top, .72, .06, 6.8, L + .37, .85, -.55);
  for (let i = 0; i < 7; i++) { left.box(M.frame, .02, .68, .02, L + .64, .45, -3.4 + i * .94); left.box(M.metal, .025, .025, .2, L + .65, .66, -2.95 + i * .94); }
  [-3.2, -2.5, -1.8, -1.1, -.3, .5, 1.3].forEach((z, i) => ware(left, L + .35 + (i % 2) * .15, .88, z, i % 3, liquids[i % 4]));
  microscope(left, L + .4, .88, 2.1, Math.PI / 2);
  left.box(M.white, .34, .3, .42, L + .36, 1.03, -3.55); left.plane(M.cool, .28, .2, L + .535, 1.05, -3.55, Math.PI / 2);
  left.done();

  // Right wall: glass-door cabinets with warm light over a counter.
  const right = part('right'), R = 5.6;
  right.plane(M.wall, 11, 4.6, R, 2.3, .5, -Math.PI / 2);
  right.box(M.cab, .6, .74, 6.6, R - .33, .45, -.55); right.box(M.top, .72, .06, 6.8, R - .37, .85, -.55);
  for (let i = 0; i < 7; i++) { right.box(M.frame, .02, .68, .02, R - .64, .45, -3.4 + i * .94); right.box(M.metal, .025, .025, .2, R - .65, .66, -2.95 + i * .94); }
  right.box(M.inside, .03, 1.35, 4.2, R - .03, 2.4, -1.7);
  for (const y of [1.72, 2.4, 3.1]) right.box(M.cab, .42, .06, 4.26, R - .22, y, -1.7);
  for (let i = 0; i <= 5; i++) right.box(M.cab, .44, 1.44, .06, R - .22, 2.41, -3.8 + i * .84);
  for (let i = 0; i < 5; i++) { const z = -3.38 + i * .84; right.plane(M.pane, .76, 1.3, R - .445, 2.41, z, -Math.PI / 2); right.box(M.metal, .025, .24, .025, R - .46, 2.25, z + .3); for (let j = 0; j < 3; j++) { ware(right, R - .22, 1.75, z - .24 + j * .24, (i + j) % 3, liquids[(i + j) % 4]); ware(right, R - .22, 2.43, z - .24 + j * .24, (i + j + 1) % 3, liquids[(i + j + 2) % 4]); } }
  right.box(M.warm, .05, .02, 4.1, R - .3, 1.68, -1.7);
  [-3.1, -2.2, -1.4, .2, 1.0].forEach((z, i) => ware(right, R - .4 - (i % 2) * .12, .88, z, i % 3, liquids[(i + 2) % 4]));
  microscope(right, R - .4, .88, -.6, -Math.PI / 2);
  right.done();

  // The wall behind the usual viewpoint: a door and a notice board, seen after turning the camera round.
  const front = part('front');
  front.plane(M.wall, 11.4, 4.6, 0, 2.3, 6, Math.PI);
  front.box(M.cab, 1.3, 2.5, .08, 3.2, 1.25, 5.95); front.box(M.metal, .06, .2, .08, 2.75, 1.2, 5.89);
  front.box(M.metal, 2.62, 1.34, .05, -1.6, 1.86, 5.96); front.plane(M.board, 2.52, 1.24, -1.6, 1.86, 5.93, Math.PI);
  front.done();

  // Concrete pillars in the back corners.
  const corner = part('pillars'); for (const x of [-5.3, 5.3]) corner.box(M.pillar, .5, 4.6, .5, x, 2.3, -4.25); corner.done();

  // Ceiling beam and hanging lamps.
  const roof = part('roof');
  roof.box(M.pillar, 11.2, .22, .3, 0, 3.98, -3.9);
  for (const [x, z, a] of [[-2.7, -2.5, .42], [.35, -3.1, .2], [3.35, -2.3, -.42]]) {
    roof.box(M.frame, 1.5, .07, .13, x, 3.14, z, a); roof.box(M.lamp, 1.44, .025, .09, x, 3.095, z, a);
    for (const s of [-.55, .55]) roof.cyl(M.frame, .008, .008, 1.4, x + Math.cos(a) * s, 3.17, z - Math.sin(a) * s, 6);
  }
  roof.done();

  // The workbench: walnut top on a black steel frame. Its top surface stays at y = .78.
  const bench = part('bench');
  bench.box(M.bench, 4.4, .1, 2.1, 0, .73, 0);
  for (const x of [-1.98, 1.98]) { for (const z of [-.86, .86]) { bench.box(M.leg, .12, .66, .12, x, .35, z); bench.box(M.cap, .15, .03, .15, x, .015, z); } bench.box(M.leg, .08, .08, 1.72, x, .2, 0); bench.box(M.leg, .12, .09, 1.84, x, .635, 0); }
  for (const z of [-.86, .86]) bench.box(M.leg, 3.96, .09, .08, 0, .635, z);
  bench.box(M.leg, 3.96, .07, .07, 0, .2, 0);
  bench.done(true);
  return { group, walls };
}
