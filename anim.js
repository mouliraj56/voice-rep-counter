/* Stick-figure exercise guide.
   A pose is described by absolute segment angles (degrees, 0 = right, 90 = down, -90 = up).
   The "near" leg is the working leg and is drawn in the accent colour.
   Each animation has keyframes; t = 0 is the start position, t = 1 is the end/hold position. */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const L = { th: 50, sh: 46, ft: 16, tr: 56, hd: 11 };
  const G = 194;   // ground line
  const BY = 182;  // body centre line when lying on the bed
  const rad = d => d * Math.PI / 180;
  const pt = (p, a, l) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  /* Two-link IK: knee bends forwards/upwards. Returns thigh and shank angles. */
  function ik(hip, ank) {
    const max = L.th + L.sh - 0.01, min = Math.abs(L.th - L.sh) + 1;
    const d = cl(Math.hypot(ank[0] - hip[0], ank[1] - hip[1]), min, max);
    const a0 = ang(hip, ank);
    const A = Math.acos(cl((L.th * L.th + d * d - L.sh * L.sh) / (2 * L.th * d), -1, 1)) * 180 / Math.PI;
    const t = a0 - A;
    return { t, s: ang(pt(hip, t, L.th), ank) };
  }

  // to/so/fo tilt thigh/shank/foot out of the drawing plane (degrees, towards the viewer).
  // The 2D view draws them foreshortened; the 3D view uses them as real depth.
  const seg = (t, s, f, to = 0, so = 0, fo = 0) => ({ t, s, f, to, so, fo });
  const mk = (hip, trunk, n, f, hip2 = [0, 0]) => ({ hip, trunk, n, f, hip2 });
  const LH = [130, BY];
  const sup = (n, f, hip = LH) => mk(hip, 180, n, f);
  const flat = seg(0, 0, -80);
  const leg = (hip, ank, f) => ({ ...ik(hip, ank), f });
  const stand = (hip, trunk, an, af, fn = 0, ff = 0, hip2 = [0, 0]) =>
    mk(hip, trunk, leg(hip, an, fn), leg([hip[0] + hip2[0], hip[1] + hip2[1]], af, ff), hip2);

  const A = {};

  /* ---------- Lying on the back ---------- */
  A.anklePump = { env: 'bed', keys: [sup(seg(0, 0, -108), seg(0, 0, -108)), sup(seg(0, 0, -12), seg(0, 0, -12))],
    focus: [{ seg: 'ns', at: 0.4, w: 0.8 }] };

  A.quadSet = { env: 'bed',
    keys: [sup(seg(-6, 8, -78), flat), sup(seg(0, 0, -100), flat)],
    focus: [{ seg: 'nt', at: 0.5 }], arrows: [{ p: 'nk', dir: 90, len: 20, gap: 8 }] };

  A.hamSet = { env: 'bed',
    keys: [sup(leg(LH, [204, BY], -70), flat), sup(leg(LH, [204, BY], -70), flat)],
    focus: [{ seg: 'nt', at: 0.5 }], arrows: [{ p: 'na', dir: 90, len: 20, gap: 8 }] };

  A.heelSlide = { env: 'bed',
    keys: [sup(seg(0, 0, -70), flat), sup(leg(LH, [174, BY], -70), flat)],
    focus: [{ seg: 'nt', at: 0.5 }] };

  const farBent = leg(LH, [180, BY], 0);
  A.slr = { env: 'bed',
    keys: [sup(seg(0, 0, -80), farBent), sup(seg(-42, -42, -122), farBent)],
    focus: [{ seg: 'nt', at: 0.5 }], arrows: [{ p: 'na', dir: -90, len: 20, gap: 10 }] };

  A.sacq = { env: 'bed', props: [{ t: 'circle', x: 177, y: 176, r: 12 }],
    keys: [sup(seg(-21, 23, -70), flat), sup(seg(-21, -21, -100), flat)],
    focus: [{ seg: 'nt', at: 0.6 }], arrows: [{ p: 'na', dir: -90, len: 20, gap: 10 }] };

  A.heelProp = { env: 'bed', props: [{ t: 'circle', x: 226, y: 174, r: 9 }],
    keys: [sup(seg(-9, 3, -70), flat), sup(seg(-3, -3, -70), flat)],
    focus: [{ seg: 'nt', at: 0.7 }], arrows: [{ p: 'nk', dir: 90, len: 20, gap: 8 }] };

  const bentBoth = leg(LH, [174, BY], 0);
  A.ballSqueeze = { env: 'bed', props: [{ t: 'ball', p: 'nk', r: 9, shrink: 3 }],
    keys: [sup(bentBoth, bentBoth), sup(bentBoth, bentBoth)],
    focus: [{ seg: 'nt', at: 0.65, w: 0.7 }] };

  const bridgeHipB = [132, BY - 34];
  const bridgeLeg = (hip) => leg(hip, [204, BY], 0);
  A.bridge = { env: 'bed',
    keys: [sup(bridgeLeg(LH), bridgeLeg(LH)), mk(bridgeHipB, ang(bridgeHipB, [74, BY]), bridgeLeg(bridgeHipB), bridgeLeg(bridgeHipB))],
    focus: [{ seg: 'nt', at: 0.08, w: 0.6 }, { seg: 'nt', at: 0.6, w: 0.5 }],
    arrows: [{ p: 'hip', dir: -90, len: 18, gap: 16 }] };

  A.ulBridge = { env: 'bed',
    keys: [sup(bridgeLeg(LH), seg(-20, -20, -100)),
      mk(bridgeHipB, ang(bridgeHipB, [74, BY]), bridgeLeg(bridgeHipB), seg(-30, -30, -110))],
    focus: [{ seg: 'nt', at: 0.08, w: 0.6 }, { seg: 'nt', at: 0.6, w: 0.5 }],
    arrows: [{ p: 'hip', dir: -90, len: 18, gap: 16 }] };

  A.hamStretch = { env: 'bed',
    keys: [sup(seg(-70, -30, -60), flat), sup(seg(-70, -70, -150), flat)],
    focus: [{ seg: 'nt', at: 0.5, w: 0.9 }] };

  /* Top view: legs side by side, abduction opens the upper leg outwards */
  A.supAbd = { env: 'bedTop', plane: 'top',
    keys: [mk([130, 100], 180, seg(0, 0, 0), seg(0, 0, 0), [0, 22]), mk([130, 100], 180, seg(-26, -26, -26), seg(0, 0, 0), [0, 22])],
    focus: [{ seg: 'nt', at: 0.3, w: 0.7 }] };

  /* ---------- Lying on the side ----------
     Drawn in the body's frontal plane: up on screen is away from the bed. The top
     leg's hip sits 14 above the bottom one; bending forward uses the to/so tilt. */
  const SIDE_TOP = [130, 170], SIDE_BOTTOM = [130, 184];
  const side = (hip, hip2, n, f) => mk(hip, 180, n, f, hip2);
  const bentFwd = seg(0, 0, 0, 40, -40);

  A.sideLegRaise = { env: 'bed', plane: 'sidelie',
    keys: [side(SIDE_TOP, [0, 14], seg(0, 0, 0), bentFwd), side(SIDE_TOP, [0, 14], seg(-35, -35, -35), bentFwd)],
    focus: [{ seg: 'nt', at: 0.2, w: 0.7 }], arrows: [{ p: 'na', dir: -90, len: 20, gap: 10 }] };

  const topLegForward = seg(10, 20, 0, 55, -10);
  A.adductionRaise = { env: 'bed', plane: 'sidelie',
    keys: [side(SIDE_BOTTOM, [0, -14], seg(0, 0, 0), topLegForward), side(SIDE_BOTTOM, [0, -14], seg(-22, -22, -22), topLegForward)],
    focus: [{ seg: 'nt', at: 0.5, w: 0.7 }], arrows: [{ p: 'na', dir: -90, len: 20, gap: 10 }] };

  const clamBent = seg(0, 0, 0, 50, -50);
  A.clamshell = { env: 'bed', plane: 'sidelie',
    keys: [side(SIDE_TOP, [0, 14], clamBent, clamBent), side(SIDE_TOP, [0, 14], seg(-38, 42, 0, 50, -50), clamBent)],
    focus: [{ seg: 'nt', at: 0.25, w: 0.7 }] };

  /* ---------- Lying face down ---------- */
  A.proneBend = { env: 'bed', prone: true,
    keys: [mk(LH, 180, seg(0, 0, 25), seg(0, 0, 25)), mk(LH, 180, seg(0, -112, -22), seg(0, 0, 25))],
    focus: [{ seg: 'nt', at: 0.5 }] };

  A.proneLegLift = { env: 'bed', prone: true,
    keys: [mk(LH, 180, seg(0, 0, 25), seg(0, 0, 25)), mk(LH, 180, seg(-18, -18, 7), seg(0, 0, 25))],
    focus: [{ seg: 'nt', at: 0.12, w: 0.7 }, { seg: 'nt', at: 0.6, w: 0.5 }],
    arrows: [{ p: 'na', dir: -90, len: 20, gap: 10 }] };

  /* ---------- Sitting ---------- */
  const chairHip = [112, 144];
  A.seatedExt = { env: 'chair',
    keys: [mk(chairHip, -90, seg(0, 90, 0), seg(0, 90, 0)), mk(chairHip, -90, seg(0, 0, -85), seg(0, 90, 0))],
    focus: [{ seg: 'nt', at: 0.55, w: 0.8 }] };

  A.seatedFlex = { env: 'chair',
    keys: [mk(chairHip, -90, seg(0, 90, 0), seg(0, 90, 0)), mk(chairHip, -90, seg(0, 126, 36), seg(0, 90, 0))],
    focus: [{ seg: 'nt', at: 0.55, w: 0.8 }] };

  const sitA = stand(chairHip, -90, [162, 189], [162, 189]);
  const sitM = stand([140, 108], -55, [162, 189], [162, 189]);
  const sitB = stand([162, 93], -90, [162, 189], [162, 189]);
  A.sitStand = { env: 'chair', keys: [sitA, sitM, sitB],
    focus: [{ seg: 'nt', at: 0.5 }, { seg: 'tr', at: 0.05, w: 0.5 }] };

  /* ---------- Standing ---------- */
  const S0 = stand([150, 92], -90, [150, 188], [150, 188]);

  A.tke = { env: 'floor',
    keys: [stand([140, 100], -90, [150, 188], [150, 188]), S0],
    focus: [{ seg: 'nt', at: 0.55, w: 0.8 }], arrows: [{ p: 'nk', dir: 180, len: 20, gap: 8 }] };

  A.miniSquat = { env: 'floor',
    keys: [stand([170, 92], -90, [170, 188], [170, 188]), stand([155, 122], -68, [170, 188], [170, 188])],
    focus: [{ seg: 'nt', at: 0.5 }, { seg: 'tr', at: 0.05, w: 0.5 }] };

  A.wallSquat = { env: 'wall',
    keys: [stand([128, 92], -90, [170, 188], [170, 188]), stand([128, 140], -90, [170, 188], [170, 188])],
    focus: [{ seg: 'nt', at: 0.5 }] };

  A.stepUp = { env: 'step',
    keys: [
      stand([165, 92], -88, [205, 160], [150, 188]),
      stand([190, 90], -85, [205, 160], [172, 176]),
      stand([205, 64], -90, [205, 160], [232, 134]),
    ],
    focus: [{ seg: 'nt', at: 0.5 }, { seg: 'tr', at: 0.05, w: 0.4 }] };

  A.lunge = { env: 'floor',
    keys: [stand([150, 92], -90, [190, 188], [112, 188]), stand([150, 130], -90, [190, 188], [112, 188])],
    focus: [{ seg: 'nt', at: 0.5 }, { seg: 'tr', at: 0.05, w: 0.4 }] };

  A.heelRaise = { env: 'floor',
    keys: [stand([150, 92], -90, [150, 188], [150, 188], 0, 0),
      stand([158, 78], -90, [158, 174], [158, 174], 60, 60)],
    focus: [{ seg: 'ns', at: 0.45, w: 0.8 }] };

  A.standCurl = { env: 'floor',
    keys: [mk([150, 92], -90, seg(90, 90, 0), seg(90, 90, 0)), mk([150, 92], -90, seg(88, 162, 62), seg(90, 90, 0))],
    focus: [{ seg: 'nt', at: 0.5 }] };

  A.quadStretch = { env: 'floor',
    keys: [mk([150, 92], -90, seg(90, 90, 0), seg(90, 90, 0)), mk([150, 92], -90, seg(92, 200, 110), seg(90, 90, 0))],
    focus: [{ seg: 'nt', at: 0.5, w: 0.9 }] };

  A.hinge = { env: 'floor',
    keys: [mk([150, 92], -90, seg(90, 90, 0), seg(90, 90, 0)),
      mk([146, 94], 8, leg([146, 94], [150, 188], 0), seg(188, 188, 98))],
    focus: [{ seg: 'nt', at: 0.5 }, { seg: 'tr', at: 0.05, w: 0.5 }] };

  /* The raised leg is the "near" leg for a march */
  A.march = { env: 'floor',
    keys: [S0, stand([150, 92], -90, [180, 150], [150, 188])],
    focus: [{ seg: 'nt', at: 0.3, w: 0.8 }] };

  /* The standing (near) leg is the one working while the far leg is lifted */
  A.slStance = { env: 'floor',
    keys: [S0, stand([150, 92], -90, [150, 188], [180, 150])],
    focus: [{ seg: 'nt', at: 0.3, w: 0.7 }, { seg: 'ns', at: 0.5, w: 0.7 }] };

  /* Front view: near leg on the left of the screen */
  const frontHip = [141, 92];
  const front = (n, f) => mk(frontHip, -90, n, f, [18, 0]);
  A.standAbd = { env: 'floor', plane: 'front',
    keys: [front(seg(90, 90, 180), seg(90, 90, 0)), front(seg(120, 120, 180), seg(90, 90, 0))],
    focus: [{ seg: 'nt', at: 0.25, w: 0.8 }], arrows: [{ p: 'na', dir: 180, len: 20, gap: 12 }] };

  const wsA = mk([131, 92], -90, leg([131, 92], [130, 188], 180), leg([149, 92], [170, 188], 0), [18, 0]);
  const wsB = mk([151, 92], -90, leg([151, 92], [130, 188], 180), leg([169, 92], [170, 188], 0), [18, 0]);
  A.weightShift = { env: 'floor', plane: 'front', keys: [wsA, wsB],
    focus: [{ seg: 'nt', at: 0.2, w: 0.7 }, { seg: 'ft', at: 0.2, w: 0.7 }] };

  /* ---------- Environment ---------- */
  function envShapes(name) {
    switch (name) {
      case 'bed': return [['rect', { x: 14, y: 190, width: 292, height: 14, rx: 7, class: 'env' }]];
      case 'bedTop': return [['rect', { x: 24, y: 62, width: 272, height: 100, rx: 14, class: 'env' }]];
      case 'floor': return [['line', { x1: 14, y1: G, x2: 306, y2: G, class: 'env-line' }]];
      case 'chair': return [['line', { x1: 14, y1: G, x2: 306, y2: G, class: 'env-line' }],
        ['rect', { x: 92, y: 151, width: 84, height: 8, rx: 3, class: 'env' }],
        ['rect', { x: 86, y: 96, width: 8, height: 62, rx: 3, class: 'env' }],
        ['rect', { x: 96, y: 158, width: 6, height: 36, class: 'env' }],
        ['rect', { x: 166, y: 158, width: 6, height: 36, class: 'env' }]];
      case 'wall': return [['line', { x1: 14, y1: G, x2: 306, y2: G, class: 'env-line' }],
        ['rect', { x: 112, y: 24, width: 10, height: 170, class: 'env' }]];
      case 'step': return [['line', { x1: 14, y1: G, x2: 306, y2: G, class: 'env-line' }],
        ['rect', { x: 186, y: 166, width: 70, height: 28, rx: 3, class: 'env' }]];
      default: return [];
    }
  }

  /* ---------- Rendering ---------- */
  const el = (name, attrs = {}) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };

  function solve(p) {
    const hn = p.hip, hf = [p.hip[0] + p.hip2[0], p.hip[1] + p.hip2[1]];
    const base = [(hn[0] + hf[0]) / 2, (hn[1] + hf[1]) / 2];
    const fs = o => Math.cos(rad(o || 0));
    const nk = pt(hn, p.n.t, L.th * fs(p.n.to)), na = pt(nk, p.n.s, L.sh * fs(p.n.so)), nf = pt(na, p.n.f, L.ft * fs(p.n.fo));
    const fk = pt(hf, p.f.t, L.th * fs(p.f.to)), fa = pt(fk, p.f.s, L.sh * fs(p.f.so)), ff = pt(fa, p.f.f, L.ft * fs(p.f.fo));
    const sh = pt(base, p.trunk, L.tr), hd = pt(sh, p.trunk, L.hd + 3);
    return { hip: hn, hf, base, nk, na, nf, fk, fa, ff, sh, hd };
  }

  function lerpSeg(a, b, t) {
    const o = k => lerp(a[k] || 0, b[k] || 0, t);
    return { t: lerp(a.t, b.t, t), s: lerp(a.s, b.s, t), f: lerp(a.f, b.f, t), to: o('to'), so: o('so'), fo: o('fo') };
  }
  function lerpPose(a, b, t) {
    return {
      hip: [lerp(a.hip[0], b.hip[0], t), lerp(a.hip[1], b.hip[1], t)],
      hip2: [lerp(a.hip2[0], b.hip2[0], t), lerp(a.hip2[1], b.hip2[1], t)],
      trunk: lerp(a.trunk, b.trunk, t),
      n: lerpSeg(a.n, b.n, t), f: lerpSeg(a.f, b.f, t),
    };
  }
  function poseAt(keys, t) {
    if (keys.length === 1) return keys[0];
    const x = cl(t, 0, 1) * (keys.length - 1);
    const i = Math.min(keys.length - 2, Math.floor(x));
    return lerpPose(keys[i], keys[i + 1], x - i);
  }

  class Fig {
    constructor(parent, cls) {
      this.g = el('g', { class: `fig ${cls}` });
      parent.appendChild(this.g);
      const line = (c, w) => { const l = el('line', { class: c, 'stroke-width': w }); this.g.appendChild(l); return l; };
      this.ft = line('far', 13); this.fs = line('far', 10); this.ff = line('far', 6);
      this.tr = line('body', 15);
      this.hd = el('circle', { class: 'head', r: L.hd }); this.g.appendChild(this.hd);
      this.nt = line('near', 13); this.ns = line('near', 10); this.nf = line('near', 6);
      // Joint discs make knees, hips and ankles read as joints, not just line ends
      this.jh = el('circle', { class: 'joint', r: 7 });
      this.jk = el('circle', { class: 'joint', r: 6 });
      this.ja = el('circle', { class: 'joint', r: 4.5 });
      [this.jh, this.jk, this.ja].forEach(c => this.g.appendChild(c));
    }
    place(pose) {
      const q = solve(pose);
      const set = (l, a, b) => { l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); };
      set(this.ft, q.hf, q.fk); set(this.fs, q.fk, q.fa); set(this.ff, q.fa, q.ff);
      set(this.tr, q.base, q.sh);
      this.hd.setAttribute('cx', q.hd[0]); this.hd.setAttribute('cy', q.hd[1]);
      set(this.nt, q.hip, q.nk); set(this.ns, q.nk, q.na); set(this.nf, q.na, q.nf);
      const at = (c, p) => { c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); };
      at(this.jh, q.hip); at(this.jk, q.nk); at(this.ja, q.na);
      return q;
    }
  }

  const SEGS = {
    nt: q => [q.hip, q.nk], ns: q => [q.nk, q.na], nf: q => [q.na, q.nf],
    ft: q => [q.hf, q.fk], fs: q => [q.fk, q.fa], ff: q => [q.fa, q.ff],
    tr: q => [q.base, q.sh],
  };

  // Finds the body point that travels furthest in this exercise (knee, ankle, hip...)
  // and samples its path, so the guide can draw the route the patient should follow.
  const TRAIL_JOINTS = ['nk', 'na', 'nf', 'hip', 'hd'];
  function trailOf(keys) {
    const a = solve(keys[0]), b = solve(keys[keys.length - 1]);
    let best = null, bestD = 0;
    TRAIL_JOINTS.forEach(j => {
      const d = Math.hypot(a[j][0] - b[j][0], a[j][1] - b[j][1]);
      if (d > bestD) { bestD = d; best = j; }
    });
    if (!best || bestD < 6) return null;
    const pts = [];
    for (let i = 0; i <= 30; i++) pts.push(solve(poseAt(keys, i / 30))[best]);
    return { joint: best, pts };
  }

  class Guide {
    constructor(svg, paused = () => false) {
      this.svg = svg; this.paused = paused;
      this.def = null; this.timing = { lift: 2, hold: 1, lower: 2 };
      this.phase = ''; this.dur = 1000; this.el = 0; this.clock = 0; this.pulse = 0;
      this.last = 0; this.raf = 0; this.is3d = false;
    }

    load(key, timing) {
      this.timing = { ...this.timing, ...timing };
      this.def = A[key] || null;
      this.svg.innerHTML = '';
      this.glows = []; this.arrows = []; this.balls = [];
      if (!this.def) return false;
      const d = this.def;
      // Lying exercises use a wider, shorter frame so the figure fills the panel
      this.svg.setAttribute('viewBox', { bed: '0 56 320 156', bedTop: '0 44 320 160' }[d.env] || '0 -24 320 244');
      envShapes(d.env).forEach(([n, a]) => this.svg.appendChild(el(n, a)));
      (d.props || []).forEach(p => { if (p.t === 'circle') this.svg.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.r, class: 'env' })); });
      this.ghost = new Fig(this.svg, 'ghost');
      this.ghost.place(d.keys[d.keys.length - 1]);
      this.trail = trailOf(d.keys);
      if (this.trail) {
        this.svg.appendChild(el('polyline', { class: 'trail', points: this.trail.pts.map(p => p.join(',')).join(' ') }));
      }
      this.glows = (d.focus || []).map(f => { const e = el('ellipse', { class: 'glow', ry: 12 }); this.svg.appendChild(e); return { f, e }; });
      this.fig = new Fig(this.svg, 'main');
      this.tracer = this.trail ? el('circle', { class: 'tracer', r: 4.5 }) : null;
      if (this.tracer) this.svg.appendChild(this.tracer);
      this.arrows = (d.arrows || []).map(a => {
        const g = el('g', { class: 'arrow' });
        g.appendChild(el('line', { 'stroke-width': 3, 'stroke-linecap': 'round' }));
        g.appendChild(el('polygon', {}));
        this.svg.appendChild(g); return { a, g };
      });
      this.balls = (d.props || []).filter(p => p.t === 'ball').map(p => {
        const c = el('circle', { class: 'ball', r: p.r }); this.svg.appendChild(c); return { p, c };
      });
      this.clock = 0; this.el = 0;
      this.render(0, 0);
      return true;
    }

    setPhase(cls, ms) { this.phase = cls; this.dur = Math.max(1, ms); this.el = 0; }

    demoT() {
      const tm = this.timing;
      const up = cl(tm.lift, 1.4, 3.5), hold = tm.hold > 0 ? cl(tm.hold, 0.9, 2) : 0.6, down = cl(tm.lower || tm.lift, 1.4, 3.5), gap = 0.6;
      const x = this.clock % (gap + up + hold + down);
      if (x < gap) return { t: 0, hold: false };
      if (x < gap + up) return { t: ease((x - gap) / up), hold: false };
      if (x < gap + up + hold) return { t: 1, hold: true };
      return { t: 1 - ease((x - gap - up - hold) / down), hold: false };
    }

    frame(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      if (this.def) {
        const paused = this.paused();
        const live = ['lift', 'hold', 'lower', 'rest'].includes(this.phase);
        let t = 0, holding = false;
        if (!paused) { this.pulse += dt; if (live) this.el += dt * 1000; else this.clock += dt; }
        if (live) {
          const f = cl(this.el / this.dur, 0, 1);
          if (this.phase === 'lift') t = ease(f);
          else if (this.phase === 'hold') { t = 1; holding = true; }
          else if (this.phase === 'lower') t = 1 - ease(f);
        } else { const d = this.demoT(); t = d.t; holding = d.hold; }
        this.render(t, holding ? 0.5 + 0.5 * Math.sin(this.pulse * 7) : 0);
      }
      this.raf = requestAnimationFrame(n => this.frame(n));
    }

    render(t, pulse) {
      const d = this.def;
      const q = this.fig.place(poseAt(d.keys, t));
      const pts = { ...q, hip: q.hip };
      this.glows.forEach(({ f, e }) => {
        const [a, b] = SEGS[f.seg](q);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const c = [lerp(a[0], b[0], f.at), lerp(a[1], b[1], f.at)];
        e.setAttribute('cx', c[0]); e.setAttribute('cy', c[1]);
        e.setAttribute('rx', Math.max(12, len * 0.42 * (f.w || 1)));
        e.setAttribute('transform', `rotate(${ang(a, b)} ${c[0]} ${c[1]})`);
        // Breathes gently all the time, and brightens with the movement and the hold pulse
        const breathe = 0.5 + 0.5 * Math.sin(this.pulse * 2.5);
        e.style.opacity = Math.min(0.9, 0.1 + 0.45 * t + 0.12 * breathe + 0.25 * pulse).toFixed(3);
      });
      // Arrows nudge back and forth in their direction of travel to show which way to move
      const nudge = Math.sin(this.pulse * 5) * 2.5 * (0.4 + t);
      this.arrows.forEach(({ a, g }) => {
        const p = pts[a.p];
        const ux = Math.cos(rad(a.dir)), uy = Math.sin(rad(a.dir));
        const gap = a.gap + nudge;
        const tip = [p[0] - ux * gap, p[1] - uy * gap];
        const tail = [p[0] - ux * (gap + a.len), p[1] - uy * (gap + a.len)];
        const ln = g.firstChild; ln.setAttribute('x1', tail[0]); ln.setAttribute('y1', tail[1]);
        ln.setAttribute('x2', tip[0] - ux * 2); ln.setAttribute('y2', tip[1] - uy * 2);
        const px = -uy, py = ux;
        g.lastChild.setAttribute('points',
          `${tip[0]},${tip[1]} ${tip[0] - ux * 9 + px * 5},${tip[1] - uy * 9 + py * 5} ${tip[0] - ux * 9 - px * 5},${tip[1] - uy * 9 - py * 5}`);
        g.style.opacity = cl(0.2 + t * 1.1, 0, 1).toFixed(3);
      });
      this.balls.forEach(({ p, c }) => {
        const at = pts[p.p];
        c.setAttribute('cx', at[0] + 2); c.setAttribute('cy', at[1] + 1);
        c.setAttribute('r', (p.r - p.shrink * t).toFixed(2));
      });
      if (this.tracer) {
        const at = q[this.trail.joint];
        this.tracer.setAttribute('cx', at[0]); this.tracer.setAttribute('cy', at[1]);
      }
    }

    start() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(n => this.frame(n)); } }
    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
    setVisible(v) { this.svg.style.display = v ? '' : 'none'; }
    dispose() { this.stop(); this.svg.innerHTML = ''; }
  }

  window.Guide = Guide;
  window.hasAnim = key => !!A[key];
  window.GuideKit = { A, L, G, BY, rad, cl, poseAt, Guide };

  // Uses the 3D renderer when it is wanted and the device supports it, otherwise the 2D one.
  window.createGuide = (svg, paused, want3d) =>
    want3d && window.Guide3D && window.Guide3D.supported() ? new window.Guide3D(svg, paused) : new Guide(svg, paused);
})();
