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
  const M = 16, LEBAR = LABEL_W - 2 * M, AKHIR = LABEL_W - M;
  g.fillStyle = '#fff'; g.fillRect(0, 0, LABEL_W, LABEL_H); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
  g.font = 'bold 22px Arial'; g.textAlign = 'left'; g.fillText('KLINIK IPB DRAMAGA', M, 36);
  g.textAlign = 'right'; g.fillText(d.periksa, AKHIR, 36);
  const nama = String(d.nama || '').trim().replace(/\s+/g, ' ').toUpperCase();
  const muat = (t) => g.measureText(t).width <= LEBAR;
  const potong = (t) => { if (muat(t)) return t; while (t.length > 1 && !muat(t + '…')) t = t.slice(0, -1); return t.trimEnd() + '…'; };
  g.textAlign = 'left';
  let px = 48;
  for (; px >= 32; px -= 2) { g.font = 'bold ' + px + 'px Arial'; if (muat(nama)) break; }
  if (px >= 32) g.fillText(nama, M, 116);   // satu baris, huruf mengecil 48 → 32 px (6 → 4 mm)
  else {   // nama panjang: dua baris 30 px, dipatah di spasi; sisa yang tidak muat dipotong dengan elipsis
    g.font = 'bold 30px Arial';
    const kata = nama.split(' ');
    let i = 1;
    while (i < kata.length && muat(kata.slice(0, i + 1).join(' '))) i++;
    g.fillText(potong(kata.slice(0, i).join(' ')), M, 84);
    g.fillText(potong(kata.slice(i).join(' ')), M, 124);
  }
  const bawah = 'Lahir ' + d.lahir + (d.rm ? '  RM ' + d.rm : '');
  px = 28; do { g.font = px + 'px Arial'; } while (px-- > 20 && g.measureText(bawah).width > LEBAR - 40);   // 40 = ruang L/P di kanan
  g.fillText(bawah, M, 176);
  g.font = 'bold 36px Arial'; g.textAlign = 'right'; g.fillText(d.jk, AKHIR, 178);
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
