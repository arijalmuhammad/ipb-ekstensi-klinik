/* Label lab 50 × 25 mm (Blueprint BP-TD110, TSPL, 203 dpi = 400 × 200 titik): gambar canvas → perintah TSPL BITMAP.
 * Dipakai lab/etiket.js dan uji rilis/uji-label-tspl.js. Tanpa font printer: hasil sama di semua PC. */
const LABEL_W = 400, LABEL_H = 200;
const LABEL_MATI = null;   // 2026-12-15: kepala printer PC Lab sudah diperbaiki → satu panel penuh. Bila kepala rusak lagi: [168, 208] = dua panel menghindari titik mati
const LABEL_HITAM_BIT0 = true;   // TSPL umumnya: bit 0 = titik hitam. Bila label uji PASANG-LABEL.bat tidak menampilkan kotak hitam, ganti ke false.

function tglId(s) {   // '1958-12-28T00:00:00' atau '1958-12-28' → '28/12/1958'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}
function jkSingkat(s) {
  const t = String(s || '').trim().toLowerCase();
  return t.startsWith('l') ? 'L' : t.startsWith('p') ? 'P' : '';
}
// nama dipatah di spasi ke n baris (rencana [[n, px besar, px kecil], ...], dicoba berurutan), rata tengah di area x..x+lebar, atas..atas+tinggi
// elipsis hanya bila rencana terakhir pun tidak muat
function tulisNama(g, nama, x, lebar, atas, tinggi, rencana) {
  g.fillStyle = '#000'; g.textAlign = 'left';
  const kata = String(nama || '').trim().replace(/\s+/g, ' ').toUpperCase().split(' ');
  const muat = (t) => g.measureText(t).width <= lebar;
  const potong = (t) => { if (muat(t)) return t; while (t.length > 1 && !muat(t + '…')) t = t.slice(0, -1); return t.trimEnd() + '…'; };
  const patah = (n) => {   // rakus; sisa masuk baris terakhir
    const b = []; let i = 0;
    for (let k = 0; k < n && i < kata.length; k++) {
      let j = i + 1;
      if (k < n - 1) while (j < kata.length && muat(kata.slice(i, j + 1).join(' '))) j++; else j = kata.length;
      b.push(kata.slice(i, j).join(' ')); i = j;
    }
    return b;
  };
  let px, baris;
  cari: for (const [n, besar, kecil] of rencana)
    for (px = besar; px >= kecil; px -= 2) { g.font = 'bold ' + px + 'px Arial'; baris = patah(n); if (baris.every(muat)) break cari; }
  const t = Math.round(px * 1.15), y0 = atas + (tinggi - baris.length * t) / 2;
  baris.forEach((b, k) => g.fillText(potong(b), x, y0 + k * t + Math.round(px * 0.85)));
}
// Printer dengan area mati di tengah (LABEL_MATI): dua panel di kiri dan kanan area itu, tidak ada huruf yang jatuh di sana.
// Kiri: pita "KLINIK IPB DRAMAGA" + nama. Kanan: pita tanggal periksa + No. RM, tanggal lahir, L/P.
function gambarDuaPanel(g, d) {
  const KI = 16, KI_AKHIR = LABEL_MATI[0] - 4, KA = LABEL_MATI[1] + 4, KA_AKHIR = LABEL_W - 20;
  g.fillStyle = '#fff'; g.fillRect(0, 0, LABEL_W, LABEL_H); g.textBaseline = 'alphabetic';
  const pita = (x0, x1, teks) => {
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(x0, 12, x1 - x0, 28, 8); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center';
    for (let px = 16; px >= 11; px--) { g.font = 'bold ' + px + 'px Arial'; if (g.measureText(teks).width <= x1 - x0 - 12) break; }
    g.fillText(teks, (x0 + x1) / 2, 32);
  };
  pita(KI, KI_AKHIR, 'KLINIK IPB DRAMAGA');
  pita(KA, KA_AKHIR, d.periksa);
  tulisNama(g, d.nama, KI, KI_AKHIR - KI, 48, 144, [[1, 36, 26], [2, 30, 20], [3, 24, 17], [4, 20, 15], [5, 16, 13]]);
  g.fillStyle = '#000'; g.textAlign = 'left';
  const isian = (y, judul, nilai, lebar) => {
    g.font = '12px Arial'; g.fillText(judul, KA, y);
    let px = 24; do { g.font = 'bold ' + px + 'px Arial'; } while (g.measureText(nilai).width > lebar && --px > 14);
    g.fillText(nilai, KA, y + 24);
  };
  if (d.rm) isian(58, 'No. RM', d.rm, KA_AKHIR - KA);
  isian(d.rm ? 108 : 58, 'Tanggal lahir', d.lahir, KA_AKHIR - KA - 48);
  g.font = '12px Arial'; g.fillText('Jenis kelamin', KA, 176);
  g.beginPath(); g.roundRect(KA_AKHIR - 40, 148, 40, 40, 8); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText(d.jk || '-', KA_AKHIR - 20, 179);
}
// v3.24.0: barcode Code 128 No. RM. Hasil: string modul '1' (batang) / '0'. Angka genap → set C (lebih pendek), lainnya set B.
const C128 = '1cc 19o 19i wo wc uk y0 xw v8 18o 18k 17o 13w yk y6 158 z0 yu 19u 198 18u 1d0 19w 1gu 1fw 1f0 1eu 1gk 1f8 1f6 1co 1c6 186 108 uw ue 13c vc v6 1ag 17s 17m 14o 13i vi 15k 152 vq 1h2 1am 17y 1d4 1cy 1da 1g8 1fq 1ee 1go 1gi 1ei 1h6 18i 1hm 10w zw xc w6 to ti 13k 138 y8 xu tw tu 176 18w 1iy 178 vu 118 xo wu 15w z8 z6 1ic 1hw 1hu 1cu 1di 1iu 12w 10e v2 160 15u 1ig 1ia 15q 166 1ge 1im 1ac 1ao 1b0'.split(' ').map((x) => parseInt(x, 36).toString(2));
function code128(s) {
  s = String(s || '').replace(/[^\x20-\x7e]/g, '');
  if (!s) return '';
  const v = /^(\d\d)+$/.test(s) ? [105, ...s.match(/\d\d/g).map(Number)] : [104, ...Array.from(s, (h) => h.charCodeAt(0) - 32)];
  v.push(v.reduce((t, x, i) => t + x * (i || 1), 0) % 103);
  return v.map((i) => C128[i]).join('') + '1100011101011';
}
// g: CanvasRenderingContext2D 400 × 200; d: { nama, lahir, jk, periksa, rm } (tanggal sudah dd/mm/yyyy)
function gambarLabel(g, d) {
  if (LABEL_MATI) return gambarDuaPanel(g, d);
  const M = 20, AKHIR = LABEL_W - M, LEBAR = AKHIR - M;   // 20 titik (2,5 mm) dari tepi: uji PC Lab memotong tepi kanan & atas label
  g.fillStyle = '#fff'; g.fillRect(0, 0, LABEL_W, LABEL_H); g.textBaseline = 'alphabetic';
  // kepala: pita hitam, tulisan putih
  g.fillStyle = '#000'; g.beginPath(); g.roundRect(M, 12, LEBAR, 32, 8); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 20px Arial';
  g.textAlign = 'left'; g.fillText('KLINIK IPB DRAMAGA', M + 12, 35);
  g.textAlign = 'right'; g.fillText(d.periksa, AKHIR - 12, 35);
  tulisNama(g, d.nama, M, LEBAR, 48, 72, [[1, 40, 30], [2, 28, 22], [3, 22, 18]]);
  // garis pemisah, lalu baris bawah: barcode No. RM (+ angka di bawahnya) | Lahir | L/P di kotak hitam kanan
  g.fillRect(M, 124, LEBAR, 2);
  const kode = code128(d.rm), MOD = kode.length * 2 <= 180 ? 2 : 1;   // 2 titik/modul (0,25 mm); RM sangat panjang → 1 titik
  let x = M;
  if (kode) {
    for (let i = 0; i < kode.length; i++) if (kode[i] === '1') g.fillRect(x + i * MOD, 134, MOD, 36);
    g.font = 'bold 14px Arial'; g.textAlign = 'center'; g.fillText('RM ' + d.rm, x + kode.length * MOD / 2, 188);
    x += kode.length * MOD + 20;   // 10 modul zona sunyi
  }
  g.textAlign = 'left'; g.font = '14px Arial'; g.fillText('Lahir', x, 152);
  let px = 22; do { g.font = 'bold ' + px + 'px Arial'; } while (g.measureText(d.lahir).width > AKHIR - 52 - x && --px > 12);
  g.fillText(d.lahir, x, 180);
  g.beginPath(); g.roundRect(AKHIR - 44, 134, 44, 54, 8); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; g.fillText(d.jk || '-', AKHIR - 22, 174);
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
if (typeof module !== 'undefined') module.exports = { tglId, jkSingkat, gambarLabel, keTspl, code128, LABEL_W, LABEL_H };
