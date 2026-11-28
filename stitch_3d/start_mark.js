// Sewing start mark (user 2026-11-28): a calm semi-transparent arrow on the face, next to the seam start,
// pointing in the sewing direction (−X in all models). Shared by every stitch page: include after the page script.
// Uses the page globals `scene` and `TOP`; follows the thread extent, so it also works after rebuilds (sliders).
(function () {
  const mat = new THREE.MeshBasicMaterial({ color: 0x607d8b, transparent: true, opacity: 0.35, depthWrite: false,
    side: THREE.DoubleSide });
  const sh = new THREE.Shape();              // arrow pointing −X, tip at x = 0, length 2.6
  sh.moveTo(0, 0); sh.lineTo(0.9, 0.55); sh.lineTo(0.9, 0.2); sh.lineTo(2.6, 0.2); sh.lineTo(2.6, -0.2);
  sh.lineTo(0.9, -0.2); sh.lineTo(0.9, -0.55); sh.lineTo(0, 0);
  const mark = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat);
  mark.renderOrder = 10;
  scene.add(mark);
  const box = new THREE.Box3();
  function place() {
    box.makeEmpty();
    scene.traverse(o => {                    // threads = opaque tube meshes
      if (o.isMesh && o !== mark && o.geometry && o.geometry.type === 'TubeGeometry' && o.visible !== false)
        box.expandByObject(o);
    });
    if (box.isEmpty()) return;
    mark.position.set(box.max.x - 3.1, box.max.y + 1.0, TOP + 0.02);
  }
  place();
  setInterval(place, 500);
})();
