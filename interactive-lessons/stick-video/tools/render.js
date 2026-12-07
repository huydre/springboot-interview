// Render a stick-video topic in headless Chrome, frame by frame (deterministic, independent of machine speed).
//   node tools/render.js <topic> stills 1.5,3.2   -> <topic>/stills/s_<t>.jpg and stills/sheet.jpg
//   node tools/render.js <topic> video            -> <topic>/silent.mp4
// Both also write <topic>/audio/shots.json (shot spans and transitions) for tools/sfx.py.
// PLAYWRIGHT_CORE may point at a playwright-core install folder; CHROME at a Chrome binary.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const { spawn, execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const CHROME = process.env.CHROME || `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
(async () => {
  const topic = path.resolve(__dirname, '..', process.argv[2]); const mode = process.argv[3];
  process.chdir(topic); fs.mkdirSync('audio', { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => console.log('[err]', e.message)); page.on('console', m => console.log('[page]', m.text()));
  await page.goto('file://' + topic + '/web/index.html');
  await page.evaluate(async () => { await document.fonts.load('800 40px BVP'); });
  const total = await page.evaluate(() => window.TOTAL_FRAMES);
  fs.writeFileSync('audio/shots.json', JSON.stringify(await page.evaluate(() => SHOTS.map(s => ({ start: s.start, end: s.end, tr: s.tr })))));
  if (mode === 'stills') {
    fs.rmSync('stills', { recursive: true, force: true }); fs.mkdirSync('stills');
    const times = process.argv[4].split(',').map(Number);
    for (const [i, t] of times.entries()) {
      const d = await page.evaluate(f => { renderFrame(f); return grab(.9); }, Math.round(t * 30));
      fs.writeFileSync(`stills/s_${String(i).padStart(2, '0')}_${t.toFixed(2)}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    }
    const cols = times.length > 9 ? 4 : 3, rows = Math.ceil(times.length / cols);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', 'stills/s_*.jpg', '-vf', `scale=640:-1,tile=${cols}x${rows}`, '-frames:v', '1', 'stills/sheet.jpg']);
  } else {
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', 'silent.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < total; f++) {
      const d = await page.evaluate(f => { renderFrame(f); return grab(.95); }, f);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 300 === 0) console.log(`frame ${f}/${total}`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
