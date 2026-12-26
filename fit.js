// 画像を枠に合わせる計算だけ（画面には触らない）
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /** iw×ih の画像を W×H の枠に置く。cover=枠いっぱい（はみ出しは切る）、contain=全体を入れる。px,py は 0〜1 の位置 */
  function place(iw, ih, W, H, mode, zoom, px, py) {
    const base = mode === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
    const scale = base * zoom;
    const w = iw * scale, h = ih * scale;
    return { x: (W - w) * px, y: (H - h) * py, w, h, scale };
  }
  /** ドラッグした分だけ位置を動かす。動かせる余りが無い向きはそのまま */
  function move(p, room, delta) {
    return Math.abs(room) < 0.5 ? p : clamp(p + delta / room, 0, 1);
  }
  globalThis.Fit = { place, move, clamp };
})();
