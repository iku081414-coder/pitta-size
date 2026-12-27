// SNSの画像サイズ変換：画像は端末の中だけで処理する（送信・保存はしない）
// サイズの一覧は、各ページのラジオボタンの data- に入っている（sizes.cjs → build.cjs で作る）
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('cv');
  const MAX = 20; // インスタで1回に投稿できる枚数
  // items は選んだ画像。位置と大きさは1枚ごとに覚える（合わせ方・サイズ・形式は全部で同じ）
  let items = [], cur = null, img = null, turn = 0;

  /** 自由入力の1辺。空や範囲外でも動くように 16〜4000 に収める */
  const side = (id) => Fit.clamp(Math.round(Number($(id).value)) || 1000, 16, 4000);
  /** 選んでいるサイズ。safe は「ここに入れれば隠れない」目安（左, 上, 幅, 高さ の%）、circle は丸く表示される */
  function preset() {
    const d = document.querySelector('input[name=kind]:checked').dataset;
    const free = 'custom' in d;
    return { free, w: free ? side('cw') : +d.w, h: free ? side('ch') : +d.h, name: d.name, safe: d.safe ? d.safe.split(',').map(Number) : null, circle: 'circle' in d, note: d.note || '', mb: +d.mb || 0 };
  }
  const mode = () => document.querySelector('input[name=mode]:checked').value;
  const spot = (it = cur, im = img, p = canvas) => Fit.place(im.width, im.height, p.width, p.height, mode(), it.zoom, it.px, it.py);
  const center = () => { for (const it of items) it.px = it.py = 0.5; };

  /** 1枚を、仕上がりの大きさの canvas に描く */
  function paint(cv, it, im) {
    const c = cv.getContext('2d'), s = spot(it, im, cv);
    c.fillStyle = mode() === 'contain' ? $('color').value : '#ffffff';
    c.fillRect(0, 0, cv.width, cv.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, s.x, s.y, s.w, s.h);
    return s;
  }

  function draw() {
    const p = preset();
    if (canvas.width !== p.w || canvas.height !== p.h) { canvas.width = p.w; canvas.height = p.h; }
    // 縦長は、スマホでも全体が見える高さまでにする
    $('stage').style.maxWidth = `min(100%, ${p.circle && !p.safe ? '300px' : `calc(60vh * ${p.w / p.h})`})`;
    if ($('custom')) $('custom').hidden = !p.free;
    const guide = $('guide');
    guide.hidden = !p.safe && !p.circle;
    guide.classList.toggle('circle', p.circle);
    const [x, y, w, h] = p.safe ?? [0, 0, 100, 100];
    Object.assign(guide.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
    $('guideNote').textContent = p.note;
    $('guideNote').hidden = !p.note;
    $('colorBox').hidden = mode() !== 'contain';
    $('size').textContent = `${p.name} ${p.w}×${p.h}px`;
    if (!img) return;
    $('blur').hidden = paint(canvas, cur, img).scale <= 1.15;
  }

  function fail(text) { $('err').textContent = text; $('err').hidden = false; }

  const decode = (file) => createImageBitmap(file).catch(() => null);

  async function open(files) {
    files = [...files];
    if (!files.length) return;
    const mine = ++turn;
    $('err').hidden = true;
    const ok = [];
    let first = null, bad = 0;
    for (const file of files.slice(0, MAX)) {
      const im = await decode(file);
      if (mine !== turn) { im?.close(); return; } // 読み込み中に別の画像が選ばれた
      if (!im) { bad++; continue; }
      ok.push({ file, base: file.name.replace(/\.[^.]+$/, '') || 'image', px: 0.5, py: 0.5, zoom: 1 });
      if (first) im.close(); else first = im; // 開いておくのは1枚だけ（スマホのメモリを守る）
    }
    if (bad) fail(`${files.length > 1 ? `${bad}枚の` : 'この'}画像は開けませんでした。JPG・PNG・WebPの画像で試してください（iPhoneのHEICは、スクリーンショットを撮ると使えます）。`);
    else if (files.length > MAX) fail(`一度に選べるのは${MAX}枚までです。最初の${MAX}枚を開きました。`);
    if (!first) return;
    items = ok;
    $('type').value = ok[0].file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    show(ok[0], first);
    dispatchEvent(new Event('kazoe-use')); // 使った人の数だけを数える（画像は送らない）
    const many = ok.length > 1;
    $('many').hidden = !many;
    $('list').replaceChildren(...(many ? ok.map((it, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = i + 1; b.title = it.file.name;
      b.setAttribute('aria-label', `${i + 1}枚目を見る`);
      b.addEventListener('click', () => pick(it));
      return b;
    }) : []));
    mark();
    $('save').textContent = many ? 'この1枚だけ保存' : 'このサイズで保存';
    $('save').classList.toggle('primary', !many);
    $('saveAll').hidden = !many;
    $('saveAll').textContent = `${ok.length}枚まとめて保存${canShare ? '' : '（ZIP）'}`;
    $('work').hidden = false; $('pickText').textContent = '別の画像を選ぶ';
    $('work').scrollIntoView({ block: 'nearest' });
  }

  function show(it, im) {
    img?.close();
    cur = it; img = im;
    $('zoom').value = it.zoom;
    $('from').textContent = `元の画像：${im.width}×${im.height}px`;
    $('done').hidden = true;
    draw();
  }
  const mark = () => [...$('list').children].forEach((b, i) => b.setAttribute('aria-pressed', items[i] === cur));
  async function pick(it) {
    const mine = ++turn, im = await decode(it.file);
    if (mine !== turn) { im?.close(); return; }
    if (im) { show(it, im); mark(); }
  }

  /** canvas を選んだ形式のファイルにする。JPGで容量の上限を超えるときは、収まるまで少しずつ画質を下げる */
  async function encode(cv, base, p) {
    const type = $('type').value;
    let blob;
    for (let q = 0.92; q > 0.3; q -= 0.1) {
      blob = await new Promise((r) => cv.toBlob(r, type, q));
      if (!blob || type === 'image/png' || !p.mb || blob.size <= p.mb * 1024 * 1024) break;
    }
    if (!blob) { fail('画像を作れませんでした。ページを開き直して試してください。'); return null; }
    return new File([blob], `${base}-${p.w}x${p.h}.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
  }

  async function make() {
    const p = preset();
    const f = await encode(canvas, cur.base, p);
    if (!f) return null;
    const mb = f.size / 1024 / 1024;
    const size = mb >= 1 ? `${mb.toFixed(1)}MB` : `${Math.max(1, Math.round(f.size / 1024))}KB`;
    $('result').textContent = p.mb && mb > p.mb
      ? `${size}になりました。上限（${p.mb}MB）を超えるので、形式をJPGにしてください。`
      : `できました：${p.w}×${p.h}px・${size}`;
    $('done').hidden = false;
    return f;
  }

  async function makeAll() {
    const p = preset(), out = [];
    const cv = Object.assign(document.createElement('canvas'), { width: p.w, height: p.h });
    for (const [i, it] of items.entries()) {
      const im = await decode(it.file);
      if (!im) { fail(`${i + 1}枚目を開けませんでした。もう一度選び直してください。`); return null; }
      paint(cv, it, im);
      im.close();
      const f = await encode(cv, `${String(i + 1).padStart(2, '0')}-${it.base}`, p);
      if (!f) return null;
      out.push(f);
    }
    const over = p.mb ? out.filter((f) => f.size > p.mb * 1024 * 1024).length : 0;
    $('result').textContent = `できました：${out.length}枚を${p.w}×${p.h}pxにそろえました。${over ? `${over}枚が上限（${p.mb}MB）を超えています。形式をJPGにしてください。` : ''}`;
    $('done').hidden = false;
    return out;
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  // スマホは「共有」から写真アプリに保存できる
  const canShare = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });

  $('file').addEventListener('change', (e) => { open(e.target.files); e.target.value = ''; });
  const drop = $('drop');
  for (const t of ['dragover', 'dragenter']) document.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) drop.classList.remove('over'); });
  document.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); open(e.dataTransfer.files); });
  document.addEventListener('paste', (e) => open([...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))));

  document.querySelectorAll('input[name=kind]').forEach((r) => r.addEventListener('change', () => { center(); $('done').hidden = true; draw(); }));
  document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => { center(); $('done').hidden = true; draw(); }));
  $('zoom').addEventListener('input', () => { if (cur) cur.zoom = Number($('zoom').value); });
  for (const id of ['zoom', 'color', 'type']) $(id).addEventListener('input', () => { $('done').hidden = true; draw(); });

  for (const id of ['cw', 'ch']) $(id)?.addEventListener('input', () => { center(); $('done').hidden = true; draw(); });

  function shift(dx, dy) {
    if (!img) return;
    const s = spot();
    cur.px = Fit.move(cur.px, canvas.width - s.w, dx);
    cur.py = Fit.move(cur.py, canvas.height - s.h, dy);
    $('done').hidden = true;
    draw();
  }
  let last = null;
  canvas.addEventListener('pointerdown', (e) => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const k = canvas.width / canvas.clientWidth;
    shift((e.clientX - last[0]) * k, (e.clientY - last[1]) * k);
    last = [e.clientX, e.clientY];
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { last = null; });
  canvas.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (d) { e.preventDefault(); shift(...d); }
  });

  $('save').addEventListener('click', async () => {
    const f = await make();
    if (f) download(f, f.name);
  });
  $('saveAll').addEventListener('click', async () => {
    const b = $('saveAll'), text = b.textContent;
    b.disabled = true; b.textContent = '作っています…';
    try {
      const files = await makeAll();
      if (!files) return;
      if (canShare && navigator.canShare({ files })) {
        // 時間がかかると共有画面を開けないことがある。そのときはZIPにする
        try { await navigator.share({ files }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const data = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
      download(new Blob(Zip.pack(data), { type: 'application/zip' }), `pitta-size-${files.length}.zip`);
    } finally { b.disabled = false; b.textContent = text; }
  });
  if (canShare) {
    $('share').hidden = false;
    $('share').addEventListener('click', async () => {
      const f = await make();
      if (f) navigator.share({ files: [f] }).catch(() => {});
    });
  }
  draw();
})();
