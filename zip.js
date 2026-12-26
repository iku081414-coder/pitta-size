// 何枚かをまとめて保存するための、圧縮なしのZIP（JPG・PNGはもう圧縮されているので、まとめるだけ）
(() => {
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (b) => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  /** files: [{ name, data: Uint8Array }] → ZIPの中身（Uint8Arrayの並び。そのまま new Blob() に渡す） */
  function pack(files, now = new Date()) {
    const out = [], dir = [];
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const head = (sig, size, fields) => {
      const v = new DataView(new ArrayBuffer(size));
      v.setUint32(0, sig, true);
      for (const [at, bytes, value] of fields) bytes === 4 ? v.setUint32(at, value, true) : v.setUint16(at, value, true);
      return new Uint8Array(v.buffer);
    };
    let at = 0;
    for (const { name, data } of files) {
      const n = new TextEncoder().encode(name);
      // 0x800 = ファイル名がUTF-8（日本語の名前が文字化けしない）
      const common = (o) => [[o, 2, 20], [o + 2, 2, 0x800], [o + 6, 2, time], [o + 8, 2, day], [o + 10, 4, crc(data)], [o + 14, 4, data.length], [o + 18, 4, data.length], [o + 22, 2, n.length]];
      const local = head(0x04034b50, 30, common(4));
      dir.push(head(0x02014b50, 46, [[4, 2, 20], ...common(6), [42, 4, at]]), n);
      out.push(local, n, data);
      at += local.length + n.length + data.length;
    }
    const size = dir.reduce((s, b) => s + b.length, 0);
    return [...out, ...dir, head(0x06054b50, 22, [[8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, at]])];
  }
  globalThis.Zip = { pack, crc };
})();
