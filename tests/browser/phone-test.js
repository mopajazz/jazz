const assert = require('node:assert'), serve = require('./serve');
serve(async ({ browser, url, check }) => {
  const open = async init => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
    if (init) await page.addInitScript(init);
    await page.goto(`${url}/phone-test.html?seconds=3`);
    return page;
  };
  await Promise.all([
  check('the three steps run and the results can be copied', async () => {
    const page = await open();
    await page.click('text=1. Play the band');
    await page.waitForSelector('#say:has-text("Now step 2")', { timeout: 9000 });
    await page.click('text=2. Play the band and record me');
    await page.waitForSelector('#say:has-text("Now step 3")', { timeout: 9000 });
    await page.click('text=3. Play my recording');
    await page.check('text=The same'); await page.check('text=Both me and the band');
    const r = await page.inputValue('#results');
    for (const want of ['Method A', 'band: The same', 'recording: Both me and the band', 'seconds recorded: 3', 'echoCancellation off', 'sample rate']) assert.ok(r.includes(want), `"${want}" missing from:\n${r}`);
    assert.deepEqual(page.errors, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }),
  check('results for both methods are kept', async () => {
    const page = await open();
    for (const m of ['Method A', 'Method B']) {
      await page.check(`text="${m}"`);
      await page.click('text=2. Play the band and record me');
      await page.waitForSelector('#say:has-text("Now step 3")', { timeout: 9000 });
    }
    const r = await page.inputValue('#results');
    assert.ok(r.includes('Method A') && r.includes('Method B'), r);
  }),
  check('the delay between playing and hearing the band is measured', async () => {
    const page = await open(require('./room')(0.18));
    await page.click('text=2. Play the band and record me');
    await page.waitForSelector('#say:has-text("Now step 3")', { timeout: 9000 });
    const ms = Number((/band heard after: (\d+) ms/.exec(await page.inputValue('#results')) || [])[1]);
    assert.ok(ms >= 175 && ms < 280, `measured ${ms} ms in a room with 180 ms of delay`);
  }),
  check('a refused microphone is explained', async () => {
    const page = await open(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
    await page.click('text=2. Play the band and record me');
    await page.waitForSelector('#say:has-text("blocked the microphone")', { timeout: 5000 });
    assert.equal(await page.isEnabled('text=2. Play the band and record me'), true);
  }),
  check('the page is hidden from search engines', async () => assert.ok(await (await open()).$('meta[name=robots][content*=noindex]'))),
  ]);
});
