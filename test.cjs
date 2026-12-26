// node test.cjs：置き方の計算、サイズ表のつじつま、ページの作り忘れを確かめる
const eq = require('node:assert').deepStrictEqual;
const fs = require('node:fs');
require('./fit.js');
const F = globalThis.Fit;
const r = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 1000) / 1000 + 0]));
eq(r(F.place(1280, 670, 1280, 670, 'cover', 1, .5, .5)), { x: 0, y: 0, w: 1280, h: 670, scale: 1 });
eq(r(F.place(2560, 2560, 1280, 670, 'cover', 1, .5, .5)), { x: 0, y: -305, w: 1280, h: 1280, scale: .5 }); // 上下を切る
eq(r(F.place(670, 1340, 1280, 670, 'contain', 1, .5, .5)), { x: 472.5, y: 0, w: 335, h: 670, scale: .5 }); // 左右に余白
eq(F.move(.5, 0, 50), .5); eq(F.move(.5, -610, 305), 0); eq(F.move(.5, -610, 9999), 0); eq(F.move(.5, -610, -9999), 1);
const PAGES = require('./sizes.cjs');
const map = fs.readFileSync('sitemap.xml', 'utf8'), home = fs.readFileSync('index.html', 'utf8');
const titles = new Set();
for (const p of PAGES) {
  const html = fs.readFileSync(`${p.dir}/index.html`, 'utf8');
  eq([html.includes(`<title>${p.title}</title>`), map.includes(`/${p.dir}/`), home.includes(`href="${p.dir}/"`), /undefined|NaN|はやみ箱/.test(html)], [true, true, true, false], p.id);
  titles.add(p.title);
  for (const s of p.sizes) {
    const m = s.ratio.match(/([\d.]+):([\d.]+)/);
    if (m && !s.custom) eq(Math.abs(s.w / s.h - m[1] / m[2]) < 0.01, true, `${p.id} ${s.name}`);
    if (s.safe) eq(s.safe[0] >= 0 && s.safe[1] >= 0 && s.safe[0] + s.safe[2] <= 100.01 && s.safe[1] + s.safe[3] <= 100.01, true, s.name);
  }
}
eq(titles.size, PAGES.length);
console.log('全部合格');
