// Law experiments: pure physics (SI units, fixed time step). Drawing lives in lab3d.src.js.
const G = 9.8, rad = d => d * Math.PI / 180, f = (v, n = 2) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(n);
const sl = (key, label, min, max, step, val, unit = '') => ({ key, label, min, max, step, val, unit });

export const EXPERIMENTS = [
{ id: 'newton1', name: 'Newton ka 1st law (जड़त्व)', icon: '①', formula: 'F = 0  →  v constant',
  explain: 'Bahari bal na ho to chalti cheez usi speed se chalti rehti hai. Friction 0 rakho: gaadi rukegi nahi. Friction badhao: friction bahari bal hai, gaadi ruk jaayegi.',
  apparatus: 'Track, trolley', params: [sl('v0', 'Shuru ki speed', .5, 3, .1, 1.5, 'm/s'), sl('mu', 'Friction μ', 0, .3, .01, 0)],
  init: p => ({ t: 0, x: 0, v: p.v0, d: 0 }),
  step(s, p, dt) { const v = Math.max(0, s.v - p.mu * G * dt), dx = (s.v + v) / 2 * dt; s.v = v; s.d += dx; s.x += dx; if (s.v > 0) s.t += dt; },
  read: (s, p) => [['Speed', f(s.v) + ' m/s'], ['Doori', f(s.d, 1) + ' m'], ['Rukne ki doori v²/2μg', p.mu ? f(p.v0 ** 2 / (2 * p.mu * G), 2) + ' m' : 'kabhi nahi']] },
{ id: 'newton2', name: 'Newton ka 2nd law (F = ma)', icon: '②', formula: 'a = F / m',
  explain: 'Bal badhao to tvaran (acceleration) badhta hai. Mass badhao to tvaran ghatta hai.',
  apparatus: '10 m track, trolley, pulling force', params: [sl('F', 'Bal F', 1, 20, 1, 8, 'N'), sl('m', 'Mass m', 1, 10, .5, 2, 'kg')],
  init: () => ({ t: 0, x: 0, v: 0 }),
  step(s, p, dt) { if (s.x >= 10) return; const a = p.F / p.m; s.x += s.v * dt + a * dt * dt / 2; s.v += a * dt; s.t += dt; if (s.x >= 10) s.x = 10; },
  read: (s, p) => [['Acceleration a', f(p.F / p.m) + ' m/s²'], ['Speed', f(s.v) + ' m/s'], ['Doori', f(s.x, 1) + ' / 10 m'], ['Samay', f(s.t) + ' s']] },
{ id: 'newton3', name: 'Newton ka 3rd law (kriya–pratikriya)', icon: '③', formula: 'F₁₂ = −F₂₁',
  explain: 'Spring dono gaadiyon ko barabar bal se ulti disha mein dhakelti hai. Halki gaadi tez bhaagti hai, par dono ka momentum barabar aur ulta hota hai, isliye total 0.',
  apparatus: 'Do trolley, spring', params: [sl('m1', 'Laal gaadi mass', 1, 6, .5, 1, 'kg'), sl('m2', 'Neeli gaadi mass', 1, 6, .5, 3, 'kg'), sl('J', 'Spring impulse', 1, 6, .5, 3, 'N·s')],
  init: () => ({ t: 0, x1: 0, x2: 0, v1: 0, v2: 0, F: 0 }),
  step(s, p, dt) {
    const start = .8, dur = .3, on = Math.max(0, Math.min(s.t + dt, start + dur) - Math.max(s.t, start));
    s.F = s.t >= start && s.t < start + dur ? p.J / dur : 0; s.t += dt;
    s.v1 -= p.J / dur * on / p.m1; s.v2 += p.J / dur * on / p.m2;
    if (s.x1 > -4) s.x1 += s.v1 * dt; if (s.x2 < 4) s.x2 += s.v2 * dt;
  },
  read: (s, p) => [['Laal par bal', f(-s.F, 1) + ' N'], ['Neeli par bal', f(s.F, 1) + ' N'], ['Laal speed', f(s.v1) + ' m/s'], ['Neeli speed', f(s.v2) + ' m/s'], ['Total momentum', f(p.m1 * s.v1 + p.m2 * s.v2) + ' kg·m/s']] },
{ id: 'freefall', name: 'Free fall (Galileo)', icon: '↓', formula: 'h = ½ g t²',
  explain: 'Vacuum mein gend aur pankh saath girte hain. Hawa chalu karo to hawa ka virodh pankh ko dheema kar deta hai.',
  apparatus: 'Gend, pankh, height scale', params: [sl('h', 'Height', 5, 45, 1, 20, 'm'), sl('air', 'Hawa (0 = vacuum)', 0, 1, 1, 0)],
  init: p => ({ t: 0, y1: p.h, v1: 0, y2: p.h, v2: 0, t1: 0, t2: 0 }),
  step(s, p, dt) {
    s.t += dt;
    for (const [n, k] of [['1', .002], ['2', G / 2.25]]) { if (s['y' + n] <= 0) continue; const v = s['v' + n], a = G - (p.air ? k * v * v : 0); s['v' + n] = v + a * dt; s['y' + n] -= (v + a * dt / 2) * dt; if (s['y' + n] <= 0) { s['y' + n] = 0; s['t' + n] = s.t; } }
  },
  read: (s, p) => [['Gend giri', s.t1 ? f(s.t1) + ' s' : '...'], ['Pankh gira', s.t2 ? f(s.t2) + ' s' : '...'], ['Theory √(2h/g)', f(Math.sqrt(2 * p.h / G)) + ' s']] },
{ id: 'projectile', name: 'Projectile motion', icon: '◠', formula: 'R = v² sin2θ / g',
  explain: 'Aadi (horizontal) speed wahi rehti hai, khadi (vertical) speed gravity se badalti hai. 45° par sabse door jaata hai.',
  apparatus: 'Launcher, gend', params: [sl('v', 'Speed', 4, 14, .5, 10, 'm/s'), sl('a', 'Angle', 10, 80, 1, 45, '°')],
  init: p => ({ t: 0, x: 0, y: 0, vx: p.v * Math.cos(rad(p.a)), vy: p.v * Math.sin(rad(p.a)), top: 0, done: false }),
  step(s, p, dt) { if (s.done) return; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt - G * dt * dt / 2; s.vy -= G * dt; s.top = Math.max(s.top, s.y); if (s.y <= 0 && s.vy < 0) { s.y = 0; s.done = true; } },
  read: (s, p) => [['Doori', f(s.x, 1) + ' m'], ['Sabse unchi', f(s.top, 1) + ' m'], ['Theory range', f(p.v ** 2 * Math.sin(2 * rad(p.a)) / G, 1) + ' m']] },
{ id: 'pendulum', name: 'Simple pendulum', icon: '⏱', formula: 'T ≈ 2π √(L/g)',
  explain: 'Chhote angle par time period sirf lambai aur gravity par nirbhar karta hai, gend ke mass par nahi. Bade angle par T thoda badh jaata hai.',
  apparatus: 'Stand, dhaaga, gend', params: [sl('L', 'Lambai L', .4, 2, .1, 1, 'm'), sl('A', 'Shuru angle', 5, 60, 1, 20, '°'), sl('g', 'Gravity g', 1.6, 24.8, .1, 9.8, 'm/s²')],
  init: p => ({ t: 0, th: rad(p.A), w: 0, last: null, T: 0 }),
  step(s, p, dt) { const before = s.th; s.w -= p.g / p.L * Math.sin(s.th) * dt; s.th += s.w * dt; s.t += dt; if (before < 0 && s.th >= 0) { const at = s.t - dt * s.th / (s.th - before); if (s.last !== null) s.T = at - s.last; s.last = at; } },
  read: (s, p) => [['Napa hua T', s.T ? f(s.T) + ' s' : '...'], ['Theory T', f(2 * Math.PI * Math.sqrt(p.L / p.g)) + ' s'], ['Angle', f(s.th * 180 / Math.PI, 0) + '°']] },
{ id: 'hooke', name: "Hooke's law (spring)", icon: '〰', formula: 'F = k x',
  explain: 'Spring utni kheenchti hai jitna bal lagta hai. Vazan badhao to zyada khinchegi. Kadi spring (bada k) kam khinchti hai aur tez hilti hai.',
  apparatus: 'Stand, spring, vazan', params: [sl('k', 'Spring k', 20, 200, 5, 60, 'N/m'), sl('m', 'Vazan', .5, 3, .1, 1, 'kg'), sl('c', 'Damping', 0, 2, .1, .3)],
  init: p => ({ t: 0, x: p.m * G / p.k * .4, v: 0 }),
  step(s, p, dt) { s.v += (G - (p.k * s.x + p.c * s.v) / p.m) * dt; s.x += s.v * dt; s.t += dt; },
  read: (s, p) => [['Khinchav x', f(s.x * 100, 1) + ' cm'], ['Santulan mg/k', f(p.m * G / p.k * 100, 1) + ' cm'], ['Spring bal kx', f(p.k * s.x, 1) + ' N'], ['Period 2π√(m/k)', f(2 * Math.PI * Math.sqrt(p.m / p.k)) + ' s']] },
{ id: 'collision', name: 'Takkar: momentum sanrakshan', icon: '⇄', formula: 'm₁u₁ + m₂u₂ = m₁v₁ + m₂v₂',
  explain: 'Har takkar mein total momentum wahi rehta hai. e = 1 par energy bhi bachti hai (elastic), e = 0 par dono chipak kar chalte hain.',
  apparatus: 'Do gend, track', params: [sl('m1', 'Laal mass', 1, 6, .5, 2, 'kg'), sl('m2', 'Neeli mass', 1, 6, .5, 2, 'kg'), sl('u', 'Laal speed', .5, 3, .1, 1.5, 'm/s'), sl('e', 'Elasticity e', 0, 1, .05, 1)],
  init: p => ({ t: 0, x1: -1.5, x2: .3, v1: p.u, v2: 0, hit: false }),
  step(s, p, dt) {
    s.t += dt; s.x1 += s.v1 * dt; s.x2 += s.v2 * dt;
    if (!s.hit && s.x2 - s.x1 <= .44) { const M = p.m1 + p.m2, P = p.m1 * s.v1 + p.m2 * s.v2, rel = s.v1 - s.v2; s.v1 = (P - p.m2 * p.e * rel) / M; s.v2 = (P + p.m1 * p.e * rel) / M; s.hit = true; s.x2 = s.x1 + .44; }
    for (const n of [1, 2]) if (Math.abs(s['x' + n]) > 2.6) { s['x' + n] = Math.sign(s['x' + n]) * 2.6; s.stop = true; }
  },
  read: (s, p) => [['Laal speed', f(s.v1) + ' m/s'], ['Neeli speed', f(s.v2) + ' m/s'], ['Total momentum', f(p.m1 * s.v1 + p.m2 * s.v2) + ' kg·m/s'], ['Kinetic energy', f(.5 * p.m1 * s.v1 ** 2 + .5 * p.m2 * s.v2 ** 2) + ' J']] },
{ id: 'cradle', name: "Newton's cradle", icon: '●●', formula: 'momentum + energy conserved',
  explain: 'Jitni gend uthao, doosri taraf utni hi gend uthti hain, kyunki momentum aur energy dono bachte hain.',
  apparatus: '5 steel gend, stand', params: [sl('n', 'Kitni gend uthani hain', 1, 3, 1, 1), sl('A', 'Angle', 10, 55, 1, 35, '°')],
  init: p => ({ t: 0, th: [0, 1, 2, 3, 4].map(i => i < p.n ? -rad(p.A) : 0), w: [0, 0, 0, 0, 0] }),
  step(s, p, dt) {
    s.t += dt;
    for (let i = 0; i < 5; i++) { s.w[i] -= G / 1.1 * Math.sin(s.th[i]) * dt; s.w[i] *= 1 - .015 * dt; s.th[i] += s.w[i] * dt; }
    for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) if (s.th[i] >= s.th[i + 1] - 1e-4 && s.w[i] > s.w[i + 1]) { [s.w[i], s.w[i + 1]] = [s.w[i + 1], s.w[i]]; const m = (s.th[i] + s.th[i + 1]) / 2; if (s.th[i] > s.th[i + 1]) s.th[i] = s.th[i + 1] = m; }
  },
  read: s => [['Baayen hil rahi', String(s.th.filter(a => a < -.03).length)], ['Daayen hil rahi', String(s.th.filter(a => a > .03).length)]] },
{ id: 'incline', name: 'Dhalaan (inclined plane)', icon: '◢', formula: 'a = g (sinθ − μ cosθ)',
  explain: 'Jab tanθ, friction μ se bada ho tabhi block fisalta hai. Angle badhao ya friction ghatao.',
  apparatus: '4 m dhalaan, block', params: [sl('a', 'Angle θ', 5, 40, 1, 25, '°'), sl('mu', 'Friction μ', 0, .8, .02, .2)],
  init: () => ({ t: 0, x: 0, v: 0 }),
  step(s, p, dt) { const a = Math.max(0, G * (Math.sin(rad(p.a)) - p.mu * Math.cos(rad(p.a)))); if (s.x >= 4) return; s.x = Math.min(4, s.x + s.v * dt + a * dt * dt / 2); s.v += a * dt; s.t += dt; },
  read: (s, p) => { const a = Math.max(0, G * (Math.sin(rad(p.a)) - p.mu * Math.cos(rad(p.a)))); return [['Acceleration', f(a) + ' m/s²'], ['Speed', f(s.v) + ' m/s'], ['Haalat', a > 0 ? 'fisal raha hai' : 'friction ne roka hai'], ['Critical angle', f(Math.atan(p.mu) * 180 / Math.PI, 1) + '°']]; } },
{ id: 'archimedes', name: 'Archimedes: tairna / doobna', icon: '≋', formula: 'F = ρ(paani) · V · g',
  explain: 'Block ka ghanatva (density) liquid se kam ho to woh tairta hai, zyada ho to doobta hai. Upar ka bal hataye gaye liquid ke vazan ke barabar hai.',
  apparatus: 'Paani ka tank, 1 litre ka block', params: [sl('d', 'Block density', 200, 3000, 50, 600, 'kg/m³'), sl('l', 'Liquid density', 800, 1300, 10, 1000, 'kg/m³')],
  init: () => ({ t: 0, y: .75, v: 0, sub: 0, splash: 0 }),   // y = block bottom above tank floor, block height .4, water level .6
  step(s, p, dt) {
    const sub = Math.max(0, Math.min(1, (.6 - s.y) / .4)); if (!s.sub && sub) s.splash = Math.min(1, Math.abs(s.v));
    s.sub = sub; s.t += dt; s.v += (-3 + 3 * p.l / p.d * sub) * dt; s.v *= 1 - (sub ? 3.5 : 0) * dt; s.y += s.v * dt;
    if (s.y <= 0) { s.y = 0; s.v = 0; }
  },
  read: (s, p) => [['Vazan', f(p.d * .001 * G) + ' N'], ['Upar ka bal', f(p.l * .001 * G * s.sub) + ' N'], ['Dooba hissa', f(s.sub * 100, 0) + '%'], ['Natija', p.d < p.l ? 'tairega' : p.d > p.l ? 'doobega' : 'beech mein rukega']] },
{ id: 'lever', name: 'Uttolak (lever / taraazu)', icon: '⚖', formula: 'm₁ d₁ = m₂ d₂',
  explain: 'Santulan tab hota hai jab dono taraf vazan × doori barabar ho. Halka vazan door rakh kar bhaari vazan ko uthaya ja sakta hai.',
  apparatus: 'Beam, fulcrum, vazan', params: [sl('m1', 'Baayan vazan', 1, 10, .5, 4, 'kg'), sl('d1', 'Baayin doori', .2, 1.5, .1, 1, 'm'), sl('m2', 'Daayan vazan', 1, 10, .5, 4, 'kg'), sl('d2', 'Daayin doori', .2, 1.5, .1, 1, 'm')],
  init: () => ({ t: 0, a: 0, w: 0 }),
  step(s, p, dt) { const T = G * (p.m1 * p.d1 * -1 + p.m2 * p.d2) * Math.cos(s.a), I = p.m1 * p.d1 ** 2 + p.m2 * p.d2 ** 2 + 2; s.w += -T / I * dt; s.w *= 1 - 1.2 * dt; s.a += s.w * dt; s.t += dt; if (Math.abs(s.a) > .24) { s.a = Math.sign(s.a) * .24; s.w = 0; } },
  read: (s, p) => { const l = p.m1 * p.d1, r = p.m2 * p.d2; return [['Baayan m×d', f(l)], ['Daayan m×d', f(r)], ['Natija', Math.abs(l - r) < .01 ? 'santulit ✓' : l > r ? 'baayan neeche' : 'daayan neeche']]; } },
{ id: 'atwood', name: 'Ghirni (Atwood machine)', icon: '⚙', formula: 'a = (m₂ − m₁) g / (m₁ + m₂)',
  explain: 'Ghirni ke dono taraf vazan lataka hai. Bhaari vazan neeche jaata hai. Dono vazan barabar hon to kuch nahi hilta.',
  apparatus: 'Stand, ghirni, dhaaga, do vazan', params: [sl('m1', 'Laal vazan', 1, 6, .5, 2, 'kg'), sl('m2', 'Neela vazan', 1, 6, .5, 3, 'kg')],
  init: () => ({ t: 0, d: 0, v: 0 }),
  step(s, p, dt) { if (Math.abs(s.d) >= .42) return; const a = (p.m2 - p.m1) * G / (p.m1 + p.m2); s.v += a * dt; s.d = Math.max(-.42, Math.min(.42, s.d + s.v * dt * .35)); s.t += dt; },
  read: (s, p) => [['Acceleration a', f(Math.abs(p.m2 - p.m1) * G / (p.m1 + p.m2)) + ' m/s²'], ['Dhaage mein tanaav T', f(2 * p.m1 * p.m2 * G / (p.m1 + p.m2), 1) + ' N'], ['Speed', f(Math.abs(s.v)) + ' m/s'], ['Haalat', p.m1 === p.m2 ? 'santulit' : p.m2 > p.m1 ? 'neela neeche' : 'laal neeche']] },
{ id: 'circular', name: 'Vrittiya gati (centripetal)', icon: '↻', formula: 'F = m v² / r',
  explain: 'Gol ghoomne ke liye kendra ki taraf bal chahiye, jo dhaaga deta hai. 3 second baad dhaaga toot jaata hai aur gend seedhi (tangent) disha mein chali jaati hai.',
  apparatus: 'Khamba, dhaaga, gend', params: [sl('m', 'Gend mass', .2, 2, .1, .5, 'kg'), sl('r', 'Radius r', .4, 1.2, .1, .8, 'm'), sl('v', 'Speed v', 1, 5, .5, 2.5, 'm/s')],
  init: p => ({ t: 0, th: 0, x: p.r, z: 0, cut: false }),
  step(s, p, dt) {
    if (s.cut && Math.hypot(s.x, s.z) > 2.2) return;
    s.t += dt;
    if (!s.cut) { s.th += p.v / p.r * dt; s.x = p.r * Math.cos(s.th); s.z = p.r * Math.sin(s.th); if (s.t >= 3) s.cut = true; }
    else { s.x -= Math.sin(s.th) * p.v * dt; s.z += Math.cos(s.th) * p.v * dt; }
  },
  read: (s, p) => [['ω = v/r', f(p.v / p.r) + ' rad/s'], ['Centripetal a = v²/r', f(p.v ** 2 / p.r) + ' m/s²'], ['Dhaage ka bal', s.cut ? '0 N (toot gaya)' : f(p.m * p.v ** 2 / p.r) + ' N'], ['Ek chakkar', f(2 * Math.PI * p.r / p.v) + ' s']] },
{ id: 'boyle', name: "Boyle's law (gas)", icon: '⇩', formula: 'P V = constant',
  explain: 'Taapmaan same rahe to gas par dabaav badhane se uska volume ghatta hai. P × V hamesha barabar rehta hai.',
  apparatus: 'Cylinder, piston, vazan', params: [sl('m', 'Piston par vazan', 0, 10, 1, 4, 'kg')],
  init: () => ({ t: 0, V: 1 }),
  step(s, p, dt) { const target = 101.3 / (101.3 + p.m * G); s.V += (target - s.V) * Math.min(1, dt * 2); s.t += dt; },
  read: (s) => [['Dabaav P', f(101.3 / s.V, 1) + ' kPa'], ['Volume V', f(s.V) + ' L'], ['P × V', f(101.3, 1) + ' kPa·L']] },
{ id: 'snell', name: 'Roshni ka mudna (Snell)', icon: '⤵', formula: 'n₁ sin i = n₂ sin r',
  explain: 'Roshni hawa se ghane madhyam (paani, kaanch) mein jaati hai to dheemi hokar normal ki taraf mud jaati hai.',
  apparatus: 'Ray box, kaanch ka block', params: [sl('i', 'Aapatan kon i', 0, 75, 1, 45, '°'), sl('n', 'Refractive index n₂', 1, 2.4, .05, 1.5)],
  init: () => ({ t: 0 }),
  step(s, p, dt) { s.t += dt; },
  read: (s, p) => { const r = Math.asin(Math.sin(rad(p.i)) / p.n); return [['Apvartan kon r', f(r * 180 / Math.PI, 1) + '°'], ['Madhyam mein speed', f(3 / p.n) + ' × 10⁸ m/s'], ['Madhyam', p.n < 1.15 ? 'hawa jaisa' : p.n < 1.4 ? 'paani jaisa' : p.n < 1.7 ? 'kaanch jaisa' : 'heera jaisa']]; } },
{ id: 'ohm', name: "Ohm's law (circuit)", icon: '⚡', formula: 'V = I R',
  explain: 'Voltage badhao to current badhta hai aur bulb tez jalta hai. Resistance badhao to current ghatta hai.',
  apparatus: 'Battery, taar, resistor, bulb', params: [sl('V', 'Voltage V', 1, 12, .5, 6, 'V'), sl('R', 'Resistance R', 1, 20, 1, 6, 'Ω')],
  init: () => ({ t: 0, q: 0 }),
  step(s, p, dt) { s.t += dt; s.q += p.V / p.R * dt * .45; },
  read: (s, p) => [['Current I = V/R', f(p.V / p.R) + ' A'], ['Power P = VI', f(p.V * p.V / p.R, 1) + ' W']] },
{ id: 'pascal', name: "Pascal's law (hydraulic press)", icon: '⤓', formula: 'F₂ = F₁ × A₂ / A₁',
  explain: 'Band taral par lagaya dabaav har jagah barabar pahunchta hai. Chhote piston par thoda bal, bade piston par bada bal deta hai.',
  apparatus: 'Do cylinder, piston, taral, gaadi', params: [sl('F', 'Chhote piston par bal', 10, 100, 5, 50, 'N'), sl('k', 'Area anupaat A₂/A₁', 2, 10, 1, 5, '×')],
  init: () => ({ t: 0, x: 0 }),
  step(s, p, dt) { if (s.x >= 1) return; s.t += dt; s.x = Math.min(1, s.x + dt * .35); },
  read: (s, p) => [['Bada bal F₂', f(p.F * p.k, 0) + ' N'], ['Chhota piston neeche', f(s.x * 30, 1) + ' cm'], ['Bada piston upar', f(s.x * 30 / p.k, 1) + ' cm'], ['Kaam (dono taraf)', f(p.F * s.x * .3, 1) + ' J']] },
{ id: 'bernoulli', name: "Bernoulli's principle", icon: '≋', formula: 'P + ½ρv² = constant',
  explain: 'Patle hisse mein paani tez behta hai aur wahan dabaav kam ho jaata hai. Isliye beech wali nali mein paani neeche rehta hai.',
  apparatus: 'Venturi nali, teen dabaav nali', params: [sl('v', 'Andar aane ki speed', .5, 2, .1, 1, 'm/s'), sl('k', 'Chaude / patle area ka anupaat', 1, 3, .1, 2, '×')],
  init: () => ({ t: 0 }),
  step(s, p, dt) { s.t += dt; },
  read: (s, p) => [['Patle hisse mein speed', f(p.v * p.k) + ' m/s'], ['Dabaav mein kami ΔP', f(.5 * ((p.v * p.k) ** 2 - p.v ** 2)) + ' kPa'], ['Bahaav (dono jagah)', 'barabar']] },
{ id: 'coulomb', name: "Coulomb's law (aavesh)", icon: '±', formula: 'F = k q₁ q₂ / r²',
  explain: 'Ek jaise aavesh door dhakelte hain, alag aavesh kheenchte hain. Doori dugni karne par bal chauthai reh jaata hai.',
  apparatus: 'Do aaveshit gole, stand', params: [sl('a', 'Aavesh q₁', -5, 5, 1, 3, 'µC'), sl('b', 'Aavesh q₂', -5, 5, 1, -3, 'µC'), sl('r', 'Doori r', .3, 1.2, .05, .6, 'm')],
  init: () => ({ t: 0 }),
  step(s, p, dt) { s.t += dt; },
  read: (s, p) => [['Bal F', f(Math.abs(9e9 * p.a * p.b * 1e-12 / p.r ** 2), 3) + ' N'], ['Asar', !p.a || !p.b ? 'koi bal nahi' : p.a * p.b > 0 ? 'door dhakelna' : 'kheenchna']] },
{ id: 'faraday', name: "Faraday's induction", icon: '🧲', formula: 'EMF = −N ΔΦ / Δt',
  explain: 'Chumbak ko coil ke andar-bahar hilane se bijli banti hai. Tez hilao ya phere badhao to zyada voltage.',
  apparatus: 'Chumbak, coil, galvanometer', params: [sl('w', 'Hilane ki speed', 0, 5, .5, 2.5, 'rad/s'), sl('N', 'Coil ke phere', 20, 200, 10, 100)],
  init: () => ({ t: 0, a: 0, x: .75, e: 0, peak: 0 }),
  step(s, p, dt) { s.t += dt; s.a += p.w * dt; const x = .75 * Math.cos(s.a), flux = v => .002 / (1 + (v / .28) ** 2); s.e = -p.N * (flux(x) - flux(s.x)) / dt * 1000; s.x = x; s.peak = Math.max(s.peak * Math.exp(-dt * .25), Math.abs(s.e)); },
  read: (s) => [['Induced EMF', f(s.e, 0) + ' mV'], ['Sabse zyada (peak)', f(s.peak, 0) + ' mV'], ['Disha', Math.abs(s.e) < 2 ? 'shunya' : s.e > 0 ? 'daayen' : 'baayen']] },
{ id: 'kepler', name: "Kepler's law (grah ki kaksha)", icon: '🪐', formula: 'T² ∝ a³ · barabar samay, barabar area',
  explain: 'Grah suraj ke paas tez aur door dheere chalta hai. Barabar samay mein barabar area tay karta hai.',
  apparatus: 'Suraj, grah, kaksha', params: [sl('e', 'Kaksha ka chapta-pan e', 0, .7, .05, .5), sl('a', 'Kaksha ka size a', .6, 1.1, .05, 1, 'AU')],
  init: () => ({ t: 0, M: 0 }),
  step(s, p, dt) { s.t += dt; s.M += dt * 1.2 / p.a ** 1.5; },
  read: (s, p) => { const o = orbit(s.M, p.e); return [['Suraj se doori', f(p.a * o.r) + ' AU'], ['Speed', f(29.8 * Math.sqrt((2 / o.r - 1) / p.a), 1) + ' km/s'], ['Ek saal T', f(p.a ** 1.5) + ' saal']]; } }
];

