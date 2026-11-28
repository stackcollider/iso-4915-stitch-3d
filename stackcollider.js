// Shared by every page: the STACKCOLLIDER mark (bottom right, links to the GitHub profile) and, on the stitch
// pages, the "Schematic | Physics" switch at the top right.
// Schematic pages live in stitch_3d/, physics pages in stitch_phys/ (ph_<code>.html).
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
  if (!/\/stitch_(3d|phys)\//.test(location.pathname) || /index\.html$/.test(location.pathname)) return;
  const file = location.pathname.split('/').pop().replace(/\.html$/i, '');
  const isPhys = /\/stitch_phys\//.test(location.pathname);
  // schematic file -> physics file (only the 500-class base schemes are named differently)
  const SPECIAL = { '502_OV': 'ph_502', '503_OV': 'ph_503', '504_OV': 'ph_504', '514_OV': 'ph_514' };
  const toPhys = f => SPECIAL[f] || 'ph_' + f;
  const toSchem = f => { const c = f.replace(/^ph_/, ''); for (const k in SPECIAL) if (SPECIAL[k] === 'ph_' + c) return k; return c; };
  const schem = isPhys ? toSchem(file) : file, phys = isPhys ? file : toPhys(file);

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

  // opened inside a hub: go to the other hub with the same stitch selected; opened directly: open the pair page
  const go = toPhysics => {
    const hub = new URL(toPhysics ? '../stitch_phys/index.html#' + phys : '../stitch_3d/index.html#' + schem, location.href).href;
    if (window.parent !== window) window.parent.location.href = hub; else location.href = (toPhysics ? phys : schem) + '.html';
  };
  const bar = document.createElement('div'); bar.id = 'scSwitch';
  for (const [label, p] of [['Schematic', false], ['Physics', true]]) {
    const a = document.createElement('a'); a.textContent = label;
    if (p === isPhys) a.className = 'on'; else a.onclick = () => go(p);
    bar.appendChild(a);
  }
  document.body.appendChild(bar);
})();
