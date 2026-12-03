#!/bin/zsh
# Mock verili demoyu derler ve Cloudflare Pages'e yükler (danismanlik.tahayerdekalmazer.com).
# Kullanım: proje/yayin/yayin.sh          (derle + yükle)
#           proje/yayin/yayin.sh --yerel  (derle + yerelde şifreli önizleme, :8789)
# Şifre ve imza sırrı Pages gizli değişkenlerindedir; yerel kopya ~/.config/ogrenci-danismanlik/demo.env
set -e
cd "${0:A:h}"
(cd ../frontend && npm run build:demo)
if [[ "$1" == "--yerel" ]]; then
  npx -y wrangler@latest pages dev --port 8789
else
  npx -y wrangler@latest pages deploy --branch main --commit-dirty=true
fi
