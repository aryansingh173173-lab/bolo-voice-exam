"""End-to-end run of Mahacharya in headless Chrome with a mocked microphone and voice.

The fake child says the class and the subject out loud, then answers every question
(one in four wrong on purpose). Screenshots go to the output folder.

Usage: python3 scripts/e2e.py [url] [outdir]      (CHROME=/path/to/chrome to override)
"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'screenshots'
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(os.path.dirname(__file__), 'speech-mock.js'), encoding='utf-8').read()
ANSWER = """
window.__answerFn = (locale) => {
  const r = window.__boloRunner; if (!r) return '';
  const s = r.getState();
  if (s.step === 'grade') return window.__pick.grade;
  if (s.step === 'subject') return window.__pick.subject;
  const q = s.question; if (!q) return '';
  const L = {'en-IN':'en','hi-IN':'hi','bn-IN':'bn'}[locale] || 'en';
  window.__count = (window.__count || 0) + 1;
  if (window.__count % 4 === 3) {
    if (q.kind === 'mcq') return q.choices[(q.answer + 1) % q.choices.length].text[L];
    if (q.kind === 'number') return String(q.answer + 1);
    return 'banana';
  }
  if (q.kind === 'mcq') return window.__count % 2 ? 'option ' + ['one','two','three','four'][q.answer] : 'I think ' + q.choices[q.answer].text[L];
  if (q.kind === 'number') return 'answer is ' + q.answer;
  return q.display[L];
};
"""
errors = []


def state(page):
    return page.evaluate("() => { const r = window.__boloRunner; if (!r) return {}; const s = r.getState(); return {phase: s.phase, step: s.step, q: !!s.question} }")


def wait_for(page, ok, what, timeout=30):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if ok(state(page)):
            return
        time.sleep(0.05)
    raise SystemExit(f'timeout waiting for {what}, state={state(page)}')


def run_quiz(page, lang_btn, grade_said, subject_said, shots, prefix):
    page.goto(URL)
    page.wait_for_timeout(600)
    pick = json.dumps({'grade': grade_said, 'subject': subject_said}, ensure_ascii=False)
    page.evaluate(f'window.__pick = {pick}; window.__hold = true; window.__count = 0')
    page.click(f'.lang-btn:nth-child({lang_btn})')
    wait_for(page, lambda s: s.get('step') == 'grade' and s.get('phase') == 'listening', 'the class question')
    page.wait_for_timeout(400)
    if 'class' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-class.png')
    page.evaluate('window.__hold = false')
    wait_for(page, lambda s: s.get('step') == 'subject' and s.get('phase') == 'listening', 'the subject question')
    page.evaluate('window.__hold = true')
    page.wait_for_timeout(400)
    if 'subject' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-subject.png')
    page.evaluate('window.__hold = false')
    wait_for(page, lambda s: s.get('q') and s.get('phase') == 'listening', 'the first question')
    page.evaluate('window.__hold = true')
    page.wait_for_timeout(400)
    if 'listening' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-listening.png')
    page.evaluate('window.__hold = false')
    wait_for(page, lambda s: s.get('phase') == 'feedback' and s.get('q'), 'feedback')
    page.wait_for_timeout(250)
    if 'feedback' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-feedback.png')
    wait_for(page, lambda s: s.get('phase') == 'done', 'the end', timeout=90)
    page.wait_for_timeout(1400)
    if 'results' in shots:
        page.screenshot(path=f'{OUT}/{prefix}-results.png', full_page=True)
    res = page.evaluate("() => { const s = window.__boloRunner.getState(); return {grade: s.grade, subject: s.subject, results: s.results.map(r => ({v: r.verdict, heard: r.heard}))} }")
    spoken = page.evaluate('window.__spoken.slice(1, 7)')
    return res, spoken


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
    for name, vp in [('desktop', {'width': 1440, 'height': 900}), ('mobile', {'width': 390, 'height': 844})]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if name == 'mobile' else 1, locale='en-IN')
        ctx.add_init_script(MOCK + ANSWER)
        page = ctx.new_page()
        page.on('console', lambda m: m.type == 'error' and errors.append(f'{name}: {m.text}'))
        page.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        page.goto(URL)
        page.wait_for_timeout(2500)
        page.screenshot(path=f'{OUT}/{name}-home.png')
        if name == 'desktop':
            r, s = run_quiz(page, 1, 'I am in class three', 'biology please', ['class', 'subject', 'listening', 'feedback', 'results'], 'en-bio-c3')
            print('EN:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
            r, s = run_quiz(page, 2, 'चौथी कक्षा', 'गणित', ['listening', 'results'], 'hi-maths-c4')
            print('HI:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
        else:
            r, s = run_quiz(page, 3, 'ক্লাস সিক্সে পড়ি', 'রসায়ন', ['class', 'subject', 'listening', 'feedback', 'results'], 'bn-chem-c6')
            print('BN:', json.dumps(r, ensure_ascii=False)); print('  spoke:', s)
        ctx.close()
    b.close()
print('errors:', errors if errors else 'none')