// Position on an ellipse of semi-major axis 1, sun at one focus.
export function orbit(M, e) { let E = M; for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return { x: Math.cos(E) - e, z: Math.sqrt(1 - e * e) * Math.sin(E), r: 1 - e * Math.cos(E) }; }

export const STEP = 1 / 240;
export function advance(run, dt) {
  run.acc = Math.min(.1, (run.acc || 0) + dt);
  while (run.acc >= STEP) { run.def.step(run.s, run.p, STEP); run.acc -= STEP; }
}
export function start(id, params) {
  const def = EXPERIMENTS.find(e => e.id === id); if (!def) return null;
  const p = Object.fromEntries(def.params.map(q => [q.key, params?.[q.key] ?? q.val]));
  return { def, p, s: def.init(p), acc: 0, paused: false };
}
// Has the run come to a natural end (nothing left to animate)?
export function finished({ def, s, p }) {
  switch (def.id) {
    case 'newton1': return s.v <= 0;
    case 'newton2': return s.x >= 10;
    case 'newton3': return s.x1 <= -4 || s.x2 >= 4;
    case 'freefall': return s.y1 <= 0 && s.y2 <= 0;
    case 'projectile': return s.done;
    case 'collision': return !!s.stop;
    case 'incline': return s.x >= 4 || (s.t > .5 && s.v === 0);
    case 'archimedes': return s.t > 1.5 && Math.abs(s.v) < .004;
    case 'lever': return s.t > 1 && Math.abs(s.w) < .002;
    case 'atwood': return Math.abs(s.d) >= .42 || (s.t > .5 && s.v === 0);
    case 'circular': return s.cut && Math.hypot(s.x, s.z) > 2.2;
    case 'pascal': return s.x >= 1;
    default: return false;
  }
}
