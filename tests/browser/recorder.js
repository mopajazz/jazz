const assert = require('node:assert'), serve = require('./serve');
serve(async ({ browser, url, check }) => {
  const page = await browser.newPage();
  await page.goto(`${url}/tests/browser/blank.html`);
  await page.addScriptTag({ url: '/change-running/recorder.js' });
  await check('two seconds of microphone come back as two seconds of sound', async () => {
    const r = await page.evaluate(async () => {
      const ctx = new AudioContext(), { settings } = await JIRecorder.open(ctx);
      const before = ctx.currentTime; JIRecorder.start();
      await new Promise(f => setTimeout(f, 2000));
      const take = JIRecorder.stop(); JIRecorder.close();
      let peak = 0; for (const v of take.samples) peak = Math.max(peak, Math.abs(v));
      return { seconds: take.samples.length / take.rate, rate: take.rate, ctxRate: ctx.sampleRate, late: take.t0 - before, peak, settings };
    });
    assert.ok(Math.abs(r.seconds - 2) < 0.1, `lasted ${r.seconds} s`);
    assert.equal(r.rate, r.ctxRate);
    assert.ok(r.late >= -0.02 && r.late < 0.1, `first sample is ${r.late} s after start`);
    assert.ok(r.peak > 0.01, `peak ${r.peak}`);
    for (const k of ['echoCancellation', 'noiseSuppression', 'autoGainControl']) assert.equal(r.settings[k], false, `${k} is on`);
  });
  await check('a second take does not contain the first', async () => {
    const seconds = await page.evaluate(async () => {
      const ctx = new AudioContext(); await JIRecorder.open(ctx);
      const wait = ms => new Promise(f => setTimeout(f, ms));
      JIRecorder.start(); await wait(900); JIRecorder.stop();
      await wait(300); JIRecorder.start(); await wait(500);
      const t = JIRecorder.stop(); JIRecorder.close(); return t.samples.length / t.rate;
    });
    assert.ok(Math.abs(seconds - 0.5) < 0.1, `lasted ${seconds} s`);
  });
  await check('closing lets go of the microphone', async () => {
    const states = await page.evaluate(async () => {
      const seen = [], real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async c => { const s = await real(c); seen.push(...s.getTracks()); return s; };
      await JIRecorder.open(new AudioContext()); JIRecorder.close(); return seen.map(t => t.readyState);
    });
    assert.deepEqual(states, ['ended']);
  });
});
