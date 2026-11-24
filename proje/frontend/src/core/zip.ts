// Bağımlılıksız ZIP yazıcı ("stored": sıkıştırmasız). Başvuru paketleri zaten
// sıkıştırılmış PDF/JPG ekleri taşıdığı için sıkıştırma kazancı küçüktür; buna karşılık
// kütüphane eklemeden her işletim sisteminin açabildiği standart bir ZIP üretilir.
// Biçim: PKWARE APPNOTE 6.3 — yerel başlık + veri, merkezi dizin, dizin sonu kaydı.
// Dosya adları UTF-8 (genel amaçlı bit 11), böylece Türkçe adlar bozulmaz.

const CRC_TABLOSU = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(veri: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < veri.length; i++) c = CRC_TABLOSU[(c ^ veri[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipGirdisi {
  ad: string; // klasörlü yol olabilir: "ekler/rapor.pdf"
  veri: Uint8Array | string;
  zaman?: Date;
}

function dosZamani(t: Date) {
  const saat = (t.getHours() << 11) | (t.getMinutes() << 5) | Math.floor(t.getSeconds() / 2);
  const tarih = ((Math.max(1980, t.getFullYear()) - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
  return { saat, tarih };
}

export function zipOlustur(girdiler: ZipGirdisi[]): Blob {
  const kodla = new TextEncoder();
  const parcalar: Uint8Array[] = [];
  const dizin: Uint8Array[] = [];
  let konum = 0;

  for (const g of girdiler) {
    const ad = kodla.encode(g.ad.replace(/^\/+/, ''));
    const veri = typeof g.veri === 'string' ? kodla.encode(g.veri) : g.veri;
    const crc = crc32(veri);
    const { saat, tarih } = dosZamani(g.zaman ?? new Date());

    const yerel = new DataView(new ArrayBuffer(30));
    yerel.setUint32(0, 0x04034b50, true);
    yerel.setUint16(4, 20, true);         // gereken sürüm
    yerel.setUint16(6, 0x0800, true);     // UTF-8 ad
    yerel.setUint16(8, 0, true);          // stored
    yerel.setUint16(10, saat, true);
    yerel.setUint16(12, tarih, true);
    yerel.setUint32(14, crc, true);
    yerel.setUint32(18, veri.length, true);
    yerel.setUint32(22, veri.length, true);
    yerel.setUint16(26, ad.length, true);
    yerel.setUint16(28, 0, true);

    const merkez = new DataView(new ArrayBuffer(46));
    merkez.setUint32(0, 0x02014b50, true);
    merkez.setUint16(4, 20, true);
    merkez.setUint16(6, 20, true);
    merkez.setUint16(8, 0x0800, true);
    merkez.setUint16(10, 0, true);
    merkez.setUint16(12, saat, true);
    merkez.setUint16(14, tarih, true);
    merkez.setUint32(16, crc, true);
    merkez.setUint32(20, veri.length, true);
    merkez.setUint32(24, veri.length, true);
    merkez.setUint16(28, ad.length, true);
    merkez.setUint32(42, konum, true);   // yerel başlığın konumu

    parcalar.push(new Uint8Array(yerel.buffer), ad, veri);
    dizin.push(new Uint8Array(merkez.buffer), ad);
    konum += 30 + ad.length + veri.length;
  }

  const dizinBoyu = dizin.reduce((a, p) => a + p.length, 0);
  const son = new DataView(new ArrayBuffer(22));
  son.setUint32(0, 0x06054b50, true);
  son.setUint16(8, girdiler.length, true);
  son.setUint16(10, girdiler.length, true);
  son.setUint32(12, dizinBoyu, true);
  son.setUint32(16, konum, true);

  return new Blob([...parcalar, ...dizin, new Uint8Array(son.buffer)] as BlobPart[], { type: 'application/zip' });
}

// ZIP içinde aynı adın iki kez geçmemesi ve yasak karakter olmaması için.
export function guvenliAd(ad: string) {
  return ad.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '_').slice(0, 120) || 'dosya';
}
