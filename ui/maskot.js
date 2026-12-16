/* CCare Klinik · gambar 7 maskot hewan medis (datar tanpa garis tepi, seluruh badan, gaya "Mata besar"; v3.14.0; v3.14.1: bayangan lantai).
 * Kucing = Perawat, burung hantu toska = Dokter Umum, berang-berang = Dokter Gigi, kelinci = Nutrisionis, domba = Bidan,
 * penguin = Analis Lab, tupai = Apoteker. Kelas wajib di SEMUA tokoh: mt-buka/mt-tutup = mata, mu-senyum/mu-buka = mulut.
 * Pengembangan maskot: tgn-ka = lengan kanan (melambai), pg-ka = benda di tangan kanan, sg-kepala/sg-badan = seragam bawaan
 * yang disembunyikan saat memakai baju lain. Lapisan emosi, baju, dan objek lemparan ada di CCP_MASKOT di bawah. */
globalThis.CCP_TOKOH = globalThis.CCP_TOKOH || {
 "perawat": {
  "nama": "Kucing perawat",
  "aksen": "#1CB0F6",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><path d=\"M17 15 19.5 2.5 30 9Z\" fill=\"#FFFFFF\"/><path d=\"M47 15 44.5 2.5 34 9Z\" fill=\"#FFFFFF\"/><path d=\"M20 12 21 6.5 26 9.6Z\" fill=\"#FFB3C1\"/><path d=\"M44 12 43 6.5 38 9.6Z\" fill=\"#FFB3C1\"/><path d=\"M44 52q10 1 9-8\" stroke=\"#FFFFFF\" stroke-width=\"4.5\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#E6EDF5\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#E6EDF5\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#1CB0F6\"/><ellipse cx=\"19.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FFFFFF\" transform=\"rotate(18 19.5 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"44.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FFFFFF\" transform=\"rotate(-18 44.5 45)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#FFFFFF\"/><g class=\"sg-kepala\"><path d=\"M24.5 8.6h15l-1.6 5H26.1Z\" fill=\"#DDF2FE\"/><path d=\"M30.9 9.6h2.2v3.4h-2.2zM29.4 10.4h5.2v1.8h-5.2z\" fill=\"#FF4B4B\"/></g><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><path d=\"M30.6 27.6h2.8L32 29.2Z\" fill=\"#FF8FA3\"/><g class=\"mu-senyum\"><path d=\"M29.4 30.2q2.6 2.6 5.2 0\" stroke=\"#3C3C4A\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"mu-buka\"><ellipse cx=\"32\" cy=\"31.4\" rx=\"2.4\" ry=\"2.8\" fill=\"#7A2E3A\"/></g><g class=\"pg-ka\"><rect x=\"40.5\" y=\"40\" width=\"9\" height=\"11.5\" rx=\"1.6\" fill=\"#C98A4B\" transform=\"rotate(10 45 46)\"/><rect x=\"42\" y=\"42\" width=\"6\" height=\"8\" rx=\"1\" fill=\"#fff\" transform=\"rotate(10 45 46)\"/></g></svg>"
 },
 "dokter": {
  "nama": "Burung hantu dokter umum",
  "aksen": "#17B8A6",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><path d=\"M17.5 13 18 3.5 27 8.5Z\" fill=\"#0E8F82\"/><path d=\"M46.5 13 46 3.5 37 8.5Z\" fill=\"#0E8F82\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#FF9600\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#FF9600\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#F7F7F7\"/><g class=\"sg-badan\"><path d=\"M27.5 36.5h9L34 56h-4Z\" fill=\"#17B8A6\"/></g><ellipse cx=\"19\" cy=\"45\" rx=\"4\" ry=\"6.5\" fill=\"#F7F7F7\" transform=\"rotate(14 19 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"45\" cy=\"45\" rx=\"4\" ry=\"6.5\" fill=\"#F7F7F7\" transform=\"rotate(-14 45 45)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#17B8A6\"/><circle cx=\"25.5\" cy=\"24\" r=\"7\" fill=\"#C9F3EC\"/><circle cx=\"38.5\" cy=\"24\" r=\"7\" fill=\"#C9F3EC\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"mu-senyum\"><path d=\"M29.6 27.4h4.8L32 31.6Z\" fill=\"#FF9600\"/></g><g class=\"mu-buka\"><path d=\"M29.4 27.2h5.2L32 30Z\" fill=\"#FF9600\"/><path d=\"M30.2 30.6h3.6L32 33.6Z\" fill=\"#D97A00\"/></g><path d=\"M25 37.5q7 7 14 0\" stroke=\"#8A94A6\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"39\" cy=\"44.5\" r=\"2.4\" fill=\"#B7C0CE\"/></svg>"
 },
 "gigi": {
  "nama": "Berang-berang dokter gigi",
  "aksen": "#12B886",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><ellipse cx=\"50\" cy=\"52\" rx=\"8\" ry=\"5\" fill=\"#7A4A26\" transform=\"rotate(-24 50 52)\"/><circle cx=\"18.5\" cy=\"10.5\" r=\"4.6\" fill=\"#A56838\"/><circle cx=\"45.5\" cy=\"10.5\" r=\"4.6\" fill=\"#A56838\"/><circle cx=\"18.5\" cy=\"10.5\" r=\"2.2\" fill=\"#7A4A26\"/><circle cx=\"45.5\" cy=\"10.5\" r=\"2.2\" fill=\"#7A4A26\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#7A4A26\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#7A4A26\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#2EE59D\"/><ellipse cx=\"19.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#A56838\" transform=\"rotate(18 19.5 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"44.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#A56838\" transform=\"rotate(-18 44.5 45)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#A56838\"/><ellipse cx=\"32\" cy=\"29.6\" rx=\"8.4\" ry=\"6\" fill=\"#E3B98C\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><ellipse cx=\"32\" cy=\"27.2\" rx=\"2.6\" ry=\"1.8\" fill=\"#3C3C4A\"/><g class=\"mu-senyum\"><rect x=\"29.8\" y=\"30.6\" width=\"4.4\" height=\"5\" rx=\"1.2\" fill=\"#fff\"/></g><g class=\"mu-buka\"><ellipse cx=\"32\" cy=\"32.8\" rx=\"3.4\" ry=\"3.1\" fill=\"#7A2E3A\"/><rect x=\"29.8\" y=\"30.2\" width=\"4.4\" height=\"3.4\" rx=\"1\" fill=\"#fff\"/></g><g class=\"pg-ka\"><path d=\"M46 46.5 50.5 36\" stroke=\"#9AA5B4\" stroke-width=\"2\" stroke-linecap=\"round\"/><circle cx=\"51.2\" cy=\"34\" r=\"3.6\" fill=\"#D9F1FF\"/><circle cx=\"52.2\" cy=\"33\" r=\"1.1\" fill=\"#fff\"/></g></svg>"
 },
 "gizi": {
  "nama": "Kelinci nutrisionis",
  "aksen": "#6BBF0F",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><rect x=\"20.5\" y=\"-4\" width=\"8.6\" height=\"22\" rx=\"4.3\" fill=\"#F5E6D3\" transform=\"rotate(-8 25 8)\"/><rect x=\"34.9\" y=\"-4\" width=\"8.6\" height=\"22\" rx=\"4.3\" fill=\"#F5E6D3\" transform=\"rotate(8 39 8)\"/><rect x=\"22.9\" y=\"-1\" width=\"3.8\" height=\"14\" rx=\"1.9\" fill=\"#FFB3C1\" transform=\"rotate(-8 25 8)\"/><rect x=\"37.3\" y=\"-1\" width=\"3.8\" height=\"14\" rx=\"1.9\" fill=\"#FFB3C1\" transform=\"rotate(8 39 8)\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#E2C9AC\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#E2C9AC\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#F5E6D3\"/><g class=\"sg-badan\"><path d=\"M23 40h18v10q0 7-9 7t-9-7Z\" fill=\"#89E219\"/></g><ellipse cx=\"19.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#F5E6D3\" transform=\"rotate(18 19.5 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"44.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#F5E6D3\" transform=\"rotate(-18 44.5 45)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#F5E6D3\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><ellipse cx=\"32\" cy=\"27.6\" rx=\"1.9\" ry=\"1.4\" fill=\"#FF8FA3\"/><g class=\"mu-senyum\"><path d=\"M29.4 30.2q2.6 2.6 5.2 0\" stroke=\"#3C3C4A\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"mu-buka\"><ellipse cx=\"32\" cy=\"31.4\" rx=\"2.4\" ry=\"2.8\" fill=\"#7A2E3A\"/></g><g class=\"sg-badan\"><path d=\"M24 38.4q8 5.6 16 0\" stroke=\"#FFC800\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"pg-ka\"><circle cx=\"46.5\" cy=\"44.5\" r=\"4.6\" fill=\"#FF4B4B\"/><path d=\"M46.6 40.4q2.2-2.6 4.2-1-1.6 2.2-4.2 1Z\" fill=\"#58CC02\"/></g></svg>"
 },
 "bidan": {
  "nama": "Domba bidan",
  "aksen": "#FF85A1",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><circle cx=\"18\" cy=\"13\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"25\" cy=\"7.5\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"32\" cy=\"5.5\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"39\" cy=\"7.5\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"46\" cy=\"13\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"15.5\" cy=\"22\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"48.5\" cy=\"22\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"17\" cy=\"31\" r=\"6.4\" fill=\"#FFD6E0\"/><circle cx=\"47\" cy=\"31\" r=\"6.4\" fill=\"#FFD6E0\"/><ellipse cx=\"14.5\" cy=\"25\" rx=\"4.4\" ry=\"2.6\" fill=\"#FFF1E6\" transform=\"rotate(24 14.5 25)\"/><ellipse cx=\"49.5\" cy=\"25\" rx=\"4.4\" ry=\"2.6\" fill=\"#FFF1E6\" transform=\"rotate(-24 49.5 25)\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#C96A84\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#C96A84\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#FF85A1\"/><ellipse cx=\"19.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FFD6E0\" transform=\"rotate(18 19.5 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"44.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FFD6E0\" transform=\"rotate(-18 44.5 45)\"/></g><ellipse cx=\"32\" cy=\"24\" rx=\"13\" ry=\"12.5\" fill=\"#FFF1E6\"/><circle cx=\"26\" cy=\"13\" r=\"4.6\" fill=\"#FFD6E0\"/><circle cx=\"32\" cy=\"11.6\" r=\"4.8\" fill=\"#FFD6E0\"/><circle cx=\"38\" cy=\"13\" r=\"4.6\" fill=\"#FFD6E0\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><ellipse cx=\"32\" cy=\"27.8\" rx=\"1.8\" ry=\"1.3\" fill=\"#E58AA0\"/><g class=\"mu-senyum\"><path d=\"M29.4 30.2q2.6 2.6 5.2 0\" stroke=\"#3C3C4A\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"mu-buka\"><ellipse cx=\"32\" cy=\"31.4\" rx=\"2.4\" ry=\"2.8\" fill=\"#7A2E3A\"/></g><g class=\"sg-badan\"><path d=\"M36.4 42c.8-1.4 2.9-.8 2.7.9-.2 1.3-1.9 2.3-2.7 2.9-.8-.6-2.5-1.6-2.7-2.9-.2-1.7 1.9-2.3 2.7-.9Z\" fill=\"#FF4B4B\"/></g></svg>"
 },
 "atlm": {
  "nama": "Penguin analis lab",
  "aksen": "#A45EE5",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#FFC800\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#FFC800\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#FFFFFF\"/><ellipse cx=\"18.5\" cy=\"44.5\" rx=\"3.8\" ry=\"7\" fill=\"#4B4B6A\" transform=\"rotate(16 18.5 44.5)\"/><g class=\"tgn-ka\"><ellipse cx=\"45.5\" cy=\"44.5\" rx=\"3.8\" ry=\"7\" fill=\"#4B4B6A\" transform=\"rotate(-16 45.5 44.5)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#4B4B6A\"/><circle cx=\"26\" cy=\"25\" r=\"7.4\" fill=\"#fff\"/><circle cx=\"38\" cy=\"25\" r=\"7.4\" fill=\"#fff\"/><ellipse cx=\"32\" cy=\"29.5\" rx=\"8\" ry=\"5.4\" fill=\"#fff\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><g class=\"mu-senyum\"><path d=\"M29.4 27.6h5.2L32 31.4Z\" fill=\"#FFC800\"/></g><g class=\"mu-buka\"><path d=\"M29.2 27.4h5.6L32 30.2Z\" fill=\"#FFC800\"/><path d=\"M30.2 30.8h3.6L32 33.8Z\" fill=\"#E0A800\"/></g><g class=\"sg-kepala\"><rect x=\"21.4\" y=\"10\" width=\"9.4\" height=\"6.6\" rx=\"3\" fill=\"#CE82FF\" opacity=\".85\"/><rect x=\"33.2\" y=\"10\" width=\"9.4\" height=\"6.6\" rx=\"3\" fill=\"#CE82FF\" opacity=\".85\"/><rect x=\"30.4\" y=\"12.4\" width=\"3.2\" height=\"1.8\" fill=\"#9A5BD6\"/></g><g class=\"sg-badan\"><circle cx=\"32\" cy=\"43\" r=\"1\" fill=\"#C9D1DC\"/><circle cx=\"32\" cy=\"48\" r=\"1\" fill=\"#C9D1DC\"/></g><g class=\"pg-ka\"><rect x=\"46\" y=\"33\" width=\"4.6\" height=\"13\" rx=\"2.3\" fill=\"#fff\"/><rect x=\"46.6\" y=\"39\" width=\"3.4\" height=\"6.4\" rx=\"1.7\" fill=\"#CE82FF\"/></g></svg>"
 },
 "apoteker": {
  "nama": "Tupai apoteker",
  "aksen": "#FF9600",
  "svg": "<svg class=\"tokoh\" viewBox=\"-2 -6 68 70\" aria-hidden=\"true\"><ellipse cx=\"32\" cy=\"60.4\" rx=\"15\" ry=\"2.8\" fill=\"#1F2937\" opacity=\".2\"/><circle cx=\"50\" cy=\"38\" r=\"10.5\" fill=\"#FF9600\"/><circle cx=\"50\" cy=\"38\" r=\"5.2\" fill=\"#FFC56B\"/><path d=\"M42 56q12 2 12-10\" stroke=\"#FF9600\" stroke-width=\"8\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M18.5 13 20 4 28 9.5Z\" fill=\"#FF9600\"/><path d=\"M45.5 13 44 4 36 9.5Z\" fill=\"#FF9600\"/><ellipse cx=\"26\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#D97A00\"/><ellipse cx=\"38\" cy=\"57.5\" rx=\"5.2\" ry=\"3\" fill=\"#D97A00\"/><ellipse cx=\"32\" cy=\"46\" rx=\"12.5\" ry=\"11\" fill=\"#FFF4E6\"/><ellipse cx=\"19.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FF9600\" transform=\"rotate(18 19.5 45)\"/><g class=\"tgn-ka\"><ellipse cx=\"44.5\" cy=\"45\" rx=\"3.6\" ry=\"5\" fill=\"#FF9600\" transform=\"rotate(-18 44.5 45)\"/></g><circle cx=\"32\" cy=\"23\" r=\"16.5\" fill=\"#FF9600\"/><ellipse cx=\"32\" cy=\"29.4\" rx=\"7.6\" ry=\"5.4\" fill=\"#FFE2B8\"/><g class=\"mt-buka\"><ellipse cx=\"25.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"26.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/><ellipse cx=\"38.5\" cy=\"24\" rx=\"3.3\" ry=\"4.1\" fill=\"#3C3C4A\"/><circle cx=\"39.6\" cy=\"22.6\" r=\"1.2\" fill=\"#fff\"/></g><g class=\"mt-tutup\"><path d=\"M22.4 24.6q3.1 2.6 6.2 0M35.4 24.6q3.1 2.6 6.2 0\" stroke=\"#3C3C4A\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></g><circle cx=\"20.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><circle cx=\"43.5\" cy=\"29\" r=\"2.4\" fill=\"#FF8FA3\" opacity=\".6\"/><ellipse cx=\"32\" cy=\"27.4\" rx=\"2\" ry=\"1.4\" fill=\"#3C3C4A\"/><g class=\"mu-senyum\"><path d=\"M29.4 30.2q2.6 2.6 5.2 0\" stroke=\"#3C3C4A\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/></g><g class=\"mu-buka\"><ellipse cx=\"32\" cy=\"31.4\" rx=\"2.4\" ry=\"2.8\" fill=\"#7A2E3A\"/></g><path d=\"M13 44.5h10q0 6.4-5 6.4t-5-6.4Z\" fill=\"#fff\"/><path d=\"M20.6 44.4 23.6 38\" stroke=\"#C9D1DC\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><g class=\"sg-badan\"><rect x=\"28\" y=\"42\" width=\"8\" height=\"4\" rx=\"2\" fill=\"#fff\"/><path d=\"M28 44a2 2 0 0 1 2-2h2v4h-2a2 2 0 0 1-2-2Z\" fill=\"#1CB0F6\"/></g></svg>"
 }
};


