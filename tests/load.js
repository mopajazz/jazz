// Runs the site's classic scripts in a bare window and hands that window back.
// Results come from another realm, so compare them with assert.deepEqual.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
module.exports = function load(...files) {
  const window = { console };
  window.window = window;
  const context = vm.createContext(window);
  for (const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  return window;
};
