// ph_solver.js — shared thread physics for the physical stitch models (results\stitch_phys\ph_*.html).
// Same method as results\thread_toy\thread_toy_3d.html (accepted by the user 2026-11-28):
// Verlet + constraint projection: fixed segment length, optional bending, obstacles (fabric slab with punctures,
// rods), thread–thread contact (all threads, crossing = over / under), auto tighten per thread, solve to rest.
// The thread is weightless (tension only). Units = model units (1 mm = 1.5).
const PH = (() => {

  // ---------- threads ----------
  // pts: polyline [THREE.Vector3 | {x,y,z}], h: particle spacing; the first and last particle are fixed (thread ends)
  function makeThread(pts, h, opt = {}) {
    const seg = [], acc = [0];
    for (let i = 1; i < pts.length; i++) {
      seg.push(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z));
      acc.push(acc[i - 1] + seg[i - 1]);
    }
    const total = acc[acc.length - 1], n = Math.max(2, Math.round(total / h) + 1);
    const t = { n, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n),
      ox: new Float64Array(n), oy: new Float64Array(n), oz: new Float64Array(n), fixed: new Uint8Array(n),
      R: opt.R ?? 0.1, color: opt.color ?? 0x1E88E5, auto: opt.auto ?? true, name: opt.name ?? 'thread' };
    for (let k = 0, i = 1; k < n; k++) {
      const s = total * k / (n - 1);
      while (i < acc.length - 1 && acc[i] < s) i++;
      const f = (s - acc[i - 1]) / (seg[i - 1] || 1), a = pts[i - 1], b = pts[i];
      t.x[k] = t.ox[k] = a.x + (b.x - a.x) * f; t.y[k] = t.oy[k] = a.y + (b.y - a.y) * f; t.z[k] = t.oz[k] = a.z + (b.z - a.z) * f;
    }
    t.L0 = t.L0full = total / (n - 1);
    t.fixed[0] = t.fixed[n - 1] = 1;
    return t;
  }
  const length = t => { let s = 0; for (let i = 1; i < t.n; i++) s += Math.hypot(t.x[i] - t.x[i - 1], t.y[i] - t.y[i - 1], t.z[i] - t.z[i - 1]); return s; };

  // ---------- world ----------
  function makeWorld(opt = {}) {
    return { threads: [], slabs: [], rods: [], gapTT: opt.gapTT ?? 0.02, gapObs: opt.gapObs ?? 0.02,
      iters: opt.iters ?? 40, damp: opt.damp ?? 0.9, bend: opt.bend ?? 0 };
  }

  function autoTighten(t) {             // shrink while slack; feed slowly only on a clear over-stretch
    if (!t.auto) return;
    const ratio = length(t) / (t.L0 * (t.n - 1));
    if (ratio < 1.01) t.L0 *= 0.995; else if (ratio > 1.05) t.L0 *= 1.003;
    t.L0 = Math.min(t.L0, t.L0full * 2);
  }

  function relax(t, a, b, len, k) {
    const dx = t.x[b] - t.x[a], dy = t.y[b] - t.y[a], dz = t.z[b] - t.z[a], d = Math.hypot(dx, dy, dz) || 1e-9;
    const fa = t.fixed[a], fb = t.fixed[b]; if (fa && fb) return;
    const diff = (d - len) / d * k, wa = fa ? 0 : fb ? 1 : 0.5, wb = fb ? 0 : fa ? 1 : 0.5;
    t.x[a] += dx * diff * wa; t.y[a] += dy * diff * wa; t.z[a] += dz * diff * wa;
    t.x[b] -= dx * diff * wb; t.y[b] -= dy * diff * wb; t.z[b] -= dz * diff * wb;
  }

  // fabric slab z0…z1 (x0…x1, y0…y1) with punctures (holes: {x, y, r}): the thread may cross the slab only inside
  // a hole; elsewhere it is pushed out to the nearest face or radially into the hole it is entering
  // s.cutY0 / s.cutY1 = true: the side y = y0 / y = y1 is a real EDGE (overedge cut edge, the edge of the lower ply of
  // the flat seam): the thread is pushed out of it sideways, so it wraps the edge; other sides = open fabric.
  function slabContact(w, s, t, i) {
    const R = t.R + w.gapObs, x = t.x[i], y = t.y[i], z = t.z[i], ey = s.cutY0 ? R : 0, ey1 = s.cutY1 ? R : 0;
    if (x < s.x0 || x > s.x1 || y < s.y0 - ey || y > s.y1 + ey1 || z > s.z1 + R || z < s.z0 - R) return;
    let hb = null, hd = Infinity;
    for (const h of s.holes) { const d = Math.hypot(x - h.x, y - h.y); if (d < hd) { hd = d; hb = h; } }
    if (hb && hd <= hb.r - t.R) return;                 // inside a hole: free
    const up = s.z1 + R - z, down = z - (s.z0 - R), side = hb && hd < hb.r + R ? hd - (hb.r - t.R) : Infinity;
    const cut = s.cutY0 ? y - (s.y0 - R) : Infinity;    // push out over the cut edge
    const cut1 = s.cutY1 ? (s.y1 + R) - y : Infinity;   // s.cutY1: the side y = y1 is a real edge too
    const m = Math.min(up, down, side, cut, cut1);
    if (m === cut) t.y[i] = s.y0 - R;
    else if (m === cut1) t.y[i] = s.y1 + R;
    else if (m === side) { const k = (hb.r - t.R) / hd; t.x[i] = hb.x + (x - hb.x) * k; t.y[i] = hb.y + (y - hb.y) * k; }
    else if (m === up) t.z[i] = s.z1 + R; else t.z[i] = s.z0 - R;
  }

  // rod = capsule a→b with radius r (fixed obstacle)
  function rodContact(w, rod, t, i) {
    const ex = rod.b.x - rod.a.x, ey = rod.b.y - rod.a.y, ez = rod.b.z - rod.a.z, L2 = ex * ex + ey * ey + ez * ez || 1e-9;
    let f = ((t.x[i] - rod.a.x) * ex + (t.y[i] - rod.a.y) * ey + (t.z[i] - rod.a.z) * ez) / L2; f = Math.max(0, Math.min(1, f));
    const cx = rod.a.x + ex * f, cy = rod.a.y + ey * f, cz = rod.a.z + ez * f;
    const dx = t.x[i] - cx, dy = t.y[i] - cy, dz = t.z[i] - cz, d = Math.hypot(dx, dy, dz), rmin = rod.r + t.R + w.gapObs;
    if (d < rmin && d > 1e-9) { const k = rmin / d; t.x[i] = cx + dx * k; t.y[i] = cy + dy * k; t.z[i] = cz + dz * k; }
  }

  // thread–thread contact for all threads through one hash grid
  const HS = 4096; let head = new Int32Array(HS), nxt, tid, pid, cx, cy;
  function contacts(w) {
    let N = 0; for (const t of w.threads) N += t.n;
    if (!nxt || nxt.length < N) { nxt = new Int32Array(N); tid = new Int32Array(N); pid = new Int32Array(N); cx = new Int32Array(N); cy = new Int32Array(N); }
    let D = 0; for (const t of w.threads) D = Math.max(D, 2 * t.R + w.gapTT);
    const key = (a, b) => ((a * 73856093) ^ (b * 19349663)) & (HS - 1);
    head.fill(-1);
    let g = 0;
    w.threads.forEach((t, ti) => { for (let i = 0; i < t.n; i++, g++) {
      const a = Math.floor(t.x[i] / D), b = Math.floor(t.y[i] / D), k = key(a, b);
      tid[g] = ti; pid[g] = i; cx[g] = a; cy[g] = b; nxt[g] = head[k]; head[k] = g; } });
    for (let p = 0; p < g; p++) {
      const ta = w.threads[tid[p]], i = pid[p];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let q = head[key(cx[p] + a, cy[p] + b)]; q >= 0; q = nxt[q]) {
        if (q <= p) continue;
        const tb = w.threads[tid[q]], j = pid[q];
        const dmin = ta.R + tb.R + w.gapTT;
        if (ta === tb && Math.abs(i - j) <= Math.ceil(dmin / ta.L0) + 1) continue;   // neighbours along the thread
        const dx = tb.x[j] - ta.x[i], dy = tb.y[j] - ta.y[i], dz = tb.z[j] - ta.z[i], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= dmin * dmin || d2 < 1e-14) continue;
        const fa = ta.fixed[i], fb = tb.fixed[j]; if (fa && fb) continue;
        const d = Math.sqrt(d2), c = (dmin - d) / d, wa = fa ? 0 : fb ? 1 : 0.5, wb = fb ? 0 : fa ? 1 : 0.5;
        ta.x[i] -= dx * c * wa; ta.y[i] -= dy * c * wa; ta.z[i] -= dz * c * wa;
        tb.x[j] += dx * c * wb; tb.y[j] += dy * c * wb; tb.z[j] += dz * c * wb;
      }
    }
  }

  function step(w) {
    for (const t of w.threads) {
      autoTighten(t);
      for (let i = 0; i < t.n; i++) {
        if (t.fixed[i]) { t.ox[i] = t.x[i]; t.oy[i] = t.y[i]; t.oz[i] = t.z[i]; continue; }
        const vx = (t.x[i] - t.ox[i]) * w.damp, vy = (t.y[i] - t.oy[i]) * w.damp, vz = (t.z[i] - t.oz[i]) * w.damp;
        t.ox[i] = t.x[i]; t.oy[i] = t.y[i]; t.oz[i] = t.z[i];
        t.x[i] += vx; t.y[i] += vy; t.z[i] += vz;
      }
    }
    for (let it = 0; it < w.iters; it++) {
      for (const t of w.threads) {
        for (let i = 0; i < t.n - 1; i++) relax(t, i, i + 1, t.L0, 1);
        if (w.bend > 0) for (let i = 0; i < t.n - 2; i++) relax(t, i, i + 2, 2 * t.L0, w.bend);
        for (let i = 0; i < t.n; i++) {
          if (t.fixed[i]) continue;
          for (const s of w.slabs) slabContact(w, s, t, i);
          for (const r of w.rods) rodContact(w, r, t, i);
        }
      }
      contacts(w);
    }
  }

  const maxMove = w => { let m = 0; for (const t of w.threads) for (let i = 0; i < t.n; i++)
    m = Math.max(m, Math.abs(t.x[i] - t.ox[i]) + Math.abs(t.y[i] - t.oy[i]) + Math.abs(t.z[i] - t.oz[i])); return m; };

  // run to rest (step count limit only — headless browsers freeze performance.now in loops)
  function solve(w, maxSteps = 3000, eps = 1e-4) {
    const damp = w.damp; w.damp = 0.6;
    let n = 0, mv = Infinity, Lprev;
    for (; n < maxSteps; n++) {
      Lprev = w.threads.map(t => t.L0);
      step(w); mv = maxMove(w);
      if (mv < eps && w.threads.every((t, k) => Math.abs(t.L0 - Lprev[k]) / t.L0 < 1e-5)) break;
    }
    w.damp = damp;
    for (const t of w.threads) { t.ox.set(t.x); t.oy.set(t.y); t.oz.set(t.z); }
    return { steps: n, maxMove: mv, converged: mv < eps };
  }

  // ---------- rendering: twisted thread (toy v3 shader), plain fallback ----------
  function twistedMaterial(color, R) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.03 });
    m.extensions = { derivatives: true };
    m.onBeforeCompile = shader => {
      shader.uniforms.uTurns = { value: 20 }; shader.uniforms.uDisp = { value: 0.2 * R }; shader.uniforms.uBump = { value: 6.0 };
      m.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vThreadUv;\nuniform float uTurns;\nuniform float uDisp;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvThreadUv = uv;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float vStrand = pow(abs(sin((uv.x * uTurns + uv.y) * 3.0 * 3.14159265)), 0.65);
          transformed += objectNormal * (vStrand - 0.5) * uDisp;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vThreadUv; uniform float uTurns; uniform float uBump;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
          float strandAt(vec2 uv) { return pow(abs(sin((uv.x * uTurns + uv.y) * 3.0 * 3.14159265)), 0.6); }
          float fibresAt(vec2 uv) { return noise(vec2(uv.x * uTurns * 3.0, (uv.x * uTurns + uv.y) * 65.0)); }
          float heightAt(vec2 uv) { return strandAt(uv) * 0.85 + fibresAt(uv) * 0.15; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= mix(0.45, 1.08, smoothstep(0.0, 0.55, strandAt(vThreadUv))) * mix(0.88, 1.08, fibresAt(vThreadUv));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float h = heightAt(vThreadUv); vec2 dHdxy = vec2(dFdx(h), dFdy(h));
            vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), vN = normal, R1 = cross(sY, vN), R2 = cross(vN, sX);
            float det = dot(sX, R1); vec3 g = sign(det) * (dHdxy.x * R1 + dHdxy.y * R2);
            normal = normalize(abs(det) * normal - g * uBump); }`)
        .replace('#include <dithering_fragment>', `
          float fresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
          gl_FragColor.rgb += diffuseColor.rgb * fresnel * 0.28;
          #include <dithering_fragment>`);
    };
    return m;
  }
  // rebuild the tube meshes of all threads (call after steps); pitch = twist pitch in model units
  function render(w, scene, opt = {}) {
    for (const t of w.threads) {
      if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); }
      const pts = []; for (let i = 0; i < t.n; i++) pts.push(new THREE.Vector3(t.x[i], t.y[i], t.z[i]));
      const tw = opt.twisted !== false;
      if (!t.mat) { t.mat = twistedMaterial(t.color, t.R); t.plain = new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.45 }); }
      t.mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), t.n * (tw ? 3 : 1),
        t.R, tw ? 16 : 10, false), tw ? t.mat : t.plain);
      t.mesh.visible = t.visible !== false;
      if (tw && t.mat.userData.shader) t.mat.userData.shader.uniforms.uTurns.value = length(t) / (opt.pitch ?? 6.4 * t.R);
      scene.add(t.mesh);
    }
  }

  // ---------- saved forms: the tightened thread form is computed once (page.html#export) and stored in saved/*.js ----------
  const r3 = a => Array.from(a, v => +v.toFixed(3));
  function exportJs(w, key) {
    const t = w.threads.map(q => { const p = []; for (let i = 0; i < q.n; i++) p.push(+q.x[i].toFixed(5), +q.y[i].toFixed(5), +q.z[i].toFixed(5));
      return { n: q.n, L0: +q.L0.toFixed(6), p }; });
    return "(window.PH_SAVED = window.PH_SAVED || {})['" + key + "'] = " + JSON.stringify({ t }) + ';\n';
  }
  function loadSaved(w, key) {
    const s = window.PH_SAVED && window.PH_SAVED[key];
    if (!s || s.t.length !== w.threads.length || s.t.some((q, k) => q.n !== w.threads[k].n)) return false;
    s.t.forEach((q, k) => { const t = w.threads[k]; t.L0 = q.L0;
      for (let i = 0; i < t.n; i++) { t.x[i] = t.ox[i] = q.p[3 * i]; t.y[i] = t.oy[i] = q.p[3 * i + 1]; t.z[i] = t.oz[i] = q.p[3 * i + 2]; } });
    return true;
  }

  return { makeThread, makeWorld, step, solve, render, length, maxMove, exportJs, loadSaved };
})();