/* ===== Lapisan tambahan (pengembangan maskot): 11 emosi, 6 baju, 8 objek lemparan =====
 * Semua koordinat memakai viewBox tokoh "-2 -6 68 70": mata (25.5,24) dan (38.5,24), pipi (20.5,29) dan (43.5,29),
 * mulut (32,30..34), badan elips (32,46) rx 12.5 ry 11. Lapisan emosi tersembunyi (display="none") sampai ui/dok.js
 * menyalakannya lewat data-emosi; halaman lain (mis. pratinjau Pengaturan) tetap melihat wajah bawaan.
 * CCP_TOKOH[k].svg tetap gambar dasar; pakai CCP_RAKIT(k, baju) untuk gambar lengkap. */
globalThis.CCP_MASKOT = globalThis.CCP_MASKOT || (() => {
  const EMOSI = ['netral', 'senang', 'tertawa', 'sedih', 'menangis', 'terkejut', 'marah', 'bingung', 'bangga', 'mengantuk', 'sapa'];
  const BAJU = ['default', 'batik', 'apd', 'piyama', 'pesta', 'olahraga'];
  const OBJEK = ['hati', 'bintang', 'pil', 'stetoskop', 'resep', 'konfeti', 'bantal', 'apel'];
  /* lama emosi bertahan (ms) sebelum kembali netral; 0 = tidak dihitung mundur */
  const TTL = { netral: 0, senang: 5000, tertawa: 3500, sedih: 6000, menangis: 6000, terkejut: 2500, marah: 4000, bingung: 4500, bangga: 5000, mengantuk: 8000, sapa: 3000 };
  /* Anatomi per hewan. mulut: 'biasa' (garis senyum), 'paruh' (segitiga paruh), 'gigi' (gigi seri menonjol).
   * puncak: y ubun-ubun tempat topi bertumpu; skala: pengecil topi supaya tidak menutup telinga panjang. */
  const AN = {
    perawat:  { mulut: 'biasa', puncak: 6.5, skala: 1 },
    dokter:   { mulut: 'paruh', puncak: 6.5, skala: 1, paruh: ['#FF9600', '#D97A00'] },
    gigi:     { mulut: 'gigi',  puncak: 6.5, skala: 1 },
    gizi:     { mulut: 'biasa', puncak: 6.5, skala: 0.82 },
    bidan:    { mulut: 'biasa', puncak: 1.5, skala: 1 },
    atlm:     { mulut: 'paruh', puncak: 6.5, skala: 1, paruh: ['#FFC800', '#E0A800'] },
    apoteker: { mulut: 'biasa', puncak: 6.5, skala: 1 }
  };
  const G = '#3C3C4A';   // warna garis wajah (sama dengan mata bawaan)
  const garis = (d, w = 1.8, c = G) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* ---------- mulut per emosi, disesuaikan anatomi ---------- */
  function mulut(k, e) {
    const a = AN[k], m = (isi, kelas = '') => `<g class="e-mulut ${kelas}">${isi}</g>`;
    if (a.mulut === 'paruh') {
      const [c1, c2] = a.paruh;
      const buka = (turun, kelas) => m(`<path d="M29.3 27.2h5.4L32 30.1Z" fill="${c1}"/><path class="e-rahang" d="M30.1 ${30.5 + turun}h3.8L32 ${33.7 + turun}Z" fill="${c2}"/>`, kelas);
      if (e === 'tertawa') return buka(0.6, 'e-ngakak');
      if (e === 'menangis') return buka(0.2);
      if (e === 'terkejut') return buka(1.2);
      return '';   // emosi lain: paruh bawaan tetap, ekspresi dibawa mata dan alis
    }
    if (a.mulut === 'gigi') {
      const buka = (ry, kelas) => m(`<ellipse cx="32" cy="${30.4 + ry}" rx="3.6" ry="${ry}" fill="#7A2E3A"/><rect x="29.8" y="30" width="4.4" height="3.4" rx="1" fill="#fff"/>`, kelas);
      if (e === 'tertawa') return buka(3.2, 'e-ngakak');
      if (e === 'menangis') return buka(2.6);
      if (e === 'terkejut') return buka(3);
      if (e === 'sedih' || e === 'marah') return m(garis('M28.9 31.2q-1.4.5-1.8 2M35.1 31.2q1.4.5 1.8 2', 1.5));   // sudut mulut turun di kiri-kanan gigi
      return '';
    }
    switch (e) {
      case 'tertawa': return m('<path d="M27.8 29.8h8.4q0 5.2-4.2 5.2t-4.2-5.2Z" fill="#7A2E3A"/><ellipse cx="32" cy="33.7" rx="2" ry="1.1" fill="#FF8FA3"/>', 'e-ngakak');
      case 'sedih': return m(garis('M29.4 32.2q2.6-2.5 5.2 0', 1.7));
      case 'menangis': return m('<path d="M28.8 33.9q3.2-5.2 6.4 0q-3.2 1.5-6.4 0Z" fill="#7A2E3A"/>');
      case 'terkejut': return m('<ellipse cx="32" cy="32.3" rx="2" ry="2.7" fill="#7A2E3A"/>');
      case 'marah': return m(garis('M29 32.1l1.5-1 1.5 1 1.5-1 1.5 1', 1.5));
      case 'bingung': return m(garis('M29.8 31.6q1.8 1.1 4.4-.9', 1.7));
      case 'bangga': return m(garis('M28.8 30.1q3.4 3.3 6.6-.9', 1.8));
      case 'mengantuk': return m('<ellipse cx="32" cy="31.7" rx="1.5" ry="1.9" fill="#7A2E3A"/>');
      default: return '';
    }
  }
  /** bagian wajah bawaan yang diganti lapisan emosi (dipakai ui/dok.js untuk menyembunyikan mata/mulut dasar) */
  function ganti(k, e) {
    const a = AN[k] || AN.perawat;
    return { mata: ['senang', 'tertawa', 'menangis', 'terkejut', 'mengantuk'].includes(e),
      mulut: a.mulut === 'biasa' ? ['tertawa', 'sedih', 'menangis', 'terkejut', 'marah', 'bingung', 'bangga', 'mengantuk'].includes(e)
        : ['tertawa', 'menangis', 'terkejut'].includes(e) };
  }

  /* ---------- partikel kecil (digambar dengan path, tanpa huruf, supaya sama di semua komputer) ---------- */
  const not = (x, y, kelas) => `<g transform="translate(${x} ${y})"><g class="e-apung ${kelas}"><ellipse cx="0" cy="4" rx="1.8" ry="1.3" fill="#FF4B8B" transform="rotate(-20)"/><path d="M1.6 3.6V-2.8l3.4 1.2v2.2" stroke="#FF4B8B" stroke-width="1" fill="none" stroke-linecap="round"/></g></g>`;
  const bintang = (x, y, s, kelas) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="e-putar ${kelas}" d="M0-3.4Q.5-.5 3.4 0 .5.5 0 3.4-.5.5-3.4 0-.5-.5 0-3.4Z" fill="#FFC800"/></g>`;
  const zet = (x, y, s, kelas) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="e-apung ${kelas}">${garis('M-2-2h4l-4 4h4', 1.3, '#6B7A99')}</g></g>`;
  const air = (x, kelas) => `<path class="e-air ${kelas}" d="M${x} 27.4q-1.7 2.7 0 3.8q1.7-1.1 0-3.8Z" fill="#6EC6FF"/>`;

  /* ---------- 10 lapisan emosi (netral = wajah bawaan) ---------- */
  function emosi(k) {
    const L = {
      senang: garis('M22.4 25.4q3.1-3.8 6.2 0M35.4 25.4q3.1-3.8 6.2 0', 2)
        + '<circle cx="20.5" cy="29" r="3" fill="#FF6F91" opacity=".75"/><circle cx="43.5" cy="29" r="3" fill="#FF6F91" opacity=".75"/>',
      tertawa: garis('M22.9 21.6l4.8 2.4-4.8 2.4M41.1 21.6l-4.8 2.4 4.8 2.4', 2)
        + '<circle cx="20.5" cy="29" r="3" fill="#FF6F91" opacity=".75"/><circle cx="43.5" cy="29" r="3" fill="#FF6F91" opacity=".75"/>'
        + not(52, 5, 'e-a1') + not(9, 9, 'e-a2'),
      sedih: garis('M22 19.5l6.4-2.5M42 19.5l-6.4-2.5', 1.8)   // ujung dalam alis terangkat
        + '<ellipse cx="25.5" cy="26.7" rx="2.3" ry="1.1" fill="#8FD3FF" opacity=".9"/><ellipse cx="38.5" cy="26.7" rx="2.3" ry="1.1" fill="#8FD3FF" opacity=".9"/>',
      menangis: garis('M22 19.5l6.4-2.5M42 19.5l-6.4-2.5', 1.8)
        + `<g class="e-gemetar">${garis('M22.4 23.4q3.1 2.9 6.2 0M35.4 23.4q3.1 2.9 6.2 0', 2.2)}</g>`
        + air(24.3, 'e-a1') + air(39.7, 'e-a2'),
      terkejut: '<circle cx="25.5" cy="24" r="4.7" fill="#fff" stroke="#3C3C4A" stroke-width=".9"/><circle cx="25.5" cy="24" r="1.5" fill="#3C3C4A"/>'
        + '<circle cx="38.5" cy="24" r="4.7" fill="#fff" stroke="#3C3C4A" stroke-width=".9"/><circle cx="38.5" cy="24" r="1.5" fill="#3C3C4A"/>'
        + '<g transform="translate(53.5 -2)"><g class="e-denyut"><rect x="-1.2" y="0" width="2.4" height="6.6" rx="1.2" fill="#FF4B4B"/><circle cx="0" cy="9" r="1.4" fill="#FF4B4B"/></g></g>',
      marah: garis('M21.8 16.6l6.9 3M42.2 16.6l-6.9 3', 2.3)   // alis tajam ke tengah
        + '<circle cx="20.5" cy="29" r="3.3" fill="#FF4B4B" opacity=".5"/><circle cx="43.5" cy="29" r="3.3" fill="#FF4B4B" opacity=".5"/>'
        + `<g class="e-denyut">${garis('M6.5 9.5l3.4 2.4M5.4 14h4.2M6.5 18.5l3.4-2.4M57.5 9.5l-3.4 2.4M58.6 14h-4.2M57.5 18.5l-3.4-2.4', 1.5, '#FF4B4B')}</g>`,
      bingung: garis('M22.2 18.7h6.4M35.4 16.7q3.2-2.1 6.4 0', 1.8)   // satu alis terangkat
        + `<g transform="translate(53.5 -2)"><g class="e-denyut">${garis('M-2.7 2.2q0-3.3 2.9-3.3 2.8 0 2.8 2.7 0 1.6-1.6 2.4-1.2.6-1.2 2.1', 1.8, '#2F5597')}<circle cx=".2" cy="8.9" r="1.2" fill="#2F5597"/></g></g>`,
      bangga: garis('M22.2 18.2q3.2-1.6 6.4 0M35.4 18.2q3.2-1.6 6.4 0', 1.6)
        + bintang(8, 8, 1.1, 'e-a1') + bintang(56, 6, 0.9, 'e-a2') + bintang(57, 30, 0.75, 'e-a3'),
      mengantuk: '<path d="M22.2 24h6.6q0 4.1-3.3 4.1t-3.3-4.1ZM35.2 24h6.6q0 4.1-3.3 4.1t-3.3-4.1Z" fill="#3C3C4A"/>' + garis('M21.6 24h7.8M34.6 24h7.8', 1.6)   // kelopak setengah turun
        + zet(49, 8, 0.8, 'e-a1') + zet(54.5, 2, 1.1, 'e-a2') + zet(60, -4, 1.4, 'e-a3'),
      sapa: '<circle cx="20.5" cy="29" r="2.8" fill="#FF6F91" opacity=".6"/><circle cx="43.5" cy="29" r="2.8" fill="#FF6F91" opacity=".6"/>'   // lambaian dibawa lengan .tgn-ka
    };
    return '<g class="ex">' + Object.keys(L).map((e) => `<g class="e e-${e}" display="none">${L[e]}${mulut(k, e)}</g>`).join('') + '</g>';
  }

  /* ---------- 6 baju: lapisan badan (di bawah lengan dan kepala) + lapisan kepala/leher (paling atas) ---------- */
  const KLIP = '<clipPath id="ccp-bjk"><ellipse cx="32" cy="46" rx="12.5" ry="11"/></clipPath>';
  const badan = (isi) => `<g class="bj bj-badan">${KLIP}<g clip-path="url(#ccp-bjk)">${isi}</g></g>`;
  const dasar = (c) => `<rect x="18" y="34" width="28" height="25" fill="${c}"/>`;
  const kawung = (x, y) => `<circle cx="${x}" cy="${y}" r="1.7" fill="none" stroke="#E8C27A" stroke-width=".9"/><circle cx="${x}" cy="${y}" r=".55" fill="#F6E7C1"/>`;
  const BJ_BADAN = {
    batik: () => badan(dasar('#5B3A1E') + [[23, 43], [29, 43], [35, 43], [41, 43], [26, 48], [38, 48], [23, 53], [29, 53], [35, 53], [41, 53]].map(([x, y]) => kawung(x, y)).join('')
      + '<path d="M32 38v20" stroke="#F6E7C1" stroke-width=".9"/><circle cx="32" cy="45.5" r=".8" fill="#F6E7C1"/><circle cx="32" cy="50.5" r=".8" fill="#F6E7C1"/>'),
    apd: () => badan(dasar('#BDE6F2') + '<path d="M19 49.5q13 3.4 26 0" stroke="#7FC4DB" stroke-width="1.3" fill="none"/><path d="M32 49.8l-2.4 3.4M32 49.8l2.4 3.4" stroke="#7FC4DB" stroke-width="1.1" stroke-linecap="round"/>'
      + '<path d="M26.5 38.5q5.5 3 11 0" stroke="#7FC4DB" stroke-width="1.1" fill="none"/>'),
    piyama: () => badan(dasar('#C9D4FB') + [21.5, 25.7, 29.9, 34.1, 38.3, 42.5].map((x) => `<rect x="${x - 0.7}" y="34" width="1.4" height="25" fill="#9DAEF2"/>`).join('')
      + '<circle cx="32" cy="45" r="1" fill="#fff"/><circle cx="32" cy="50" r="1" fill="#fff"/>'),
    pesta: () => badan(dasar('#2B2D42') + '<path d="M27.6 36h8.8L32 48Z" fill="#fff"/><circle cx="32" cy="50.5" r=".9" fill="#fff"/><circle cx="32" cy="54" r=".9" fill="#fff"/>'),
    olahraga: () => badan(dasar('#E63946') + '<path d="M32 38v20" stroke="#fff" stroke-width="1.1"/><path d="M23.4 38v20M40.6 38v20" stroke="#fff" stroke-width="1.6"/>')
  };
  /* topi digambar di koordinat lokal: (0,0) = ubun-ubun, kepala melengkung ke bawah (jari-jari 16.5) */
  const topi = (k, isi, putar = 0) => { const a = AN[k]; return `<g class="bj bj-kepala" transform="translate(32 ${a.puncak}) rotate(${putar}) scale(${a.skala})">${isi}</g>`; };
  const BJ_ATAS = {
    batik: () => `<g class="bj bj-leher">${garis('M27.4 38.6 32 42l4.6-3.4', 1.7, '#F6E7C1')}</g>`,
    apd: (k) => topi(k, '<path d="M-12.4 5.6Q-12 -3.2 0 -3.2T12.4 5.6Q0 2.8 -12.4 5.6Z" fill="#9ED3EA"/><path d="M-12.4 5.6Q0 2.8 12.4 5.6" stroke="#7FC4DB" stroke-width="1.1" fill="none"/>')
      + '<g class="bj bj-leher"><path d="M27.4 38.2 22.4 35.6M36.6 38.2 41.6 35.6" stroke="#7FC4DB" stroke-width=".8" stroke-linecap="round"/><rect x="27.4" y="36.6" width="9.2" height="4.4" rx="1.6" fill="#E6F6FC" stroke="#7FC4DB" stroke-width=".5"/><path d="M28.6 38.2h6.8M28.6 39.6h6.8" stroke="#7FC4DB" stroke-width=".5"/></g>',
    piyama: (k) => topi(k, '<path d="M-9.6 5.3Q-4.5 -8.6 6 -7.4Q13.4 -6.4 15.6 2L12.4 3.2Q10 -2 5 -1.2Q9 2.2 9.6 5.3Q0 2.6 -9.6 5.3Z" fill="#9DAEF2"/><path d="M-9.6 5.3Q0 2.6 9.6 5.3" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="14.4" cy="4.2" r="2.5" fill="#fff"/>')
      + `<g class="bj bj-leher">${garis('M27.4 38.6 32 41.6l4.6-3', 1.7, '#fff')}</g>`,
    pesta: (k) => topi(k, '<path d="M-5.3 3.5L0 -9.6L5.3 3.5Q0 1.8 -5.3 3.5Z" fill="#FF4B8B"/><path d="M-3.9 0Q0 -1.5 3.9 0L2.7 -2.9Q0 -4 -2.7 -2.9Z" fill="#FFD23F"/><circle cx="0" cy="-9.8" r="1.9" fill="#FFD23F"/>', -10)
      + '<g class="bj bj-leher"><path d="M32 39.6l-4.4-2.5v5ZM32 39.6l4.4-2.5v5Z" fill="#FF4B4B"/><circle cx="32" cy="39.6" r="1.1" fill="#C62828"/></g>',
    olahraga: (k) => topi(k, '<path d="M-12.7 6Q0 2.8 12.7 6L14.4 8.7Q0 5.4 -14.4 8.7Z" fill="#E63946"/><path d="M-13.5 7.3Q0 4.1 13.5 7.3" stroke="#fff" stroke-width=".8" fill="none"/><path d="M13.6 7.2l4 1.2-2.6 1.4 2 2.2-4.2-1.6Z" fill="#E63946"/>')
      + `<g class="bj bj-leher">${garis('M27.4 38.8 32 41.6l4.6-2.8', 1.9, '#fff')}</g>`
  };
  const ADA_TOPI = { apd: 1, piyama: 1, pesta: 1, olahraga: 1 };

  /** gambar lengkap: dasar + baju + lapisan emosi. Nama tokoh/baju tidak dikenal → tokoh dasar / baju bawaan. */
  function rakit(k, baju) {
    const t = (globalThis.CCP_TOKOH || {})[k];
    if (!t) return '';
    let s = t.svg;
    if (!BJ_BADAN[baju]) baju = 'default';
    if (baju !== 'default') {
      const iBadan = s.indexOf('<ellipse cx="32" cy="46" rx="12.5" ry="11"'), iLengan = s.indexOf('transform="rotate(', iBadan);
      const sisip = iBadan < 0 || iLengan < 0 ? -1 : s.lastIndexOf('<ellipse', iLengan);   // tepat sebelum lengan pertama: baju di atas badan, di bawah lengan dan kepala
      if (sisip > 0) s = s.slice(0, sisip) + BJ_BADAN[baju]() + s.slice(sisip);
      s = s.split('class="sg-badan"').join('class="sg-badan" display="none"');
      if (ADA_TOPI[baju]) s = s.split('class="sg-kepala"').join('class="sg-kepala" display="none"');
      s = s.replace('</svg>', BJ_ATAS[baju](k) + '</svg>');
    }
    return s.replace('<svg class="tokoh"', `<svg class="tokoh" data-baju="${baju}"`).replace('</svg>', emosi(k) + '</svg>');
  }

  /* ---------- 8 objek lemparan (viewBox 0 0 20 20) ---------- */
  const ob = (isi) => `<svg viewBox="0 0 20 20" width="24" height="24" aria-hidden="true">${isi}</svg>`;
  const OBJEK_SVG = {
    hati: ob('<path d="M10 17.2C3.2 12.6 1.6 9 3.4 6.2 5.2 3.4 8.6 4 10 6.6 11.4 4 14.8 3.4 16.6 6.2 18.4 9 16.8 12.6 10 17.2Z" fill="#FF4B6E"/><path d="M5.6 7.4q.8-1.6 2.4-1.4" stroke="#fff" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/>'),
    bintang: ob('<path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z" fill="#FFC800" stroke="#E0A800" stroke-width=".6" stroke-linejoin="round"/>'),
    pil: ob('<g transform="rotate(-35 10 10)"><rect x="2.5" y="6.5" width="15" height="7" rx="3.5" fill="#fff" stroke="#C9D1DC" stroke-width=".6"/><path d="M10 6.5h4a3.5 3.5 0 0 1 0 7h-4Z" fill="#1CB0F6"/></g>'),
    stetoskop: ob('<path d="M5 2.5v5a3.5 3.5 0 0 0 7 0v-5" stroke="#4B5563" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M8.5 11v2.5a4 4 0 0 0 8 0v-1.3" stroke="#8A94A6" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="16.5" cy="10.5" r="2.2" fill="#B7C0CE" stroke="#4B5563" stroke-width=".8"/>'),
    resep: ob('<rect x="4" y="2" width="12" height="16" rx="1.6" fill="#fff" stroke="#C9D1DC" stroke-width=".7"/><path d="M6.5 6h2.6q1.6 0 1.6 1.5T9.1 9H6.5V5.8v6.2M8.6 9l2.8 3.2M11.4 9.6 9 12.4" stroke="#2F5597" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 14.5h7M6.5 16h4.5" stroke="#C9D1DC" stroke-width=".8" stroke-linecap="round"/>'),
    konfeti: ob('<rect x="3" y="3" width="4" height="4" rx=".8" fill="#FF4B8B" transform="rotate(18 5 5)"/><rect x="12" y="2.5" width="4.5" height="3" rx=".8" fill="#1CB0F6" transform="rotate(-24 14 4)"/><circle cx="6" cy="14" r="2.2" fill="#FFC800"/><rect x="11.5" y="11.5" width="5" height="3" rx=".8" fill="#58CC02" transform="rotate(32 14 13)"/><circle cx="10.2" cy="8.6" r="1.3" fill="#A45EE5"/>'),
    bantal: ob('<path d="M3.6 4.6Q10 3 16.4 4.6 17.8 10 16.4 15.4 10 17 3.6 15.4 2.2 10 3.6 4.6Z" fill="#DCE6FF" stroke="#9DAEF2" stroke-width=".7"/><path d="M5 6l1.4 1.4M15 6l-1.4 1.4M5 14l1.4-1.4M15 14l-1.4-1.4" stroke="#9DAEF2" stroke-width=".8" stroke-linecap="round"/>'),
    apel: ob('<path d="M10 6.4C7.4 4.8 3.6 6 3.6 10.2 3.6 14.4 6.8 18 10 16.4 13.2 18 16.4 14.4 16.4 10.2 16.4 6 12.6 4.8 10 6.4Z" fill="#FF4B4B"/><path d="M10 6.4q-.2-2.4 1.4-3.8" stroke="#7A4A26" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M11.2 3.8q2.6-1.8 4.4.2-2.2 1.8-4.4-.2Z" fill="#58CC02"/>')
  };

  /* ---------- CSS lapisan emosi (satu sumber untuk ui/dok.js, Pengaturan, dan Demo) ----------
   * Pemakaian: pasang data-emosi="<emosi>" di leluhur svg; data-xmata / data-xmulut menyembunyikan mata / mulut dasar
   * (lihat ganti()); data-ngomong="buka|tutup" = gerak mulut mengikuti suara (menang atas mulut emosi). */
  const CSS = `
    .tokoh .e{display:none}
    ${EMOSI.slice(1).map((e) => `[data-emosi="${e}"] .e-${e}`).join(',')}{display:inline}
    [data-xmata] .mt-buka,[data-xmata] .mt-tutup{display:none}
    [data-xmulut]:not([data-ngomong]) .mu-senyum,[data-xmulut]:not([data-ngomong]) .mu-buka{display:none}
    [data-ngomong] .e-mulut{display:none}
    [data-ngomong] .mu-senyum,[data-ngomong] .mu-buka{animation:none!important}
    [data-ngomong="buka"] .mu-senyum,[data-ngomong="tutup"] .mu-buka{opacity:0!important}
    [data-ngomong="buka"] .mu-buka,[data-ngomong="tutup"] .mu-senyum{opacity:1!important}
    [data-emosi="sapa"] .pg-ka{display:none}
    [data-emosi] .tokoh{transform-origin:50% 100%}
    .tgn-ka{transform-origin:43.5px 41px}
    [data-emosi="sapa"] .tgn-ka{animation:ccp-lambai 620ms ease-in-out infinite}
    [data-emosi="bangga"] .tgn-ka{transform:rotate(-38deg)}
    [data-emosi="senang"] .tokoh{animation:ccp-e-ayun 1.2s ease-in-out infinite}
    [data-emosi="tertawa"] .tokoh{animation:ccp-e-gelak 260ms ease-in-out infinite}
    [data-emosi="sedih"] .tokoh{animation:ccp-e-lesu 3.2s ease-in-out infinite}
    [data-emosi="menangis"] .tokoh{animation:ccp-e-isak 460ms ease-in-out infinite}
    [data-emosi="terkejut"] .tokoh{animation:ccp-e-kaget 460ms cubic-bezier(.32,.72,0,1) 1 both}
    [data-emosi="marah"] .tokoh{animation:ccp-e-getar 130ms linear infinite}
    [data-emosi="bingung"] .tokoh{animation:ccp-e-miring 1.8s ease-in-out infinite}
    [data-emosi="bangga"] .tokoh{animation:ccp-e-busung 1.6s ease-in-out infinite}
    [data-emosi="mengantuk"] .tokoh{animation:ccp-e-angguk 2.8s ease-in-out infinite}
    [data-emosi="sapa"] .tokoh{animation:ccp-e-condong 1.24s ease-in-out infinite}
    .e-apung,.e-putar,.e-air,.e-denyut,.e-gemetar,.e-ngakak,.e-rahang{transform-box:fill-box;transform-origin:50% 50%}
    .e-apung{animation:ccp-apung 1.8s ease-out infinite}
    .e-putar{animation:ccp-kilau 1.4s ease-in-out infinite}
    .e-air{animation:ccp-air 900ms ease-in infinite}
    .e-denyut{animation:ccp-denyut 700ms ease-in-out infinite}
    .e-gemetar{animation:ccp-gemetar 160ms linear infinite}
    .e-ngakak{transform-origin:50% 0;animation:ccp-ngakak 260ms ease-in-out infinite}
    .e-rahang{animation:ccp-rahang 260ms ease-in-out infinite}
    .e-a2{animation-delay:-450ms}.e-a3{animation-delay:-900ms}
    @keyframes ccp-lambai{0%,100%{transform:rotate(-76deg) scale(1.12)}50%{transform:rotate(-120deg) scale(1.12)}}
    @keyframes ccp-e-ayun{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
    @keyframes ccp-e-gelak{0%,100%{transform:none}50%{transform:translateY(-4%) scale(1.03,.97)}}
    @keyframes ccp-e-lesu{0%,100%{transform:translateY(2%) rotate(-3deg) scale(.97)}50%{transform:translateY(3%) rotate(-4deg) scale(.97,.95)}}
    @keyframes ccp-e-isak{0%,100%{transform:translateY(2%)}25%{transform:translate(-1.5%,3%)}75%{transform:translate(1.5%,3%)}}
    @keyframes ccp-e-kaget{0%{transform:none}35%{transform:translateY(-12%) scale(.92,1.12)}100%{transform:translateY(-2%) scale(.98,1.03)}}
    @keyframes ccp-e-getar{0%,100%{transform:translateX(-2%)}50%{transform:translateX(2%)}}
    @keyframes ccp-e-miring{0%,100%{transform:rotate(6deg)}50%{transform:rotate(9deg)}}
    @keyframes ccp-e-busung{0%,100%{transform:translateY(-2%) scale(1.04)}50%{transform:translateY(-4%) scale(1.07)}}
    @keyframes ccp-e-angguk{0%,100%{transform:rotate(0)}60%{transform:rotate(8deg) translateY(2%)}75%{transform:rotate(2deg)}}
    @keyframes ccp-e-condong{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(-1deg)}}
    @keyframes ccp-apung{0%{transform:translateY(3px);opacity:0}25%{opacity:1}100%{transform:translateY(-5px);opacity:0}}
    @keyframes ccp-kilau{0%,100%{transform:scale(.6) rotate(0);opacity:.5}50%{transform:scale(1.15) rotate(45deg);opacity:1}}
    @keyframes ccp-air{0%{transform:translateY(-1px) scale(.6);opacity:0}20%{opacity:1}100%{transform:translateY(8px) scale(1);opacity:0}}
    @keyframes ccp-denyut{0%,100%{transform:scale(.85)}50%{transform:scale(1.12)}}
    @keyframes ccp-gemetar{0%,100%{transform:translateY(0)}50%{transform:translateY(.5px)}}
    @keyframes ccp-ngakak{0%,100%{transform:scaleY(.82)}50%{transform:scaleY(1.1)}}
    @keyframes ccp-rahang{0%,100%{transform:translateY(-.6px)}50%{transform:translateY(.7px)}}`;
  return { EMOSI, BAJU, OBJEK, TTL, AN, rakit, ganti, OBJEK_SVG, CSS };
})();
globalThis.CCP_RAKIT = globalThis.CCP_MASKOT.rakit;
