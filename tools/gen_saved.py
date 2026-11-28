"""Precompute the tightened thread forms of the physics pages.

Every page in stitch_phys/ opens with a ready thread form stored in stitch_phys/saved/<page>.js.
This script opens each page with #export in headless Chrome/Edge, lets the solver run to rest and
stores the result. Usage:  python tools/gen_saved.py [--browser PATH] [page ...]
"""
import argparse, html, io, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHYS = ROOT / 'stitch_phys'
JOBS = {  # page -> hashes (one saved block per hash; 301_2N has one form per needle gauge)
    'ph_301': ['export'], 'ph_304_1Z': ['export'], 'ph_304_3Z': ['export'],
    'ph_301_2N': ['g=3.2_export', 'g=4.8_export', 'g=6.35_export', 'g=7.9_export'],
    'ph_401': ['export'], 'ph_406': ['export'], 'ph_407': ['export'], 'ph_602': ['export'], 'ph_605': ['export'],
    'ph_607': ['export'], 'ph_502': ['export'], 'ph_502_ROLL': ['export'], 'ph_503': ['export'],
    'ph_503_FLAT': ['export'], 'ph_504': ['export'], 'ph_514': ['export'],
}
DEFAULT_BROWSERS = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
                    r'C:\Program Files\Google\Chrome\Application\chrome.exe', 'google-chrome', 'chromium']

def find_browser(arg):
    if arg: return arg
    for b in DEFAULT_BROWSERS:
        if Path(b).exists() or shutil.which(b): return b
    sys.exit('No Chrome/Edge found: pass --browser PATH')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--browser'); ap.add_argument('pages', nargs='*')
    a = ap.parse_args(); browser = find_browser(a.browser)
    (PHYS / 'saved').mkdir(exist_ok=True)
    for page in a.pages or list(JOBS):
        out = ''
        for h in JOBS[page]:
            t0 = time.time(); prof = tempfile.mkdtemp(prefix='stitch-edge-')
            url = (PHYS / (page + '.html')).as_uri() + '#' + h
            r = subprocess.run([browser, '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                                '--user-data-dir=' + prof, '--window-size=1200,750', '--virtual-time-budget=2000',
                                '--dump-dom', url], capture_output=True, timeout=3000)
            shutil.rmtree(prof, ignore_errors=True)
            dom = r.stdout.decode('utf-8', 'replace')
            m = re.search(r'<pre id="export"[^>]*>(.*?)</pre>', dom, re.S); ti = re.search(r'<title>(.*?)</title>', dom)
            if not m: print(page, h, 'FAILED', ti.group(1) if ti else '', flush=True); out = None; break
            out += html.unescape(m.group(1))
            print(page, h, ti.group(1) if ti else '', '%.0fs' % (time.time() - t0), '%d KB' % (len(out) // 1024), flush=True)
        if out: (PHYS / 'saved' / (page + '.js')).write_text(out, encoding='utf-8', newline='')

if __name__ == '__main__':
    main()
