/* the audit: node tools/audit.js [runs] [start years...]
   Ten seasons with each pair of hands in tools/bot.js, from each start year. It prints wins, titles per decade and the Decade Score.
   What we want: careless near 0 titles, sensible under 1, the skilled ones 1 to 3, no one style best in every era, and the fan ahead by a little. */
const { spawnSync } = require('child_process'), [,, runs = '24', ...years] = process.argv;
spawnSync(process.execPath, [__dirname + '/bot.js', runs, '10', ...(years.length ? years : ['1974', '1995', '2019'])], { stdio: 'inherit', env: { HANDS: 'careless,sensible,youth,stars,fan', ...process.env } });
