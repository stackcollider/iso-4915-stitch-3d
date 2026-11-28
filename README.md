# ISO 4915 stitches in 3D

Interactive 3D models of industrial sewing stitches (ISO 4915 classes 300, 400, 500, 600): **how each thread actually
goes through the fabric** — and how it looks after tightening.

No build step, no dependencies to install: plain HTML + [Three.js](https://threejs.org/) (loaded from a CDN).
Open `index.html` in a browser, or try it online: **[StackBlitz](https://stackblitz.com/github/stackcollider/iso-4915-stitch-3d)**.

> Keywords: ISO 4915, ASTM D6193, типы стежков, строчка, швейные машины, цепной стежок, краеобметочный стежок, плоский шов.

## Two groups of screens

| Group | What you see | Folder |
|---|---|---|
| **Schematic** | Hand-drawn thread paths: every thread is a clear tube, you can show or hide threads and change width, density, needle gauge. The fastest way to understand the formation. | [`stitch_3d/`](stitch_3d/) |
| **Physics** | The same stitch after the threads are pulled tight by a small thread solver: weightless thread, fixed length, collisions with the fabric (punctures, cut edges) and with other threads. Opens instantly: the tightened form is precomputed. | [`stitch_phys/`](stitch_phys/) |

Every screen has a **Schematic | Physics** switch at the top, so the same stitch can be compared in both views.

## Stitches

| Class | Stitches |
|---|---|
| 300 lockstitch | 301, 301 · 2N (twin needle), 304 · 1Z (zigzag), 304 · 3Z (3-step zigzag) |
| 400 chainstitch | 401, 406 (2 needles), 407 (3 needles) |
| 500 overedge | 502, 502 rolled edge, 503, 503 flat seam, 504, 514 |
| 600 cover stitch | 602 (2 needles), 605 (3 needles), 607 (4 needles) |

## Thread toys

[`toys/`](toys/) — sandboxes for the thread model itself: a 2D toy with posts and a 3D toy where the thread passes through
rings you can move. The 3D toy is **experimental**: after rough handling the thread can keep a slack loop
(press *solve* or move a ring to settle it).

## How the physics works

[`stitch_phys/ph_solver.js`](stitch_phys/ph_solver.js) — Verlet integration with constraint projection (position-based
dynamics): fixed segment length, collisions with fabric slabs (a thread may cross the fabric only through a puncture),
thread–thread contact on a hash grid, automatic tightening, solve to rest. The thread is weightless, so the result is
pure tension geometry.

Topology is checked by tests: a loop of one thread is covered with a "film" (a fan of triangles), and the number of
segments of another thread piercing it must be what the stitch requires. Open any physics page with `#test` to run it.

### Recomputing the saved forms

```
python tools/gen_saved.py            # all pages (needs Chrome or Edge; a few minutes per page)
python tools/gen_saved.py ph_504     # one page
```

## Conventions

* 1 mm = 1.5 model units, sewing direction is −X, the fabric face is up.
* Defaults in the sliders are common industrial values (e.g. 4 stitches/cm for chainstitch and overedge,
  needle gauges 1/8″, 3/16″, 1/4″, 5/16″).
* The models are schematic: they show the topology of the stitch, not a photo-realistic simulation of a particular thread.

## More from StackCollider

* [pdf-label-printer](https://github.com/stackcollider/pdf-label-printer) — printing shipping labels in C#
* [rdlc-report-tester](https://github.com/stackcollider/rdlc-report-tester) — RDLC reports without Business Central
* [leeloopattern](https://github.com/stackcollider/leeloopattern) — sewing patterns without writing code
* Articles: [dev.to/stackcollider](https://dev.to/stackcollider)

## License

[MIT](LICENSE)
