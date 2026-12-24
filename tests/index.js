/* Node treats the tests folder as one entry when it is passed to the test
   runner, and loads this file, so it pulls in every *.test.js file next to it. */
const fs = require('fs');
const path = require('path');
fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort().forEach(f => require(path.join(__dirname, f)));
