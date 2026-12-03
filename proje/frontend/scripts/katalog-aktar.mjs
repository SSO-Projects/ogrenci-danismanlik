// Arayüzle backend'in paylaştığı sabit veriyi ve demo tohumunu .NET'e aktarır.
// Tek kaynak frontend/src/data/*.ts ve src/domain/takvim.ts'tir; JSON'lar elle düzenlenmez:
//   npm run katalog:aktar
// Vite'ın SSR yükleyicisi kullanılır: "@/..." takma adları ve TypeScript doğrudan çözülür.
//
// Üretilen dosyalar (backend/src/...):
//   Infrastructure/Tohum/kategoriler.json, sss.json  → ilk kurulum katalog tohumu
//   Infrastructure/Tohum/formlar.json, birimler.json → form tanımları ve akademik birimler
//   Infrastructure/Tohum/standart-burslar.json, burs-kriterleri.json, iller.json → burs kataloğu, başlangıç kriterleri, il listesi
//   Infrastructure/Tohum/demo.json                    → demo verisi (yalnızca Demo:Etkin=true)
//   Domain/Takvim/tatiller.json                       → resmî tatiller (SLA, son gün, randevu)
//
// Demo verisindeki tarihler üretim anına göredir; backend yüklerken tamamını tam hafta
// katları kadar ileri kaydırır (gün ve saat korunur), demo her açılışta güncel görünür.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const kok = new URL('../../backend/src/', import.meta.url);
const yaz = (yol, veri) => {
  writeFileSync(new URL(yol, kok), JSON.stringify(veri, null, 2) + '\n');
  console.log(`  ${yol}`);
};

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const yukle = (m) => vite.ssrLoadModule(m);
  const { KATEGORILER } = await yukle('/src/data/kategoriler.ts');
  const { SSS } = await yukle('/src/data/sss.ts');
  const { FORMLAR } = await yukle('/src/data/formlar.ts');
  const { AKADEMIK_BIRIMLER } = await yukle('/src/data/akademikBirimler.ts');
  const { TATILLER } = await yukle('/src/domain/takvim.ts');
  const veri = await yukle('/src/data/ornekVeri.ts');
  const { STANDART_BURSLAR, VARSAYILAN_BURS_KRITERLERI } = await yukle('/src/data/burs.ts');
  const { IL_SECENEKLERI } = await yukle('/src/data/iller.ts');

  console.log('Aktarılıyor →', kok.pathname);
  const T = 'OgrenciDanismanlik.Infrastructure/Tohum/';
  yaz(`${T}kategoriler.json`, KATEGORILER.map((k, i) => ({ sira: i + 1, gizli: false, selfServis: null, baglantilar: [], ...k })));
  yaz(`${T}sss.json`, SSS.map((s, i) => ({ sira: i + 1, ...s })));
  yaz(`${T}formlar.json`, FORMLAR);
  yaz(`${T}birimler.json`, AKADEMIK_BIRIMLER);
  yaz('OgrenciDanismanlik.Domain/Takvim/tatiller.json', TATILLER);
  yaz(`${T}standart-burslar.json`, STANDART_BURSLAR);
  yaz(`${T}burs-kriterleri.json`, VARSAYILAN_BURS_KRITERLERI);
  yaz(`${T}iller.json`, IL_SECENEKLERI);

  const simdi = new Date();
  const d = veri.ornekVeriUret(simdi);
  const dosyaIcerikleri = Object.fromEntries(d.dosyalar.map((f) => [f.id, Buffer.from(veri.ornekPdf(f.ad)).toString('base64')]));
  yaz(`${T}demo.json`, {
    uretim: simdi.toISOString(),
    sonTalepSira: d.sonTalepSira, sonBasvuruSira: d.sonBasvuruSira,
    hocalar: d.hocalar, yoneticiler: d.yoneticiler, ogrenciler: d.ogrenciler, dersKaydi: veri.DERS_KAYDI_TOHUM,
    talepler: d.talepler, randevular: d.randevular, duyurular: d.duyurular,
    basvurular: d.basvurular, dosyalar: d.dosyalar, dosyaIcerikleri,
    gorusmeler: d.gorusmeler, danismanNotlari: d.danismanNotlari, bildirimler: d.bildirimler,
    profiller: d.profiller, burslar: d.burslar,
  });
} finally {
  await vite.close();
}