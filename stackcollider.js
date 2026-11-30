// Shared by every page: the STACKCOLLIDER mark (bottom right, links to the GitHub profile) and, on the stitch
// pages, the "Schematic | March" switch at the top right.
// Schematic pages live in stitch_3d/, the calculated (thread march) stitches in march/.
(function () {
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const mark = document.createElement('style');
  mark.textContent =
    '#scBrand { position: fixed; right: 14px; bottom: 10px; z-index: 20; display: flex; align-items: center; gap: 6px;' +
    '  text-decoration: none; opacity: .8; font: 700 11px Arial, sans-serif; letter-spacing: .12em; color: #37474F; }' +
    '#scBrand:hover { opacity: 1; } #scBrand img { width: 44px; height: 44px; }';
  document.head.appendChild(mark);
  const brand = document.createElement('a'); brand.id = 'scBrand'; brand.href = 'https://github.com/stackcollider';
  brand.target = '_blank'; brand.rel = 'noopener'; brand.title = 'StackCollider on GitHub';
  brand.innerHTML = '<img src="' + base + 'stackcollider.png" alt=""><span>STACKCOLLIDER</span>';
  document.body.appendChild(brand);
  if (!/\/stitch_3d\//.test(location.pathname) || /index\.html$/.test(location.pathname)) return;
  const schem = location.pathname.split('/').pop().replace(/\.html$/i, '');

  const css = document.createElement('style');
  css.textContent =
    '#ui { max-width: max(240px, calc(100vw - 310px)); }' +
    '#scSwitch { position: absolute; top: 10px; right: 14px; display: flex; z-index: 20;' +
    '  border: 1px solid #1565C0; border-radius: 8px; overflow: hidden; font: 600 15px Arial, sans-serif; box-shadow: 0 1px 4px rgba(0,0,0,.15); }' +
    '#scSwitch a { padding: 7px 18px; color: #1565C0; background: #fff; text-decoration: none; cursor: pointer; }' +
    '#scSwitch a.on { background: #1E88E5; color: #fff; cursor: default; }' +
    '#scSwitch a:not(.on):hover { background: #E3F2FD; }' +
    '@media (max-width: 560px) { #scSwitch { top: auto; bottom: 64px; } #ui { max-width: calc(100vw - 20px); } }';
  document.head.appendChild(css);

  // the same stitch in the thread-march hub (the march pages are named after the schematic ones)
  const go = () => {
    const hub = new URL('../march/index.html#stitch?s=' + schem, location.href).href;
    if (window.parent !== window) window.parent.location.href = hub; else location.href = hub;
  };
  const bar = document.createElement('div'); bar.id = 'scSwitch';
  for (const [label, march] of [['Schematic', false], ['March', true]]) {
    const a = document.createElement('a'); a.textContent = label;
    if (!march) a.className = 'on'; else a.onclick = go;
    bar.appendChild(a);
  }
  document.body.appendChild(bar);
})();
