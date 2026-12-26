// SNSの画像サイズ変換：画像は端末の中だけで処理する（送信・保存はしない）
// サイズの一覧は、各ページのラジオボタンの data- に入っている（sizes.cjs → build.cjs で作る）
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('cv'), ctx = canvas.getContext('2d');
  let img = null, base = 'image', px = 0.5, py = 0.5;

  /** 自由入力の1辺。空や範囲外でも動くように 16〜4000 に収める */
  const side = (id) => Fit.clamp(Math.round(Number($(id).value)) || 1000, 16, 4000);
  /** 選んでいるサイズ。safe は「ここに入れれば隠れない」目安（左, 上, 幅, 高さ の%）、circle は丸く表示される */
  function preset() {
    const d = document.querySelector('input[name=kind]:checked').dataset;
    const free = 'custom' in d;
    return { free, w: free ? side('cw') : +d.w, h: free ? side('ch') : +d.h, name: d.name, safe: d.safe ? d.safe.split(',').map(Number) : null, circle: 'circle' in d, note: d.note || '', mb: +d.mb || 0 };
  }
  const mode = () => document.querySelector('input[name=mode]:checked').value;
  const spot = () => Fit.place(img.width, img.height, canvas.width, canvas.height, mode(), Number($('zoom').value), px, py);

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
    const s = spot();
    ctx.fillStyle = mode() === 'contain' ? $('color').value : '#ffffff';
    ctx.fillRect(0, 0, p.w, p.h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, s.x, s.y, s.w, s.h);
    $('blur').hidden = s.scale <= 1.15;
  }

  function fail(text) { $('err').textContent = text; $('err').hidden = false; }

  async function open(file) {
    if (!file) return;
    $('err').hidden = true;
    let next;
    try { next = await createImageBitmap(file); } catch { /* 下で案内する */ }
    if (!next) {
      fail('この画像は開けませんでした。JPG・PNG・WebPの画像で試してください（iPhoneのHEICは、スクリーンショットを撮ると使えます）。');
      return;
    }
    img?.close?.();
    img = next;
    base = file.name.replace(/\.[^.]+$/, '') || 'image';
    px = py = 0.5; $('zoom').value = 1;
    $('type').value = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    $('from').textContent = `元の画像：${img.width}×${img.height}px`;
    $('work').hidden = false; $('done').hidden = true; $('pickText').textContent = '別の画像を選ぶ';
    draw();
    $('work').scrollIntoView({ block: 'nearest' });
  }

  async function make() {
    const type = $('type').value;
    const p = preset();
    // JPGで容量の上限を超えるときは、収まるまで少しずつ画質を下げる
    let blob;
    for (let q = 0.92; q > 0.3; q -= 0.1) {
      blob = await new Promise((r) => canvas.toBlob(r, type, q));
      if (!blob || type === 'image/png' || !p.mb || blob.size <= p.mb * 1024 * 1024) break;
    }
    if (!blob) { fail('画像を作れませんでした。ページを開き直して試してください。'); return null; }
    const name = `${base}-${p.w}x${p.h}.${type === 'image/png' ? 'png' : 'jpg'}`;
    const mb = blob.size / 1024 / 1024;
    const size = mb >= 1 ? `${mb.toFixed(1)}MB` : `${Math.max(1, Math.round(blob.size / 1024))}KB`;
    $('result').textContent = p.mb && mb > p.mb
      ? `${size}になりました。上限（${p.mb}MB）を超えるので、形式をJPGにしてください。`
      : `できました：${p.w}×${p.h}px・${size}`;
    $('done').hidden = false;
    return new File([blob], name, { type });
  }

  $('file').addEventListener('change', (e) => { open(e.target.files[0]); e.target.value = ''; });
  const drop = $('drop');
  for (const t of ['dragover', 'dragenter']) document.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) drop.classList.remove('over'); });
  document.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); open(e.dataTransfer.files[0]); });
  document.addEventListener('paste', (e) => open([...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))));

  document.querySelectorAll('input[name=kind]').forEach((r) => r.addEventListener('change', () => { px = py = 0.5; $('done').hidden = true; draw(); }));
  document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => { px = py = 0.5; $('done').hidden = true; draw(); }));
  for (const id of ['zoom', 'color', 'type']) $(id).addEventListener('input', () => { $('done').hidden = true; draw(); });

  for (const id of ['cw', 'ch']) $(id)?.addEventListener('input', () => { px = py = 0.5; $('done').hidden = true; draw(); });

  function shift(dx, dy) {
    if (!img) return;
    const s = spot();
    px = Fit.move(px, canvas.width - s.w, dx);
    py = Fit.move(py, canvas.height - s.h, dy);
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
    if (!f) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
  // スマホは「共有」から写真アプリに保存できる
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
    $('share').hidden = false;
    $('share').addEventListener('click', async () => {
      const f = await make();
      if (f) navigator.share({ files: [f] }).catch(() => {});
    });
  }
  draw();
})();
