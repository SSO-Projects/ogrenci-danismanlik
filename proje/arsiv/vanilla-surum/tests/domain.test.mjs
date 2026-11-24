// Saf iş kuralı testleri — tarayıcı gerekmez: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { KATEGORILER } from '../src/data/kategoriler.js';
import { yonlendir } from '../src/domain/yonlendirme.js';
import { slaBitisHesapla, slaDurumu, oncelikOner, talepNoUret } from '../src/domain/talep.js';
import { riskHesapla } from '../src/domain/risk.js';
import { slotlariUret } from '../src/domain/randevu.js';
import { normallestir } from '../src/core/metin.js';

const ilk = (metin) => yonlendir(metin, KATEGORILER).sonuclar[0]?.kategori.id;

test('Türkçe normalleştirme büyük İ ve aksanları düzler', () => {
  assert.equal(normallestir('NOT İTİRAZI, Öğrenci Şikâyeti!'), 'not itirazi ogrenci sikayeti');
});

test('yönlendirme doğal cümleleri doğru kategoriye eşler', () => {
  assert.equal(ilk('Ders kaydında kontenjan doldu'), 'ders-kaydi');
  assert.equal(ilk('Fizik final notuma itiraz etmek istiyorum'), 'not-itiraz');
  assert.equal(ilk('Staj için SGK girişi nasıl yapılıyor'), 'staj');
  assert.equal(ilk('OBS şifremi unuttum'), 'teknik');
  assert.equal(ilk('Sınav kaygısı yaşıyorum, uyuyamıyorum'), 'psikolojik');
  assert.equal(ilk('KYK bursum yatmadı'), 'burs');
  assert.equal(ilk('yurtta kalacak yer bulamadım'), 'barinma');
  assert.equal(ilk('transkript lazım'), 'belge');
});

test('acil ifadeler acil bayrağını kaldırır ve PDR öne çıkar', () => {
  const s = yonlendir('artık yaşamak istemiyorum', KATEGORILER);
  assert.equal(s.acil, true);
  assert.equal(s.sonuclar[0].kategori.id, 'psikolojik');
  assert.equal(oncelikOner(s), 'acil');
});

test('süre baskısı yüksek öncelik önerir', () => {
  assert.equal(oncelikOner(yonlendir('itiraz için bugün son gün', KATEGORILER)), 'yuksek');
  assert.equal(oncelikOner(yonlendir('ders seçimi hakkında soru', KATEGORILER)), 'normal');
});

test('boş ve anlamsız metin sonuç döndürmez', () => {
  assert.deepEqual(yonlendir('', KATEGORILER).sonuclar, []);
  assert.deepEqual(yonlendir('qwxz', KATEGORILER).sonuclar, []);
});

test('SLA hafta sonunu atlar', () => {
  const cuma = new Date('2026-09-25T10:00:00'); // Cuma
  const bitis = slaBitisHesapla(cuma, 2, 'normal');
  assert.equal(bitis.getDay(), 2); // Salı
  assert.equal(slaBitisHesapla(cuma, 2, 'acil').getTime() - cuma.getTime(), 4 * 3600e3);
});

test('SLA durumu gecikmeyi işaretler', () => {
  const t = { durum: 'alindi', slaBitis: new Date(Date.now() - 3600e3).toISOString() };
  assert.equal(slaDurumu(t).gecikti, true);
  assert.equal(slaDurumu({ ...t, durum: 'cozuldu' }).gecikti, false);
});

test('talep numarası biçimi', () => {
  assert.equal(talepNoUret(7, 2026), 'DNS-2026-00007');
});

test('risk puanı', () => {
  assert.equal(riskHesapla({ gano: 1.8, basarisizDers: 3, devamsizlikUyari: 2, sonGorusmeGun: 120, acikTalep: 0 }).duzey, 'yuksek');
  assert.equal(riskHesapla({ gano: 3.4, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 10, acikTalep: 0 }).duzey, 'dusuk');
});

test('randevu slotları yalnızca ofis saatlerinde ve dolu olanlar işaretli', () => {
  const pzt = new Date('2030-01-07T00:00:00'); // Pazartesi, gelecekte
  const gunler = slotlariUret({ ofisSaatleri: [{ gun: 1, bas: '10:00', bit: '11:00' }], baslangic: pzt, gunSayisi: 5 });
  assert.equal(gunler.length, 5);
  assert.equal(gunler[0].slotlar.length, 3);
  assert.equal(gunler[1].slotlar.length, 0);
  const dolu = new Set([gunler[0].slotlar[1].bas]);
  const tekrar = slotlariUret({ ofisSaatleri: [{ gun: 1, bas: '10:00', bit: '11:00' }], baslangic: pzt, gunSayisi: 1, dolu });
  assert.deepEqual(tekrar[0].slotlar.map((x) => x.dolu), [false, true, false]);
});
