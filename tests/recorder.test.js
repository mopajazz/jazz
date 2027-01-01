const test = require('node:test'), assert = require('node:assert'), load = require('./load');
const { JIRecorder } = load('change-running/recorder.js');

const near = (actual, wanted) => assert.ok(Math.abs(actual - wanted) < 1e-6, `${actual} is not ${wanted}`);
// Ten seconds at 100 samples a second, starting when the page's clock read 5
const take = { samples: Float32Array.from({ length: 1000 }, (_, i) => i / 1000), rate: 100, t0: 5 };

test('cut uses the page clock, not the start of the take', () => {
  const c = JIRecorder.cut(take, 6, 7);
  assert.equal(c.length, 100);
  near(c[0], 0.1);
});
test('a cut that starts before the take begins where the take does', () => {
  const c = JIRecorder.cut(take, 0, 6);
  assert.equal(c.length, 100);
  near(c[0], 0);
});
test('a cut that runs past the take stops where the take does', () => assert.equal(JIRecorder.cut(take, 14, 99).length, 100));
test('a cut outside the take is empty', () => assert.equal(JIRecorder.cut(take, 20, 21).length, 0));

test('a quiet take is raised to a steady peak', () => near(Math.max(...JIRecorder.level(new Float32Array([0, 0.1, -0.05]))), 0.85));
test('a loud dip counts as the peak too', () => near(Math.min(...JIRecorder.level(new Float32Array([0.1, -0.425]))), -0.85));
test('a faint take is raised 20 times at most', () => near(Math.max(...JIRecorder.level(new Float32Array([0, 0.02]))), 0.4));
test('silence is reported, not amplified', () => assert.equal(JIRecorder.level(new Float32Array([0, 0.004])), null));
test('an empty take is reported as silence', () => assert.equal(JIRecorder.level(new Float32Array(0)), null));
