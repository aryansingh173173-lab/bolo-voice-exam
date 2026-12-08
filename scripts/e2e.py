"""End-to-end run of Vani Acharya in headless Chrome with a mocked microphone and voice.

Usage: python3 scripts/e2e.py [url] [outdir]
"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'screenshots'
os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(os.path.dirname(__file__), 'speech-mock.js')).read()
ANSWER = """
window.__answerFn = (locale) => {
  const r = window.__boloRunner; if (!r) return '';
  const q = r.getState().question; if (!q) return '';
  const L = {'en-IN':'en','hi-IN':'hi','bn-IN':'bn'}[locale] || 'en';
  window.__count = (window.__count || 0) + 1;
  if (window.__count % 4 === 3) {
    if (q.kind === 'mcq') return q.choices[(q.answer + 1) % q.choices.length].text[L];
    if (q.kind === 'number') return String(q.answer + 1);
    return 'banana';
  }
  if (q.kind === 'mcq') return 'I think ' + q.choices[q.answer].text[L];
  if (q.kind === 'number') return 'answer is ' + q.answer;
  return q.display[L];
};
"""
errors = []

def phase(page):
    return page.evaluate("() => window.__boloRunner ? window.__boloRunner.getState().phase : null")

def wait_phase(page, want, timeout=20):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if phase(page) in want:
            return True
        time.sleep(0.05)
    raise SystemExit(f'timeout waiting for {want}, phase={phase(page)}')

def run_quiz(page, lang_btn, grade_idx, subject_idx, mode_idx, shots, prefix):
    page.goto(URL)
    page.wait_for_timeout(600)
    page.click(f'.langs button:nth-child({lang_btn})')
    page.click('.cta-row .primary')
    page.wait_for_selector('.setup')
    page.click(f'.grade:nth-child({grade_idx})')
    page.click(f'.subject:nth-child({subject_idx})')
    page.click(f'.mode:nth-child({mode_idx})')
    page.wait_for_timeout(400)
    if 'setup' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-setup.png', full_page=True)
    page.evaluate('window.__hold = true; window.__count = 0')
    page.click('.go-row .primary')
    wait_phase(page, ['listening'])
    page.wait_for_timeout(500)
    page.evaluate("window.__answers.push('')")  # (unused) keeps queue api exercised
    page.evaluate('window.__answers.length = 0')
    if 'listening' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-listening.png')
    page.evaluate('window.__hold = false')
    wait_phase(page, ['feedback'])
    page.wait_for_timeout(250)
    if 'feedback' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-feedback.png')
    wait_phase(page, ['done'], timeout=60)
    page.wait_for_timeout(1400)
    if 'results' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-results.png', full_page=True)
    res = page.evaluate("() => window.__boloRunner.getState().results.map(r => ({v: r.verdict, heard: r.heard, id: r.question.id}))")
    spoken = page.evaluate('window.__spoken.slice(0, 4)')
    return res, spoken

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    for name, vp in [('desktop', {'width': 1440, 'height': 900}), ('mobile', {'width': 390, 'height': 844})]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if name == 'mobile' else 1, locale='en-IN')
        ctx.add_init_script(MOCK + ANSWER)
        page = ctx.new_page()
        page.on('console', lambda m: m.type == 'error' and errors.append(f'{name}: {m.text}'))
        page.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        page.goto(URL)
        page.wait_for_timeout(3500)
        page.screenshot(path=f'{OUT}/{name}-home.png')
        if name == 'desktop':
            page.mouse.move(1000, 250)
            page.wait_for_timeout(1500)
            page.screenshot(path=f'{OUT}/{name}-home-aim.png')
            r, s = run_quiz(page, 1, 2, 4, 1, ['setup', 'listening', 'feedback', 'results'], 'en-bio-c3')
            print('EN biology c3:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
            r, s = run_quiz(page, 2, 3, 1, 2, ['listening', 'results'], 'hi-maths-c4')
            print('HI maths c4 test:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
        else:
            r, s = run_quiz(page, 3, 5, 3, 1, ['setup', 'listening', 'feedback', 'results'], 'bn-chem-c6')
            print('BN chemistry c6:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
        ctx.close()
    b.close()
print('errors:', errors if errors else 'none')
