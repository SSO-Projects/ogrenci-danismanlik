// Standart burs kataloğu ve burs değerlendirme kriterlerinin BAŞLANGIÇ değerleri.
// .NET'e `npm run katalog:aktar` ile aktarılır (Tohum/standart-burslar.json, burs-kriterleri.json).
// Kriterler ve puanlar ÖRNEKTİR: gerçek değerleri burs komisyonu belirler ve süper yönetici
// "Burs kriterleri" sayfasından, kod değişmeden günceller.
import type { BursKriteri, StandartBurs } from '@/domain/tipler';

export const STANDART_BURSLAR: StandartBurs[] = [
  { id: 'kyk-burs', kurum: 'Gençlik ve Spor Bakanlığı (KYK)', ad: 'KYK Bursu', karsiliksiz: true },
  { id: 'kyk-kredi', kurum: 'Gençlik ve Spor Bakanlığı (KYK)', ad: 'KYK Öğrenim Kredisi', karsiliksiz: false },
  { id: 'vgm', kurum: 'Vakıflar Genel Müdürlüğü', ad: 'Yükseköğrenim Bursu', karsiliksiz: true },
  { id: 'tubitak-2205', kurum: 'TÜBİTAK', ad: '2205 Lisans Burs Programı', karsiliksiz: true },
  { id: 'su-kismi-zamanli', kurum: 'Selçuk Üniversitesi (SKS)', ad: 'Kısmi Zamanlı Öğrenci Çalışması', karsiliksiz: true },
  { id: 'su-yemek', kurum: 'Selçuk Üniversitesi (SKS)', ad: 'Yemek Bursu', karsiliksiz: true },
  { id: 'belediye', kurum: 'Belediye', ad: 'Belediye Eğitim Yardımı', karsiliksiz: true },
];

export const VARSAYILAN_BURS_KRITERLERI: BursKriteri[] = [
  { id: 'gelir', ad: 'Kişi başına düşen aylık gelir', alan: 'kisi-basi-gelir', aktif: true, kademeler: [
    { etiket: '5.000 TL ve altı', enCok: 5000, puan: 30 },
    { etiket: '5.000 – 10.000 TL', enAz: 5000, enCok: 10000, puan: 22 },
    { etiket: '10.000 – 20.000 TL', enAz: 10000, enCok: 20000, puan: 12 },
    { etiket: '20.000 TL üzeri', enAz: 20000, puan: 0 },
  ] },
  { id: 'basari', ad: 'Akademik başarı (GANO)', alan: 'gano', aktif: true, kademeler: [
    { etiket: '3,50 ve üzeri', enAz: 3.5, puan: 20 },
    { etiket: '3,00 – 3,49', enAz: 3, enCok: 3.5, puan: 15 },
    { etiket: '2,50 – 2,99', enAz: 2.5, enCok: 3, puan: 10 },
    { etiket: '2,00 – 2,49', enAz: 2, enCok: 2.5, puan: 5 },
    { etiket: '2,00 altı', enCok: 2, puan: 0 },
  ] },
  { id: 'kardes', ad: 'Öğrenim gören kardeş sayısı', alan: 'okuyan-kardes', aktif: true, kademeler: [
    { etiket: '3 ve üzeri', enAz: 3, puan: 10 },
    { etiket: '2 kardeş', enAz: 2, enCok: 2, puan: 7 },
    { etiket: '1 kardeş', enAz: 1, enCok: 1, puan: 4 },
    { etiket: 'Yok', enCok: 0, puan: 0 },
  ] },
  { id: 'barinma', ad: 'Barınma', alan: 'barinma', aktif: true, kademeler: [
    { etiket: 'Öğrenci evi (kira)', deger: 'ev', puan: 10 },
    { etiket: 'Özel yurt', deger: 'ozel-yurt', puan: 8 },
    { etiket: 'KYK yurdu', deger: 'kyk-yurdu', puan: 6 },
    { etiket: 'Diğer', deger: 'diger', puan: 4 },
    { etiket: 'Aile yanı', deger: 'aile', puan: 0 },
  ] },
  { id: 'aile', ad: 'Aile durumu', alan: 'aile-durumu', aktif: true, kademeler: [
    { etiket: 'Anne ve baba vefat etmiş', deger: 'ikisi-vefat', puan: 10 },
    { etiket: 'Anne ya da baba vefat etmiş', deger: 'biri-vefat', puan: 7 },
    { etiket: 'Anne baba ayrı', deger: 'ayri', puan: 4 },
    { etiket: 'Anne baba birlikte', deger: 'birlikte', puan: 0 },
  ] },
  { id: 'sehit-gazi', ad: 'Şehit / gazi yakını', alan: 'sehit-gazi-yakini', aktif: true, kademeler: [
    { etiket: 'Evet', deger: 'evet', puan: 10 },
    { etiket: 'Hayır', deger: 'hayir', puan: 0 },
  ] },
  { id: 'engel', ad: 'Engel durumu', alan: 'engel', aktif: true, kademeler: [
    { etiket: 'Raporlu', deger: 'resmi', puan: 5 },
    { etiket: 'Beyan (raporsuz)', deger: 'beyan', puan: 3 },
    { etiket: 'Yok', deger: 'yok', puan: 0 },
  ] },
  { id: 'mevcut-burs', ad: 'Hâlen aldığı karşılıksız burs (aylık)', alan: 'mevcut-burs', aktif: true, kademeler: [
    { etiket: 'Burs almıyor', enCok: 0, puan: 5 },
    { etiket: '5.000 TL altı', enAz: 0, enCok: 5000, puan: 2 },
    { etiket: '5.000 TL ve üzeri', enAz: 5000, puan: 0 },
  ] },
];
