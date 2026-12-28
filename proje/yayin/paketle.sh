#!/bin/zsh
# Sunucuya kopyalanacak tek klasörü ve zip'ini üretir: proje/paket/ogrenci-danismanlik-<tarih>.zip
# Sunucuda yalnızca .NET 10 ASP.NET Core Runtime gerekir (IIS'te Hosting Bundle).
set -e
cd "${0:A:h}/.."
hedef="paket/ogrenci-danismanlik-$(date +%Y%m%d-%H%M)"
(cd frontend && npm run build:backend)
dotnet publish backend/src/OgrenciDanismanlik.Api -c Release -o "$hedef"
rm -f "$hedef/appsettings.Development.json"
cp KURULUM.md ortam.ornek "$hedef/"
# Yerel veritabanı ya da oturum anahtarı pakete sızmasın.
if find "$hedef" \( -name '*.db*' -o -name anahtarlar -o -name canli.env \) | grep -q .; then echo "Pakette yerel veri var, durduruldu." >&2; exit 1; fi
(cd paket && zip -qr "${hedef:t}.zip" "${hedef:t}")
echo "Hazır: $PWD/$hedef.zip"
