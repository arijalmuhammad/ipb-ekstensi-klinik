/* Label lab 50 × 25 mm (Blueprint BP-TD110, TSPL, 203 dpi = 400 × 200 titik): gambar canvas → perintah TSPL BITMAP.
 * Dipakai lab/etiket.js dan uji rilis/uji-label-tspl.js. Tanpa font printer: hasil sama di semua PC. */
const LABEL_W = 400, LABEL_H = 200;
const LABEL_HITAM_BIT0 = true;   // TSPL umumnya: bit 0 = titik hitam. Bila label uji PASANG-LABEL.bat tidak menampilkan kotak hitam, ganti ke false.

function tglId(s) {   // '1958-12-28T00:00:00' atau '1958-12-28' → '28/12/1958'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}
function jkSingkat(s) {
  const t = String(s || '').trim().toLowerCase();
  return t.startsWith('l') ? 'L' : t.startsWith('p') ? 'P' : '';
}
// g: CanvasRenderingContext2D 400 × 200; d: { nama, lahir, jk, periksa, rm } (tanggal sudah dd/mm/yyyy)
function gambarLabel(g, d) {
  const M = 20, AKHIR = LABEL_W - M, LEBAR = AKHIR - M;   // 20 titik (2,5 mm) dari tepi: uji PC Lab memotong tepi kanan & atas label
  g.fillStyle = '#fff'; g.fillRect(0, 0, LABEL_W, LABEL_H); g.textBaseline = 'alphabetic';
  // kepala: pita hitam, tulisan putih
  g.fillStyle = '#000'; g.beginPath(); g.roundRect(M, 12, LEBAR, 32, 8); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 20px Arial';
  g.textAlign = 'left'; g.fillText('KLINIK IPB DRAMAGA', M + 12, 35);
  g.textAlign = 'right'; g.fillText(d.periksa, AKHIR - 12, 35);
  // nama: 1 baris 48 → 32 px, 2 baris 32 → 24 px, 3 baris 26 → 20 px (dipatah di spasi); elipsis hanya bila 3 baris 20 px pun tidak muat
  g.fillStyle = '#000'; g.textAlign = 'left';
  const kata = String(d.nama || '').trim().replace(/\s+/g, ' ').toUpperCase().split(' ');
  const muat = (t) => g.measureText(t).width <= LEBAR;
  const potong = (t) => { if (muat(t)) return t; while (t.length > 1 && !muat(t + '…')) t = t.slice(0, -1); return t.trimEnd() + '…'; };
  const patah = (n) => {   // bagi kata ke n baris secara rakus; sisa masuk baris terakhir
    const b = []; let i = 0;
    for (let k = 0; k < n && i < kata.length; k++) {
      let j = i + 1;
      if (k < n - 1) while (j < kata.length && muat(kata.slice(i, j + 1).join(' '))) j++; else j = kata.length;
      b.push(kata.slice(i, j).join(' ')); i = j;
    }
    return b;
  };
  let px, baris;
  cari: for (const [n, besar, kecil] of [[1, 48, 32], [2, 32, 24], [3, 26, 20]])
    for (px = besar; px >= kecil; px -= 2) { g.font = 'bold ' + px + 'px Arial'; baris = patah(n); if (baris.every(muat)) break cari; }
  const tinggi = Math.round(px * 1.15), atas = 48 + (88 - baris.length * tinggi) / 2;   // area nama y 48–136, rata tengah
  baris.forEach((t, k) => g.fillText(potong(t), M, atas + k * tinggi + Math.round(px * 0.85)));
  // garis pemisah, lalu baris bawah: RM tebal | Lahir, dan L/P di kotak hitam kanan
  g.fillRect(M, 140, LEBAR - 56, 2);
  const isi = [d.rm && ['RM', d.rm], ['Lahir', d.lahir]].filter(Boolean), RUANG = LEBAR - 56;
  let kecil = 14, besar = 22, lebar;
  const ukur = () => isi.reduce((w, [l, v]) => { g.font = kecil + 'px Arial'; w += g.measureText(l + ' ').width; g.font = 'bold ' + besar + 'px Arial'; return w + g.measureText(v).width; }, 0) + (isi.length - 1) * 22;
  while ((lebar = ukur()) > RUANG && besar > 16) { besar -= 2; kecil = Math.max(12, kecil - 1); }
  g.textAlign = 'left';
  let x = M;
  isi.forEach(([l, v], k) => {
    if (k) { g.fillRect(x + 10, 158, 2, 26); x += 22; }
    g.font = kecil + 'px Arial'; g.fillText(l, x, 180); x += g.measureText(l + ' ').width;
    g.font = 'bold ' + besar + 'px Arial'; g.fillText(v, x, 180); x += g.measureText(v).width;
  });
  g.beginPath(); g.roundRect(AKHIR - 44, 140, 44, 48, 8); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; g.fillText(d.jk || '-', AKHIR - 22, 178);
}
// rgba: data RGBA 400 × 200 (ImageData.data). Hasil: Uint8Array perintah TSPL lengkap.
function keTspl(rgba, salinan) {
  const W = LABEL_W / 8, bmp = new Uint8Array(W * LABEL_H).fill(LABEL_HITAM_BIT0 ? 0xff : 0x00);
  for (let y = 0; y < LABEL_H; y++) for (let x = 0; x < LABEL_W; x++) {
    if (rgba[(y * LABEL_W + x) * 4] >= 128) continue;   // ambang 1-bit: putih
    const i = y * W + (x >> 3), b = 0x80 >> (x & 7);
    bmp[i] = LABEL_HITAM_BIT0 ? bmp[i] & ~b : bmp[i] | b;
  }
  const n = Math.max(1, Math.min(9, salinan | 0 || 1));
  const enc = (t) => Array.from(t, (c) => c.charCodeAt(0));
  const awal = enc('SIZE 50 mm,25 mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 1\r\nREFERENCE 0,0\r\nSPEED 3\r\nDENSITY 8\r\nCLS\r\nBITMAP 0,0,' + W + ',' + LABEL_H + ',0,');
  const akhir = enc('\r\nPRINT 1,' + n + '\r\n');
  const out = new Uint8Array(awal.length + bmp.length + akhir.length);
  out.set(awal, 0); out.set(bmp, awal.length); out.set(akhir, awal.length + bmp.length);
  return out;
}
if (typeof module !== 'undefined') module.exports = { tglId, jkSingkat, gambarLabel, keTspl, LABEL_W, LABEL_H };
