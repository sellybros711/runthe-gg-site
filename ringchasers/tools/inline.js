/* one file to send: node tools/inline.js */
const fs = require('fs'), D = __dirname + '/../', r = f => fs.readFileSync(D + f, 'utf8'), b = f => fs.readFileSync(D + f).toString('base64');
const css = r('style.css').replace(/url\((fonts\/([^)]+))\)/g, (_, f) => `url(data:font/${f.endsWith('ttf') ? 'ttf' : 'woff2'};base64,${b(f)})`), pics = {}; for (const f of fs.readdirSync(D + 'assets')) if (/\.(png|webp)$/.test(f) && !/^share|^icon-|^favicon|^apple/.test(f)) pics['assets/' + f] = `data:image/${f.split('.').pop()};base64,` + b('assets/' + f);
const h = r('index.html').replace(/\?n=\w+"/g, '"').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style><script>window.INLINE=${JSON.stringify(pics)}</script>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${r(f).replace(/<\/script/g, '<\\/script')}</script>`);
fs.writeFileSync(D + 'run-the-rafters.html', h); console.log((h.length / 1024).toFixed(0) + ' KB');
