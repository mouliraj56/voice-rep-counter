/* 3D exercise guide built on Three.js.
   It reuses the 2D pose keyframes from anim.js: each animation's drawing plane is placed
   in 3D space, legs get hip width, and the segments are drawn as shaded capsules. */
(() => {
  'use strict';
  if (!window.THREE || !window.GuideKit) return;

  const T = window.THREE;
  const { A, L, G, rad, cl, poseAt, Guide } = window.GuideKit;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const UP = V3(0, 1, 0);
  const C2 = [160, 150];

  /* How each 2D drawing plane sits in the world.
     U = 2D x, V = 2D y (down), W = out of the page. sep = half hip width added along W.
     lat = axis across the body (shoulders/hips). footW = feet point along W. */
  const PLANES = {
    sag: { U: V3(1, 0, 0), V: V3(0, -1, 0), W: V3(0, 0, 1), sep: 11, lat: 'W', cam: V3(0.35, 0.42, 1) },
    sidelie: { U: V3(1, 0, 0), V: V3(0, -1, 0), W: V3(0, 0, 1), sep: 0, lat: 'V', cam: V3(0.25, 0.75, 1), footW: true },
    front: { U: V3(0, 0, -1), V: V3(0, -1, 0), W: V3(1, 0, 0), sep: 0, lat: 'U', cam: V3(1, 0.42, 0.6), footW: true },
    top: { U: V3(1, 0, 0), V: V3(0, 0, -1), W: V3(0, 1, 0), sep: 0, lat: 'V', cam: V3(0.35, 1.1, 0.9), footW: true },
  };

  const M = (P, x, y, w = 0) => P.U.clone().multiplyScalar(x - C2[0]).addScaledVector(P.V, y - C2[1]).addScaledVector(P.W, w);
  const D = (P, a, o = 0) => {
    const ca = Math.cos(rad(a)), sa = Math.sin(rad(a)), co = Math.cos(rad(o)), so = Math.sin(rad(o));
    return P.U.clone().multiplyScalar(ca * co).addScaledVector(P.V, sa * co).addScaledVector(P.W, so);
  };

  function solve3(p, P, prone) {
    const hip = M(P, p.hip[0], p.hip[1], P.sep);
    const hf = M(P, p.hip[0] + p.hip2[0], p.hip[1] + p.hip2[1], -P.sep);
    const base = hip.clone().add(hf).multiplyScalar(0.5);
    const leg = (h, s) => {
      const k = h.clone().addScaledVector(D(P, s.t, s.to), L.th);
      const a = k.clone().addScaledVector(D(P, s.s, s.so), L.sh);
      const f = a.clone().addScaledVector(P.footW ? P.W : D(P, s.f, s.fo), L.ft);
      return [k, a, f];
    };
    const [nk, na, nf] = leg(hip, p.n);
    const [fk, fa, ff] = leg(hf, p.f);
    const td = D(P, p.trunk);
    const sh = base.clone().addScaledVector(td, L.tr);
    const hd = sh.clone().addScaledVector(td, L.hd + 3);
    // Facing: in the side plane the chest faces 90° from the trunk; elsewhere it faces W
    const face = P === PLANES.sag
      ? P.U.clone().multiplyScalar(-Math.sin(rad(p.trunk))).addScaledVector(P.V, Math.cos(rad(p.trunk)))
      : P.W.clone();
    if (prone) face.negate();
    return { hip, hf, base, nk, na, nf, fk, fa, ff, sh, hd, td, face, lat: P[P.lat].clone() };
  }

  const SEG3 = {
    nt: q => [q.hip, q.nk], ns: q => [q.nk, q.na], nf: q => [q.na, q.nf],
    ft: q => [q.hf, q.fk], fs: q => [q.fk, q.fa], ff: q => [q.fa, q.ff],
    tr: q => [q.base, q.sh],
  };

  function themeColors() {
    const css = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme !== 'light';
    return {
      accent: css.getPropertyValue('--accent').trim() || '#2dd4bf',
      arrow: css.getPropertyValue('--arrow').trim() || '#fbbf24',
      body: dark ? '#9ea9cf' : '#5a6896', far: dark ? '#5d6890' : '#a3add0',
      mattress: dark ? '#33406a' : '#c9d3ee', frame: dark ? '#252e4f' : '#aab5d6', roll: dark ? '#4b5a8c' : '#e4e9f7',
      floor: dark ? '#1a2140' : '#dde3f1', wood: dark ? '#6b5440' : '#b08f6a', wall: dark ? '#2a3355' : '#cfd6ea',
      step: dark ? '#3a466e' : '#b9c3e0',
    };
  }

  const std = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });

  /* A capsule-and-sphere mannequin */
  class Fig3D {
    constructor(parent, mats, castShadow, pelvisLen) {
      this.g = new T.Group(); parent.add(this.g);
      const cap = (r, len, mat) => {
        const m = new T.Mesh(new T.CapsuleGeometry(r, Math.max(0.5, len), 4, 12), mat);
        m.castShadow = castShadow; this.g.add(m); return m;
      };
      const ball = (r, mat) => {
        const m = new T.Mesh(new T.SphereGeometry(r, 20, 14), mat);
        m.castShadow = castShadow; this.g.add(m); return m;
      };
      this.nt = cap(7.5, L.th, mats.near); this.ns = cap(5.8, L.sh, mats.near); this.nf = cap(3.8, L.ft, mats.near);
      this.ft = cap(7.5, L.th, mats.far); this.fs = cap(5.8, L.sh, mats.far); this.ff = cap(3.8, L.ft, mats.far);
      this.pelvis = cap(8.5, pelvisLen, mats.body);
      this.trunk = cap(10.5, L.tr - 14, mats.body);
      this.shoulders = cap(6.5, 28, mats.body);
      this.neck = cap(4, 5, mats.body);
      this.head = ball(L.hd, mats.body);
      this.nose = ball(2.8, mats.body);
      this.arms = [1, -1].map(() => [cap(4.3, 30, mats.body), cap(3.7, 28, mats.body)]);
      this.knee = ball(6.6, mats.joint); this.ankle = ball(5, mats.joint);
    }

    static put(m, a, b) {
      m.position.copy(a).add(b).multiplyScalar(0.5);
      const d = b.clone().sub(a);
      if (d.lengthSq() > 1e-6) m.quaternion.setFromUnitVectors(UP, d.normalize());
    }

    place(q, gravityArms) {
      const put = Fig3D.put;
      put(this.nt, q.hip, q.nk); put(this.ns, q.nk, q.na); put(this.nf, q.na, q.nf);
      put(this.ft, q.hf, q.fk); put(this.fs, q.fk, q.fa); put(this.ff, q.fa, q.ff);
      put(this.pelvis, q.hip, q.hf);
      put(this.trunk, q.base.clone().addScaledVector(q.td, 7), q.sh.clone().addScaledVector(q.td, -7));
      const sL = q.sh.clone().addScaledVector(q.lat, 15), sR = q.sh.clone().addScaledVector(q.lat, -15);
      put(this.shoulders, sL, sR);
      put(this.neck, q.sh, q.hd);
      this.head.position.copy(q.hd);
      this.nose.position.copy(q.hd).addScaledVector(q.face, L.hd - 1);
      [sL, sR].forEach((s, i) => {
        const side = i ? -1 : 1;
        const down = gravityArms ? V3(0, -1, 0) : q.td.clone().negate();
        const dir = down.addScaledVector(q.lat, side * 0.14).normalize();
        const elbow = s.clone().addScaledVector(dir, 32);
        put(this.arms[i][0], s, elbow);
        put(this.arms[i][1], elbow, elbow.clone().addScaledVector(dir, 30));
      });
      this.knee.position.copy(q.nk); this.ankle.position.copy(q.na);
    }
  }

  class Guide3D extends Guide {
    static supported() {
      if (Guide3D._ok !== undefined) return Guide3D._ok;
      try {
        const c = document.createElement('canvas');
        Guide3D._ok = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch { Guide3D._ok = false; }
      return Guide3D._ok;
    }

    constructor(svg, paused) {
      super(svg, paused);
      this.is3d = true;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'guide3d';
      this.canvas.dataset.tip = 'Drag to rotate the figure. Double-click to reset the view.';
      svg.style.display = 'none';
      svg.after(this.canvas);
      this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.camera = new T.PerspectiveCamera(32, 1.6, 1, 4000);
      this.yaw = 0; this.pitch = 0; this.w = 0; this.h = 0;
      this.bindDrag();
    }

    bindDrag() {
      const c = this.canvas;
      c.addEventListener('pointerdown', e => {
        this.drag = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (!this.drag) return;
        this.yaw = this.drag.yaw - (e.clientX - this.drag.x) * 0.01;
        this.pitch = cl(this.drag.pitch + (e.clientY - this.drag.y) * 0.006, -0.6, 0.7);
      });
      const end = () => { this.drag = null; };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      c.addEventListener('dblclick', () => { this.yaw = 0; this.pitch = 0; });
    }

    disposeScene() {
      if (!this.scene) return;
      this.scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
      });
      this.scene = null;
    }

    load(key, timing) {
      this.timing = { ...this.timing, ...timing };
      this.def = A[key] || null;
      this.disposeScene();
      if (!this.def) return false;
      const d = this.def;
      const P = this.P = PLANES[d.plane || 'sag'];
      this.prone = !!d.prone;
      this.gravityArms = ['floor', 'chair', 'wall', 'step'].includes(d.env);
      const col = themeColors();
      const scene = this.scene = new T.Scene();

      scene.add(new T.HemisphereLight(0xffffff, 0x3a4470, 0.5));
      const sun = new T.DirectionalLight(0xffffff, 0.7);
      sun.position.set(120, 260, 200);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 });
      sun.shadow.bias = -0.0006;
      scene.add(sun, sun.target);

      this.buildEnv(d.env, col);

      const mats = {
        near: std(col.accent, { roughness: 0.45, emissive: new T.Color(col.accent), emissiveIntensity: 0.08 }),
        far: std(col.far), body: std(col.body), joint: std(col.accent, { roughness: 0.35 }),
      };
      const k0 = solve3(d.keys[0], P, this.prone);
      const pelvisLen = Math.max(0.5, k0.hip.distanceTo(k0.hf));

      const ghostMat = new T.MeshBasicMaterial({ color: col.body, transparent: true, opacity: 0.13, depthWrite: false });
      this.ghost = new Fig3D(scene, { near: ghostMat, far: ghostMat, body: ghostMat, joint: ghostMat }, false, pelvisLen);
      this.ghost.place(solve3(d.keys[d.keys.length - 1], P, this.prone), this.gravityArms);

      this.fig = new Fig3D(scene, mats, true, pelvisLen);

      this.glows = (d.focus || []).map(f => {
        const m = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({
          color: 0xff4d6d, transparent: true, opacity: 0.4, depthWrite: false,
        }));
        m.renderOrder = 2;
        scene.add(m); return { f, m };
      });

      const arrowMat = new T.MeshBasicMaterial({ color: col.arrow, transparent: true });
      this.arrows = (d.arrows || []).map(a => {
        const g = new T.Group();
        const head = new T.Mesh(new T.ConeGeometry(4.5, 10, 16), arrowMat);
        head.position.y = -5;
        const shaft = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, a.len, 10), arrowMat);
        shaft.position.y = -10 - a.len / 2;
        g.add(head, shaft); scene.add(g);
        return { a, g };
      });
      this.arrowMat = arrowMat;

      this.balls = (d.props || []).filter(p => p.t === 'ball').map(p => {
        const m = new T.Mesh(new T.SphereGeometry(p.r, 20, 14), std('#fbbf24', { roughness: 0.4 }));
        m.castShadow = true; scene.add(m); return { p, m };
      });

      this.trail = this.makeTrail(d, col);
      this.frame3d(d);
      this.clock = 0; this.el = 0;
      this.render(0, 0);
      return true;
    }

    box(u0, u1, v0, v1, w0, w1, color, cast = false) {
      const P = this.P, ab = v => V3(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
      const size = ab(P.U).multiplyScalar(Math.abs(u1 - u0))
        .add(ab(P.V).multiplyScalar(Math.abs(v1 - v0)))
        .add(ab(P.W).multiplyScalar(Math.abs(w1 - w0)));
      const m = new T.Mesh(new T.BoxGeometry(size.x, size.y, size.z), std(color, { roughness: 0.85 }));
      m.position.copy(M(P, (u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2));
      m.receiveShadow = true; m.castShadow = cast;
      this.scene.add(m);
      return m;
    }

    floor(color) {
      const m = new T.Mesh(new T.CylinderGeometry(300, 300, 2, 64), std(color, { roughness: 0.95 }));
      m.position.copy(M(this.P, C2[0], G + 1, 0));
      m.receiveShadow = true;
      this.scene.add(m);
    }

    buildEnv(env, col) {
      const P = this.P;
      if (env === 'bed') {
        this.box(14, 306, 190, 212, -44, 44, col.mattress);
        this.box(18, 302, 212, 222, -46, 46, col.frame);
      } else if (env === 'bedTop') {
        this.box(24, 296, 62, 162, -30, -9, col.mattress);
        this.box(28, 292, 66, 158, -38, -30, col.frame);
      } else if (env === 'floor') {
        this.floor(col.floor);
      } else if (env === 'chair') {
        this.floor(col.floor);
        this.box(92, 176, 151, 159, -28, 28, col.wood, true);
        this.box(86, 94, 96, 158, -28, 28, col.wood, true);
        [[96, 102], [166, 172]].forEach(([u0, u1]) => [[20, 26], [-26, -20]].forEach(([w0, w1]) =>
          this.box(u0, u1, 159, G, w0, w1, col.wood, true)));
      } else if (env === 'wall') {
        this.floor(col.floor);
        this.box(112, 122, 24, G, -80, 80, col.wall);
      } else if (env === 'step') {
        this.floor(col.floor);
        this.box(186, 256, 166, G, -38, 38, col.step, true);
      }
      (this.def.props || []).filter(p => p.t === 'circle').forEach(p => {
        const m = new T.Mesh(new T.CylinderGeometry(p.r, p.r, 70, 24), std(col.roll, { roughness: 0.8 }));
        m.position.copy(M(P, p.x, p.y, 0));
        m.quaternion.setFromUnitVectors(UP, P.W.clone());
        m.receiveShadow = true; m.castShadow = true;
        this.scene.add(m);
      });
    }

    // The joint that travels furthest gets a dotted path and a moving marker
    makeTrail(d, col) {
      const keys = d.keys, P = this.P;
      const a = solve3(keys[0], P, this.prone), b = solve3(keys[keys.length - 1], P, this.prone);
      let best = null, bestD = 0;
      ['nk', 'na', 'nf', 'hip', 'hd'].forEach(j => { const dd = a[j].distanceTo(b[j]); if (dd > bestD) { bestD = dd; best = j; } });
      if (!best || bestD < 6) return null;
      const pts = [];
      for (let i = 0; i <= 40; i++) pts.push(solve3(poseAt(keys, i / 40), P, this.prone)[best]);
      const line = new T.Line(new T.BufferGeometry().setFromPoints(pts),
        new T.LineDashedMaterial({ color: col.accent, dashSize: 3, gapSize: 5, transparent: true, opacity: 0.85 }));
      line.computeLineDistances();
      this.scene.add(line);
      const tracer = new T.Mesh(new T.SphereGeometry(4, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff }));
      this.scene.add(tracer);
      return { joint: best, tracer };
    }

    // Bounds of the whole movement; the camera is fitted to it on the next render
    frame3d(d) {
      const box = new T.Box3();
      [0, 0.25, 0.5, 0.75, 1].forEach(t => {
        const q = solve3(poseAt(d.keys, t), this.P, this.prone);
        ['hip', 'hf', 'nk', 'na', 'nf', 'fk', 'fa', 'ff', 'sh', 'hd'].forEach(k => box.expandByPoint(q[k]));
      });
      box.expandByScalar(13);
      this.bounds = box;
      this.target = box.getCenter(new T.Vector3());
      this.dist = 400; this.w = 0;
      const sun = this.scene.children.find(o => o.isDirectionalLight);
      if (sun) { sun.target.position.copy(this.target); sun.position.copy(this.target).add(V3(120, 260, 200)); }
    }

    camDir(sway = 0) {
      const base = this.P.cam.clone().normalize();
      const az = Math.atan2(base.x, base.z) + this.yaw + sway;
      const el = cl(Math.asin(base.y) + this.pitch, 0.05, 1.35);
      return V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    }

    // Moves the camera until the movement's bounding box fills about 85% of the view
    fit() {
      const b = this.bounds, dir = this.camDir(), cam = this.camera;
      const corners = [];
      for (let i = 0; i < 8; i++) {
        corners.push(V3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
      }
      let dist = 600;
      for (let it = 0; it < 4; it++) {
        cam.position.copy(this.target).addScaledVector(dir, dist);
        cam.lookAt(this.target); cam.updateMatrixWorld();
        let m = 0;
        corners.forEach(c => { const p = c.clone().project(cam); m = Math.max(m, Math.abs(p.x), Math.abs(p.y)); });
        dist *= m / 0.85;
      }
      this.dist = Math.max(140, dist);
    }

    render(t, pulse) {
      if (!this.scene) return;
      const c = this.canvas, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      if (w !== this.w || h !== this.h) {
        this.w = w; this.h = h;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
        this.fit();
      }
      const d = this.def, P = this.P;
      const q = solve3(poseAt(d.keys, t), P, this.prone);
      this.fig.place(q, this.gravityArms);

      const breathe = 0.5 + 0.5 * Math.sin(this.pulse * 2.5);
      this.glows.forEach(({ f, m }) => {
        const [a, b] = SEG3[f.seg](q);
        const len = a.distanceTo(b);
        m.position.copy(a).lerp(b, f.at);
        m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
        m.scale.set(12, Math.max(12, len * 0.42 * (f.w || 1)), 12);
        m.material.opacity = Math.min(0.8, 0.08 + 0.4 * t + 0.1 * breathe + 0.22 * pulse);
      });

      const nudge = Math.sin(this.pulse * 5) * 2.5 * (0.4 + t);
      this.arrows.forEach(({ a, g }) => {
        const dir = D(P, a.dir);
        g.position.copy(q[a.p]).addScaledVector(dir, -(a.gap + nudge));
        g.quaternion.setFromUnitVectors(UP, dir);
      });
      if (this.arrowMat) this.arrowMat.opacity = cl(0.25 + t * 1.1, 0, 1);

      this.balls.forEach(({ p, m }) => {
        m.position.copy(q.nk).add(q.fk).multiplyScalar(0.5);
        m.scale.setScalar((p.r - p.shrink * t) / p.r);
      });

      if (this.trail) this.trail.tracer.position.copy(q[this.trail.joint]);

      // Gentle automatic sway plus whatever the user dragged
      this.camera.position.copy(this.target).addScaledVector(this.camDir(Math.sin(this.pulse * 0.35) * 0.18), this.dist);
      this.camera.lookAt(this.target);
      this.renderer.render(this.scene, this.camera);
    }

    setVisible(v) { this.canvas.style.display = v ? '' : 'none'; this.svg.style.display = 'none'; }

    dispose() {
      this.stop();
      this.disposeScene();
      this.renderer.dispose();
      this.canvas.remove();
      this.svg.style.display = '';
    }
  }

  window.Guide3D = Guide3D;
})();
