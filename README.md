# ISO 4915 stitches in 3D

Interactive 3D models of industrial sewing stitches (ISO 4915 classes 300, 400, 500, 600): **how each thread actually
goes through the fabric** — and how it lies after tightening, calculated without a physics engine.

No build step, no dependencies to install: plain HTML + [Three.js](https://threejs.org/) (loaded from a CDN).
Open `index.html` in a browser, or try it online: **[StackBlitz](https://stackblitz.com/github/stackcollider/iso-4915-stitch-3d)**.

> Keywords: ISO 4915, ASTM D6193, типы стежков, строчка, швейные машины, цепной стежок, краеобметочный стежок, плоский шов.

## Two groups of screens

| Group | What you see | Folder |
|---|---|---|
| **Schematic** | Hand-drawn thread paths: every thread is a clear tube, you can show or hide threads and change width, density, needle gauge. The fastest way to understand the formation. | [`stitch_3d/`](stitch_3d/) |
| **March** | The same stitches after the threads are pulled tight by the **thread march**: a geometric method with no physics engine. Plus the toys that explain the method step by step. | [`march/`](march/) |

Every schematic screen has a **Schematic | March** switch at the top, so the same stitch can be compared in both views.

## Stitches

| Class | Stitches |
|---|---|
| 300 lockstitch | 301, 301 · 2N (twin needle), 304 · 1Z (zigzag), 304 · 3Z (3-step zigzag) |
| 400 chainstitch | 401, 406 (2 needles), 407 (3 needles) |
| 500 overedge | 502, 502 rolled edge, 503, 503 flat seam, 504, 514 |
| 600 cover stitch | 602 (2 needles), 605 (3 needles), 607 (4 needles) |

## The thread march

Sewing threads as taut contact polylines, solved stitch by stitch from the start of the seam.

1. A thread has a start and an end. Between contacts it is straight; only the contact points matter.
2. A taut thread without friction lies on the shortest way round its obstacles. With several threads the shape is
   the minimum of T₁·L₁ + T₂·L₂ (each thread has one tension).
3. Where two threads interlock, the knot sits at the weighted Fermat–Weber point of its four neighbours (in 3D the knot
   is part of the minimum of the whole stitch, under the constraints of the hole and the contacts).
4. The seam is computed as a march with a fixed relaxation window: stitch k starts from the frozen end of stitch k−1.
   Everything behind the window stays unchanged (but still acts as an obstacle), so the cost per stitch does not depend
   on the length of the seam.
5. Conditions may change along the seam (thicker plies, another tension) and the seam remembers how each stitch was formed.

The method does not find the topology of a stitch: the order of the threads and the interlocks are given (here:
drawn by hand in `stitch_3d/`). It finds how the threads lie for that topology. There are no forces in newtons, no thread
elasticity or bending stiffness and no sewing dynamics; friction is modelled only at the lockstitch interlock (Euler).

Open [`march/index.html`](march/index.html): seven demos from one thread round obstacles to the lockstitch 301 and the
chainstitch 401 in 3D, and calculated drafts for all the stitch types above. Each demo is a single HTML file.

## Version 1: particle solver

The first version tightened the threads with a small particle solver (position-based dynamics, Verlet integration).
It is kept in history: tag [`v1-particle-solver`](https://github.com/stackcollider/iso-4915-stitch-3d/tree/v1-particle-solver).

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
