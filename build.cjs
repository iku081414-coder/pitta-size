// sizes.cjs から全ページと sitemap.xml を作る：node build.cjs
const fs = require('node:fs');
const path = require('node:path');
const ORDER = ['instagram', 'youtube', 'x', 'line', 'note', 'tiktok', 'henkou']; // だいたい検索の多い順
const PAGES = require('./sizes.cjs').sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
const BASE = 'https://iku081414-coder.github.io/pitta-size/';
const COMMON_FAQ = [
  ['縦と横の形が違う写真を、切らずに使いたい', '「全体を入れる」を選ぶと、余白をつけて全体を入れられます。余白の色も選べます。'],
  ['JPGとPNG、どちらがいい？', '写真はJPG、文字やイラストが中心ならPNGがきれいです。迷ったら、最初に選ばれているほうで大丈夫です。'],
];
const px = (s) => (s.custom ? '好きな大きさ' : `${s.w}×${s.h}`);
const GSC = '<meta name="google-site-verification" content="wagcX2W-kKSrQeZxypoL707kyUdr0vEea7gr2Qpj81Q">\n';
const r2 = (n) => Math.round(n * 100) / 100;
const small = (t) => (t ? `<small>${t}</small>` : '');

// カタサムネの紹介（noteのページとトップに出す）
const KATASAMUNE = `<section class="panel" aria-labelledby="kataTitle">
  <h2 id="kataTitle">noteのサムネを、毎回作るのが面倒なら</h2>
  <p>いつものサムネを見せて記事を貼ると、同じ雰囲気の見出し画像をAIが作る「<strong>カタサムネ</strong>」もあります。無料で3枚、登録不要です。</p>
  <p><a class="btn" href="https://ai-secretary-933c.onrender.com/katasamune/">カタサムネを見る</a></p>
  <p class="hint">ぴったサイズと同じ人が作っています。カタサムネでは、画像と記事をAIに送って処理します。</p>
</section>

`;

