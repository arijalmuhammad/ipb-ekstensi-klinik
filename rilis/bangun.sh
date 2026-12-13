#!/usr/bin/env bash
# Membangun paket rilis ke dist/: CCare-Klinik-<versi>.zip, Paket-Update-CCare-Klinik.zip,
# PERBARUI-KLINIK.bat, ccare-klinik-terbaru.json, SHA256SUMS.txt (sama dengan isi rilis\unggah-<versi> dulu).
set -euo pipefail
cd "$(dirname "$0")/.."
versi=$(python3 -c 'import json;print(json.load(open("manifest.json"))["version"])')
log=$(sed -n 's/^## v\([0-9.]*\) .*/\1/p' CHANGELOG.md | head -1)
[ "$versi" = "$log" ] || { echo "GAGAL: manifest $versi, CHANGELOG teratas $log"; exit 1; }
rm -rf dist && mkdir -p dist/paket
zip -qrX "dist/CCare-Klinik-$versi.zip" . -x '.git*' '.github/*' 'rilis/*' 'dist/*'
cp "dist/CCare-Klinik-$versi.zip" rilis/PASANG-UPDATE.bat rilis/PERBARUI-KLINIK.bat dist/paket/
(cd dist/paket && zip -qX ../Paket-Update-CCare-Klinik.zip *) && rm -rf dist/paket
cp rilis/PERBARUI-KLINIK.bat dist/
sha=$(sha256sum "dist/CCare-Klinik-$versi.zip" | cut -d' ' -f1)
# catatan = teks tebal tiap butir di bagian CHANGELOG teratas (dipakai popup "Versi x tersedia — ...")
VERSI="$versi" SHA="$sha" python3 - <<'PY' > dist/ccare-klinik-terbaru.json
import json, os, re
bagian = open('CHANGELOG.md', encoding='utf-8').read().split('\n## ')[1]
catatan = ' '.join(re.findall(r'^- \*\*(.+?)\*\*', bagian, re.M))[:300]
print(json.dumps({"versi": os.environ["VERSI"], "berkas": f"CCare-Klinik-{os.environ['VERSI']}.zip",
                  "sha256": os.environ["SHA"], "catatan": catatan}, ensure_ascii=False, separators=(',', ':')))
PY
(cd dist && sha256sum "CCare-Klinik-$versi.zip" PERBARUI-KLINIK.bat Paket-Update-CCare-Klinik.zip ccare-klinik-terbaru.json > SHA256SUMS.txt)
echo "versi=$versi" >> "${GITHUB_OUTPUT:-/dev/null}"
ls -l dist
