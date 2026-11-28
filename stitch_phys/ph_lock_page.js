// ph_lock_page.js — shared page for the physical LOCKSTITCH family (301 lock at every puncture): 301_2N, 304_1Z, 304_3Z.
// A page only gives the puncture layout; the start geometry is built exactly as in the accepted hand models
// (results\stitch_3d\301_2N.html, 304_1Z.html, 304_3Z.html): the 301 lock at every puncture, near the surface each
// half follows its own segment (incoming / outgoing), in depth it turns to the lock angle; the lock follows the
// thread direction (bisector) — rules 6b and 304 §5; the left line of 301_2N is the mirror image (rule 301·2N §2).
// Then the thread solver (ph_solver.js) tightens both threads of every line.
//
// cfg = { lines: [{ punct: [[x, y], …], mirror: bool, a: colour, b: colour }], lockAngle: −45, h: particle spacing,
//         pad: fabric margin }
function runLockPage(cfg) {
  const PLY = 0.6, R = 0.1, HOLE = 0.38, TOP = PLY;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const $ = id => document.getElementById(id);
  window.TOP = TOP;                                             // for start_mark.js

  // reference 301 lock (hand model 301.html, 'right' hook)
  const LEGS = [[-0.55, 0, 0.7], [-0.38, 0, 0.66], [-0.27, 0, 0.55], [-0.22, 0, 0.38], [-0.22, 0, 0.18],
    [-0.22, 0, 0], [-0.16, 0, -0.2], [0, 0, -0.28], [0.16, 0, -0.2], [0.22, 0, 0], [0.22, 0, 0.18], [0.22, 0, 0.38],
    [0.27, 0, 0.55], [0.38, 0, 0.66], [0.55, 0, 0.7]];
  const BOB = [[-0.55, 0, -0.7], [-0.35, 0, -0.64], [-0.24, 0, -0.5], [-0.21, 0, -0.3], [-0.16, 0, -0.08], [0, 0, 0.04],
    [0.16, 0, -0.08], [0.21, 0, -0.3], [0.24, 0, -0.5], [0.35, 0, -0.64], [0.55, 0, -0.7]];
  const LOCK = cfg.lockAngle ?? -45;
  const deg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const turn = (x, y, d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const along = (p, ang, dist, z) => { const a = ang * Math.PI / 180; return V(p[0] + Math.cos(a) * dist, p[1] + Math.sin(a) * dist, z); };

  // start path of one thread along one line of punctures (as the hand 304 threadMesh; mirror = left line of 2N)
  function startPath(P, local, z0, deep, mirror) {
    const pts = [along(P[0], deg(P[0], P[1]), -1.6, z0)];
    for (let i = 0; i < P.length; i++) {
      const inA = i > 0 ? deg(P[i - 1], P[i]) : deg(P[0], P[1]);
      const outA = i < P.length - 1 ? deg(P[i], P[i + 1]) : inA;
      const lockA = deep + (inA + outA) / 2;
      pts.push(along(P[i], inA, -1.1, z0));
      local.forEach(([x, y, z]) => {
        const w = Math.min(1, Math.abs(z0 - z) / 0.5), seg = x < 0 ? inA : x > 0 ? outA : (inA + outA) / 2;
        [x, y] = turn(x, y, (1 - w) * seg + w * lockA);
        if (mirror) y = -y;                                     // left line of 2N: mirror across its own (straight) line
        pts.push(V(P[i][0] + x, P[i][1] + y, z));
      });
      pts.push(along(P[i], outA, 1.1, z0));
      if (i < P.length - 1) pts.push(V((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, z0));
    }
    pts.push(along(P[P.length - 1], deg(P[P.length - 2], P[P.length - 1]), 1.6, z0));
    return pts;
  }

  const all = cfg.lines.flatMap(l => l.punct), pad = cfg.pad ?? 2.2;
  const x0 = Math.min(...all.map(p => p[0])) - pad, x1 = Math.max(...all.map(p => p[0])) + pad;
  const y0 = Math.min(...all.map(p => p[1])) - pad, y1 = Math.max(...all.map(p => p[1])) + pad;
  const CX = (x0 + x1) / 2, CY = (y0 + y1) / 2, SPAN = Math.max(x1 - x0, y1 - y0);

  let world;
  function build() {
    world = PH.makeWorld({ iters: 40 });
    cfg.lines.forEach((l, k) => {
      world.threads.push(PH.makeThread(startPath(l.punct, LEGS, TOP + R, LOCK + 90, l.mirror), cfg.h ?? 0.04,
        { R, color: l.a ?? 0x1E88E5, name: 'needle' + (cfg.lines.length > 1 ? ' ' + (k + 1) : '') }));
      world.threads.push(PH.makeThread(startPath(l.punct, BOB, -TOP - R, LOCK, l.mirror), cfg.h ?? 0.04,
        { R, color: l.b ?? 0xB23A2E, name: 'bobbin' + (cfg.lines.length > 1 ? ' ' + (k + 1) : '') }));
    });
    world.slabs.push({ x0, x1, y0, y1, z0: -PLY, z1: PLY, holes: all.map(([x, y]) => ({ x, y, r: HOLE })) });
  }

  // ---------- scene ----------
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4f6f8);
  window.scene = scene;                                         // for start_mark.js
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 500); camera.up.set(0, 0, 1);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(-5, -8, 12); scene.add(sun);
  const under = new THREE.DirectionalLight(0xffffff, 0.4); under.position.set(5, 6, -12); scene.add(under);
  function plyGeometry() {                                      // plates with real holes at the punctures
    const sh = new THREE.Shape();
    sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.lineTo(x0, y1); sh.lineTo(x0, y0);
    all.forEach(([x, y]) => { const hp = new THREE.Path(); hp.absarc(x, y, HOLE, 0, Math.PI * 2, true); sh.holes.push(hp); });
    return new THREE.ExtrudeGeometry(sh, { depth: PLY * 0.98, bevelEnabled: false, curveSegments: 24 });
  }
  [[0, 0xcfd8dc], [-PLY, 0xb0bec5]].forEach(([z, c]) => {
    const m = new THREE.Mesh(plyGeometry(), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.3,
      depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(0, 0, z + PLY * 0.01); scene.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: 0x90a4ae }));
    e.position.copy(m.position); scene.add(e);
  });
  const d = SPAN * 1.15 + 6;
  const VIEWS = { iso: [CX - d * 0.3, CY - d * 0.75, d * 0.5], top: [CX, CY - 0.01, d], bottom: [CX, CY - 0.01, -d],
    side: [CX, CY - d, 0], end: [CX + d, CY, 0] };
  const view = n => { camera.position.set(...VIEWS[n]); controls.target.set(CX, CY, 0); controls.update(); };
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => view(b.dataset.view));
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  const showKind = () => world.threads.forEach(t => t.visible = (t.name.startsWith('needle') ? $('needle') : $('bobbin')).checked);
  ['needle', 'bobbin'].forEach(k => $(k).onchange = () => { showKind(); draw(); });

  function draw() {
    PH.render(world, scene, { twisted: $('twist').checked });
    $('info').textContent = world.threads.map(t => t.name + ' ' + PH.length(t).toFixed(1) + '/' + (t.L0 * (t.n - 1)).toFixed(1)).join(' · ') +
      ' (length / rest) · ' + world.threads.reduce((s, t) => s + t.n, 0) + ' particles';
  }
  $('twist').onchange = draw;
  const doSolve = () => { const r = PH.solve(world); $('solveV').textContent = (r.converged ? 'solved: ' : 'not converged: ') + r.steps + ' steps'; draw(); return r; };
  let watching = 0;

  build();
  const h = location.hash;
  if (/export/.test(h)) { const r = PH.solve(world, 25000, 2e-4); document.title = 'EXPORT ' + r.steps + ' steps, max move ' + r.maxMove.toExponential(1);
    const pre = document.createElement('pre'); pre.id = 'export'; pre.hidden = true; pre.textContent = PH.exportJs(world, cfg.key); document.body.appendChild(pre); }
  else if (!/solve|test/.test(h)) PH.loadSaved(world, cfg.key);
  view(/top/.test(h) ? 'top' : /side/.test(h) ? 'side' : /bottom/.test(h) ? 'bottom' : /end/.test(h) ? 'end' : 'iso');
  if (/solve|test/.test(h)) {
    const r = doSolve();
    if (/test/.test(h)) document.title = 'TEST ' + lockTest() + ' || ' + (r.converged ? 'converged ' : 'NOT converged ') + r.steps +
      ' steps, max move ' + r.maxMove.toExponential(1) + ', stretch ' +
      world.threads.map(q => ((PH.length(q) / (q.L0 * (q.n - 1)) - 1) * 100).toFixed(1) + '%').join(' / ');
  }
  draw();
  (function loop() {
    if (watching) { for (let k = 0; k < 3; k++) PH.step(world); $('solveV').textContent = 'watching: max move ' + PH.maxMove(world).toExponential(1); draw(); }
    controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop);
  })();

  // test: at every puncture of every line the needle loop (needle particles in the hole region below the face, closed
  // along the face) is pierced ONCE by that line's bobbin (two linked loops); lock depth = lowest needle point there
  function lockTest() {
    const pierce = (o, dd, p, q, s) => {
      const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
      const pv = [dd[1] * e2[2] - dd[2] * e2[1], dd[2] * e2[0] - dd[0] * e2[2], dd[0] * e2[1] - dd[1] * e2[0]];
      const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]; if (Math.abs(det) < 1e-12) return false;
      const tv = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) return false;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
      const v = (dd[0] * qv[0] + dd[1] * qv[1] + dd[2] * qv[2]) / det; if (v < 0 || u + v > 1) return false;
      const t = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det; return t >= 0 && t <= 1;
    };
    let ok = 0, bad = [], zs = [];
    cfg.lines.forEach((l, li) => {
      const a = world.threads[2 * li], b = world.threads[2 * li + 1];
      l.punct.forEach(([px, py], i) => {
        const loop = []; let zmin = Infinity;
        for (let k = 0; k < a.n; k++) if (Math.hypot(a.x[k] - px, a.y[k] - py) < 0.7 && a.z[k] < TOP) { loop.push([a.x[k], a.y[k], a.z[k]]); zmin = Math.min(zmin, a.z[k]); }
        let legs = 0;
        if (loop.length >= 5) {
          const c = loop.reduce((s, p) => [s[0] + p[0] / loop.length, s[1] + p[1] / loop.length, s[2] + p[2] / loop.length], [0, 0, 0]);
          for (let k = 1; k < b.n; k++) {
            const o = [b.x[k - 1], b.y[k - 1], b.z[k - 1]], dd = [b.x[k] - o[0], b.y[k] - o[1], b.z[k] - o[2]];
            for (let m = 0; m < loop.length; m++) if (pierce(o, dd, c, loop[m], loop[(m + 1) % loop.length])) { legs++; break; }
          }
        }
        if (legs % 2 === 1) ok++; else bad.push('L' + (li + 1) + 'P' + (i + 1) + ':' + legs);
        zs.push(zmin);
      });
    });
    return ok + '/' + all.length + ' locks OK' + (bad.length ? ' (bad ' + bad.join(' ') + ')' : '') +
      ', lock z ' + Math.min(...zs).toFixed(2) + '…' + Math.max(...zs).toFixed(2);
  }
}