function page(p) {
  const url = `${BASE}${p.dir}/`;
  const tabs = PAGES.map((q) => `  <li><a href="${q === p ? './' : `../${q.dir}/`}"${q === p ? ' aria-current="page"' : ''}>${q.tab}</a></li>`).join('\n');
  const radios = p.sizes.map((s, i) => {
    const d = [s.custom ? 'data-custom' : `data-w="${s.w}" data-h="${s.h}"`, `data-name="${s.name}"`, s.safe && `data-safe="${s.safe.map(r2).join()}"`, s.circle && 'data-circle', s.mb && `data-mb="${s.mb}"`, s.note && `data-note="${s.note}"`].filter(Boolean).join(' ');
    return `    <label><input type="radio" name="kind" value="${i}" ${d}${i ? '' : ' checked'}><span>${s.short ?? s.name}<small>${px(s)}</small></span></label>`;
  }).join('\n');
  const rows = p.sizes.map((s) => `      <tr><th scope="row">${s.name}${small(s.sub)}</th><td><b>${px(s)}</b>${small(s.ratio)}</td><td>${s.tip}</td></tr>`).join('\n');
  const faq = [...p.faq, ...COMMON_FAQ].map(([q, a]) => `  <h3>${q}</h3>\n  <p>${a}</p>`).join('\n');
  const custom = p.sizes.some((s) => s.custom) ? '\n  <div class="custom" id="custom" hidden><label>横（px）<input type="number" id="cw" inputmode="numeric" min="16" max="4000" value="800"></label><span>×</span><label>縦（px）<input type="number" id="ch" inputmode="numeric" min="16" max="4000" value="600"></label></div>' : '';
  const done = p.done ? `\n      ${p.done}` : '';
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; connect-src https://ai-secretary-933c.onrender.com; object-src 'none'; base-uri 'self'; form-action 'none'">
<title>${p.title}</title>
<meta name="description" content="${p.desc}">
<meta name="theme-color" content="#0b6b60">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${p.title.replace(/｜ぴったサイズ$/, '')}">
<meta property="og:description" content="${p.desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}icons/icon-512.png">
<link rel="icon" href="../icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../icons/icon-180.png">
<link rel="stylesheet" href="../common.css">
<link rel="stylesheet" href="../size.css">
<script src="../count.js" data-app="pitta" defer></script>
<script src="../fit.js" defer></script>
<script src="../zip.js" defer></script>
<script src="../size.js" defer></script>
</head>
<body>
<header class="head"><div class="wrap"><a class="logo" href="../"><img src="../icons/icon.svg" alt="" width="28" height="28">ぴったサイズ</a><span class="head-note">無料・登録不要</span></div></header>
<main class="wrap">
<h1>${p.heading ?? `${p.name}の画像サイズ`} <span class="sub">${p.sub ?? '早見表と、ぴったりに切り抜く道具'}</span></h1>
<p class="lead">${p.lead}</p>
<ul class="sns" aria-label="ほかのサービスのサイズ">
${tabs}
</ul>

<section class="panel" aria-labelledby="toolTitle">
  <h2 id="toolTitle">画像をぴったりのサイズにする</h2>
  <fieldset class="pick">
    <legend>どこに使う画像？</legend>
${radios}
  </fieldset>${custom}
  <label class="drop" id="drop"><b id="pickText">画像を選ぶ</b><span class="hint pc">ここに画像を置いても、貼り付けてもOK</span><span class="hint">何枚か選ぶと、全部を同じサイズにそろえます（20枚まで）</span><input type="file" id="file" accept="image/*" multiple></label>
  <p class="hint">画像はこの端末の中だけで処理します。どこにも送りません。</p>
  <p class="err" id="err" role="alert" hidden></p>

  <div class="work" id="work" hidden>
    <fieldset class="pick two">
      <legend>合わせ方</legend>
      <label><input type="radio" name="mode" value="cover" checked><span>切り抜く<small>枠いっぱいに</small></span></label>
      <label><input type="radio" name="mode" value="contain"><span>全体を入れる<small>切らずに余白をつける</small></span></label>
    </fieldset>
    <div id="many" hidden><p class="hint">番号を押すと、1枚ずつ位置を直せます。</p><div class="list" id="list"></div></div>
    <div class="stage" id="stage">
      <canvas id="cv" width="${p.sizes[0].w}" height="${p.sizes[0].h}" tabindex="0" role="img" aria-label="仕上がりの見本。ドラッグか矢印キーで位置を動かせます"></canvas>
      <div class="safe" id="guide" hidden></div>
    </div>
    <p class="hint"><span id="size"></span>／<span id="from"></span>／ドラッグで位置を動かせます</p>
    <p class="hint" id="guideNote" hidden></p>
    <p class="hint" id="blur" hidden>元の画像が小さいので、少しぼやけるかもしれません。</p>
    <div class="row">
      <label>大きさ <input type="range" id="zoom" min="1" max="3" step="0.01" value="1"></label>
      <label id="colorBox" hidden>余白の色 <input type="color" id="color" value="#ffffff"></label>
      <label>形式 <select id="type"><option value="image/jpeg">JPG（軽い）</option><option value="image/png">PNG（きれい）</option></select></label>
    </div>
    <div class="save">
      <button class="btn primary" id="saveAll" type="button" hidden>まとめて保存</button>
      <button class="btn primary" id="save" type="button">このサイズで保存</button>
      <button class="btn" id="share" type="button" hidden>共有する（写真アプリに保存など）</button>
    </div>
    <div class="done" id="done" hidden>
      <p id="result" role="status"></p>${done}
    </div>
  </div>
</section>

<section class="panel" aria-labelledby="hyoTitle">
  <h2 id="hyoTitle">${p.tableTitle ?? `${p.name}の画像サイズ早見表`}</h2>
  <table>
    <thead><tr><th scope="col">使う場所</th><th scope="col">サイズ（px）</th><th scope="col">ポイント</th></tr></thead>
    <tbody>
${rows}
    </tbody>
  </table>
  <p class="hint">${p.source}${p.noCheck ? '' : '変わることがあるので、最新はリンク先で確かめてください。'}</p>
</section>

${p.howto ?? ''}${p.id === 'note' ? KATASAMUNE : ''}<section class="panel guide" aria-labelledby="faqTitle">
  <h2 id="faqTitle">よくある質問</h2>
${faq}
</section>
</main>
<footer class="foot"><div class="wrap">このページは${p.owner}とは関係のない個人が作っています。<br><a href="../">全部のサイズ一覧</a>　<a href="../privacy.html">プライバシーと免責</a></div></footer>
</body>
</html>
`;
}

// トップ：全サービスの一覧表（「SNS 画像サイズ 一覧」で探す人の入り口）
function home() {
  const title = 'SNSの画像サイズ一覧【2027年版】インスタ・YouTube・X・note・LINE・TikTok｜ぴったサイズ';
  const desc = 'インスタ・YouTube・X・note・LINE・TikTokの画像サイズと比率を、1ページにまとめた早見表。写真を選ぶだけで、ぴったりのサイズに切り抜けます。無料・登録不要、画像は送信しません。';
  const links = PAGES.map((p) => `  <li><a href="${p.dir}/">${p.tab}</a></li>`).join('\n');
  const tables = PAGES.map((p) => `<section class="panel all" aria-labelledby="t-${p.id}">
  <h2 id="t-${p.id}"><a href="${p.dir}/">${p.tableTitle ?? `${p.name}の画像サイズ`}</a></h2>
  <table>
    <thead><tr><th scope="col">使う場所</th><th scope="col">サイズ（px）</th></tr></thead>
    <tbody>
${p.sizes.map((s) => `      <tr><th scope="row">${s.name}</th><td><b>${px(s)}</b>${small(s.ratio)}</td></tr>`).join('\n')}
    </tbody>
  </table>
  <p><a class="btn" href="${p.dir}/">${p.id === 'henkou' ? '画像のサイズを変える' : `${p.tab}用に切り抜く`}</a></p>
</section>`).join('\n\n');
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; connect-src https://ai-secretary-933c.onrender.com; object-src 'none'; base-uri 'self'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${desc}">
${GSC}<meta name="theme-color" content="#0b6b60">
<link rel="canonical" href="${BASE}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}icons/icon-512.png">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="stylesheet" href="common.css">
<link rel="stylesheet" href="size.css">
<script src="count.js" data-app="pitta" defer></script>
</head>
<body>
<header class="head"><div class="wrap"><a class="logo" href="./"><img src="icons/icon.svg" alt="" width="28" height="28">ぴったサイズ</a><span class="head-note">無料・登録不要</span></div></header>
<main class="wrap">
<h1>SNSの画像サイズ一覧 <span class="sub">写真を選ぶと、ぴったりに切り抜けます</span></h1>
<p class="lead">使うサービスを選んでください。画像はどこにも送りません。</p>
<ul class="sns" aria-label="サービスを選ぶ">
${links}
</ul>

${tables}

${KATASAMUNE}<p class="hint">2026年12月に確認した数字です。公式の決まりがないものは、広く使われている目安をのせています。くわしい出どころは各ページにあります。</p>
</main>
<footer class="foot"><div class="wrap">このサイトは、各サービスの会社とは関係のない個人が作っています。<br><a href="privacy.html">プライバシーと免責</a></div></footer>
</body>
</html>
`;
}

for (const p of PAGES) {
  fs.mkdirSync(path.join(__dirname, p.dir), { recursive: true });
  fs.writeFileSync(path.join(__dirname, p.dir, 'index.html'), page(p));
  console.log(`${p.dir}/index.html（${p.sizes.length}サイズ）`);
}
fs.writeFileSync(path.join(__dirname, 'index.html'), home());
const urls = ['', ...PAGES.map((p) => `${p.dir}/`), 'privacy.html'];
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
