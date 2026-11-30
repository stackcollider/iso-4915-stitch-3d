// Hub of the schematic stitch screens (folder stitch_3d), plus a link to the thread-march demos (folder march).
(function () {
  const FOLDER = 'stitch_3d';
  // [page, physics page (unused), caption]
  const GROUPS = [
    ['Class 300 · lockstitch', [
      ['301', 'ph_301', '301 · lockstitch'], ['301_2N', 'ph_301_2N', '301 · 2N twin needle'],
      ['304_1Z', 'ph_304_1Z', '304 · 1Z zigzag'], ['304_3Z', 'ph_304_3Z', '304 · 3Z 3-step zigzag']]],
    ['Class 400 · chainstitch', [
      ['401', 'ph_401', '401 · double chainstitch'], ['406', 'ph_406', '406 · 2-needle chainstitch'],
      ['407', 'ph_407', '407 · 3-needle chainstitch']]],
    ['Class 600 · cover stitch', [
      ['602', 'ph_602', '602 · 2-needle cover stitch'], ['605', 'ph_605', '605 · 3-needle cover stitch'],
      ['607', 'ph_607', '607 · 4-needle cover stitch']]],
    ['Class 500 · overedge', [
      ['502_OV', 'ph_502', '502 · 2-thread overedge'], ['502_ROLL', 'ph_502_ROLL', '502 · rolled edge'],
      ['503_OV', 'ph_503', '503 · 2-thread overedge'], ['503_FLAT', 'ph_503_FLAT', '503 · flat seam'],
      ['504_OV', 'ph_504', '504 · 3-thread overedge'], ['514_OV', 'ph_514', '514 · 4-thread, 2 needles']]],
  ];
  const MARCH = [['march', '../march/index.html', 'Thread march · calculated stitches']];

  // folder taken from the page's own address: servers may redirect /x/index.html to /x (no slash)
  const DIR = location.href.match(new RegExp('^(.*/' + FOLDER + ')(?:[/?#]|$)'))[1] + '/';
  const css = document.createElement('style');
  css.textContent =
    'html, body { margin: 0; height: 100%; font-family: Arial, sans-serif; background: #f4f6f8; overflow: hidden; }' +
    '#view { position: absolute; top: 0; left: 0; bottom: 0; border: 0; width: calc(100% - 260px); height: 100%; }' +
    '#hub { position: absolute; top: 0; right: 0; width: 260px; height: 100%; box-sizing: border-box; overflow-y: auto;' +
    '  background: #fff; border-left: 1px solid #ccc; padding: 6px 0 10px; font-size: 14px; }' +
    '#hub .grp { margin: 12px 14px 4px; color: #888; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }' +
    '#hub a { display: block; padding: 5px 14px; color: #222; text-decoration: none; border-left: 4px solid transparent; }' +
    '#hub a:hover { background: #eef3f8; }' +
    '#hub a.on { background: #e3f0fd; border-left-color: #1E88E5; font-weight: bold; }';
  document.head.appendChild(css);
  const frame = document.createElement('iframe'); frame.id = 'view';
  const hub = document.createElement('div'); hub.id = 'hub';
  document.body.append(frame, hub);

  const urls = {}, links = {};
  const group = (title, items) => {
    const g = document.createElement('div'); g.className = 'grp'; g.textContent = title; hub.appendChild(g);
    for (const [key, url, caption] of items) {
      const a = document.createElement('a'); a.textContent = caption; hub.appendChild(a);
      if (key === 'march') { a.href = new URL(url, DIR).href; a.target = '_top'; continue; }   // another hub: open as the page
      a.href = '#' + key; links[key] = a; urls[key] = new URL(url, DIR).href;
    }
  };
  group('Thread march', MARCH);
  for (const [title, items] of GROUPS)
    group(title, items.map(([s, p, c]) => { return [s, s + '.html', c]; }));

  const first = Object.keys(urls)[0];                                     // the first stitch
  function show() {
    const key = location.hash.slice(1) in links ? location.hash.slice(1) : first;
    frame.src = urls[key];
    for (const k in links) links[k].classList.toggle('on', k === key);
    document.title = 'Schematic · ' + key;
  }
  addEventListener('hashchange', show);
  show();
})();
