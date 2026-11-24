// Selçuk'tan indirilen form arşivindeki (../../belgeler/katalog.json) kâğıt formları,
// sistemdeki dijital form tanımlarıyla eşleştirir:
//   npm run formlar:esle
// Çıktı: src/data/kaynakFormlar.json → { [formId]: KaynakForm[] }
// Her dijital başvuru sayfası "bu başvuru şu fakültelerin şu kâğıt formlarının yerine
// geçer" listesini buradan gösterir. Arşiv güncellenince betik yeniden çalıştırılır.
//
// Katalogdaki islem_turu sütunu kaba bir kategori (ör. ders_kaydi hem mazeretli kaydı
// hem üst yarıyıldan ders almayı kapsar); bu yüzden her kural tür + ad deseniyle çalışır.
import { readFileSync, writeFileSync } from 'node:fs';

const KATALOG = new URL('../../../belgeler/katalog.json', import.meta.url);
const HEDEF = new URL('../src/data/kaynakFormlar.json', import.meta.url);

// formId → { tur: islem_turu listesi, ad?: eşleşmesi gereken desen, haric?: dışlanacak desen }
const KURALLAR = {
  'ders-kaydi-onay': { tur: ['ders_kaydi'], ad: /Danışman Onay/i },
  'ekle-birak': { tur: ['ekle_birak'] },
  'mazeretli-kayit': { tur: ['ders_kaydi'], ad: /Mazer/i },
  'ust-yariyil': { tur: ['ders_kaydi'], ad: /Üst|Üstten/i },
  'not-yukseltme': { tur: ['ders_kaydi'], ad: /Not Yükselt|Tekrar Alma|Alttan/i },
  'cakisan-ders': { tur: ['ders_kaydi'], ad: /Çakışan/i },
  'bolum-disi-ders': { tur: ['ders_kaydi'], ad: /B[öo]l[üu]m Dışı/i },
  'devamsizlik-duzeltme': { tur: ['diger', 'ders_kaydi'], ad: /Devamsızlık Düzeltme|Devam Durumunun/i },
  'mazeret-sinavi': { tur: ['mazeret_sinavi'] },
  'not-itirazi': { tur: ['not_itirazi'], haric: /Tutana|Not Düzeltme Örneği|Not Giri/i },
  'uc-ders': { tur: ['uc_ders_ek_sinav'], ad: /Üç|Tek/i, haric: /Sonuç Yazma/i },
  'ek-sinav': { tur: ['uc_ders_ek_sinav'], ad: /Ek [Ss]ınav/i, haric: /Sonuç Yazma/i },
  'muafiyet': { tur: ['muafiyet_intibak'] },
  'kayit-dondurma': { tur: ['kayit_dondurma'] },
  'kayit-silme': { tur: ['kayit_silme_ilisik'] },
  'yatay-gecis-engel': { tur: ['yatay_gecis'], ad: /Engel|Sakınca/i },
  'cap-yandal': { tur: ['cift_anadal_yandal'] },
  'ozel-ogrenci': { tur: ['ozel_ogrenci'], haric: /Gelen/i },
  'yaz-okulu': { tur: ['yaz_okulu'] },
  'staj-basvuru': { tur: ['staj'], haric: /Rapor|Değerlendirme|Devam|İptal|İntörn/i },
  'degisim-onay': { tur: ['erasmus_farabi'], ad: /Bölüm Uygunluk|Bölüm Onay|Erasmus Ders|Öğrenim Protokolü/i },
  'harc-iade': { tur: ['harc_iade'] },
  'kayip-diploma': { tur: ['mezuniyet_diploma'], ad: /Zayi|Kayıp|Kaybı/i },
  'mezuniyet-ilisik': { tur: ['mezuniyet_diploma'], ad: /İlişik|Mezuniyet/i, haric: /Beyanname|Adres|Kimlik/i },
  'belge-talebi': { tur: ['belge_vekalet'] },
  'kimlik-karti': { tur: ['kimlik_karti'] },
  'danisman-degisikligi': { tur: ['diger'], ad: /Danışman Değişikliği/i },
  'ogrenci-bilgi': { tur: ['diger'], ad: /Bilgi Formu/i, haric: /Engelli/i },
  'engelli-destek': { tur: ['engelli'] },
  'genel-dilekce': { tur: ['genel_dilekce'], haric: /İstek ve Öneri/i },
  'kismi-zamanli': { tur: ['sks'] },
  'istek-oneri': { tur: ['genel_dilekce'], ad: /İstek ve Öneri/i },
};

const katalog = JSON.parse(readFileSync(KATALOG, 'utf8')).filter((s) => s.tur === 'form');
const sonuc = {};
const kullanilan = new Set();

for (const [formId, k] of Object.entries(KURALLAR)) {
  const gorulen = new Set();
  sonuc[formId] = katalog
    .filter((s) => k.tur.includes(s.islem_turu) && (!k.ad || k.ad.test(s.ad)) && !(k.haric?.test(s.ad)))
    .filter((s) => {
      // Aynı birimin aynı adlı formu (iki bağlantıdan gelen kopya) bir kez yazılır.
      const anahtar = `${s.birim}|${s.ad.toLocaleLowerCase('tr')}`;
      kullanilan.add(s);
      if (gorulen.has(anahtar)) return false;
      gorulen.add(anahtar);
      return true;
    })
    .map((s) => ({ birim: s.birim, kod: s.kod, ad: s.ad, url: s.kaynak_url, danismanImzasi: s.danisman_imzasi === 'evet' }))
    .sort((a, b) => a.birim.localeCompare(b.birim, 'tr') || a.ad.localeCompare(b.ad, 'tr'));
}

writeFileSync(HEDEF, JSON.stringify(sonuc, null, 2) + '\n');
const toplam = Object.values(sonuc).reduce((a, l) => a + l.length, 0);
const disarida = katalog.filter((s) => !kullanilan.has(s));
console.log(`${Object.keys(sonuc).length} dijital forma ${toplam} kâğıt form eşlendi.`);
console.log(`Eşlenmeyen ${disarida.length} form (personel formları, Erasmus ofis belgeleri vb.):`);
for (const s of disarida) console.log(`  - [${s.islem_turu}] ${s.birim}: ${s.ad}`);
