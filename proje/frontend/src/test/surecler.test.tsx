// Süreç senaryoları (arastirma/Surec Senaryolari.md, H bölümü): vekâlet, bölüm başkanı ve tarafsızlık
// (D9), ÇAP danışmanı yönlendirmesi, kaydı kapanan öğrenci, danışman değişince işlerin devri.
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { mockApi, mockOturumAc } from '@/services/adapters/mock';
import { aktifAdim } from '@/domain/form';
import type { BasvuruOlusturGirdisi } from '@/domain/tipler';
import { uygulamayiAc } from './yardimci';

const MERVE = '2024030147'; // Makine, danışmanı d3 (aynı zamanda Makine bölüm başkanı)
const ONUR = '2023040158'; // Mekatronik, danışmanı d4 (izinde, vekili d3)
const ZEYNEP = '2023010187'; // Bilgisayar (d1), ÇAP: Elektrik-Elektronik (d2)
const AHMET = '2023010112';
const ELIF = '2023010245';

const cakisanDers = (x: Partial<BasvuruOlusturGirdisi> = {}): BasvuruOlusturGirdisi => ({
  formId: 'cakisan-ders', ekler: [],
  degerler: { donem: '2026–2027 Güz', dersler: ['MAK301 Termodinamik', 'MAK305 Akışkanlar Mekaniği'], gerekce: 'İki dersin saatleri salı günü çakışıyor.' },
  ...x,
});
const danismanOl = (kimlik: string) => mockApi.giris({ rol: 'danisman', kimlik });

test('vekil danışman işleri yürütür ama görüşme notu ve danışman notuna erişemez', async () => {
  await danismanOl('d3');
  const oturum = await mockApi.oturum();
  expect(oturum?.gorevler?.vekaletler.map((v) => v.asilId)).toEqual(['d4']);
  expect(oturum?.gorevler?.bolumBaskani).toBe(true);
  const onur = (await mockApi.danismanOgrencileri()).find((o) => o.no === ONUR);
  expect(onur?.iliski).toBe('vekil');
  expect(onur?.danismanNotu).toBeUndefined();
  await expect(mockApi.danismanNotuKaydet(ONUR, 'Not')).rejects.toMatchObject({ durum: 403 });
  await expect(mockApi.gorusmeEkle({ ogrenciNo: ONUR, kanal: 'yuz-yuze', kategoriId: 'akademik', not: 'Görüşüldü, plan yapıldı.' })).rejects.toMatchObject({ durum: 403 });

  // Öğrenci tarafında vekil bilgisi oturumda gelir
  mockOturumAc('ogrenci', ONUR);
  expect((await mockApi.oturum())?.vekilDanisman?.id).toBe('d3');
});

test('bölüm başkanı kendi onayladığı dilekçenin bölüm adımına bakamaz (D9); adım yöneticiye düşer', async () => {
  mockOturumAc('ogrenci', MERVE);
  const b = await mockApi.basvuruOlustur(cakisanDers());
  await danismanOl('d3');
  expect((await mockApi.basvuruGetir(b.no)).kararSifati).toBe('danisman');
  const sonra = await mockApi.basvuruKarar(b.no, { karar: 'onayla', not: '' });
  expect(aktifAdim(sonra)?.ad).toBe('Bölüm Başkanlığı');
  expect(sonra.kararYetkim).toBe(false);
  await expect(mockApi.basvuruKarar(b.no, { karar: 'onayla', not: '' })).rejects.toMatchObject({ durum: 403 });

  mockOturumAc('yonetici');
  const yonetici = await mockApi.basvuruGetir(b.no);
  expect(yonetici.kararSifati).toBe('birim-adina');
  const son = await mockApi.basvuruKarar(b.no, { karar: 'onayla', not: '' });
  expect(son.durum).toBe('onaylandi');
});

test('başka danışmanın onayladığı dilekçe bölüm başkanının "Bölüm onayları" listesine düşer', async () => {
  mockOturumAc('yonetici');
  await mockApi.danismanAta({ ogrenciNolar: [MERVE], hocaId: 'd5', aciklama: 'Yük dengeleme' });
  mockOturumAc('ogrenci', MERVE);
  const b = await mockApi.basvuruOlustur(cakisanDers());
  await danismanOl('d5');
  await mockApi.basvuruKarar(b.no, { karar: 'onayla', not: 'Uygun.' });

  await danismanOl('d3');
  const liste = await mockApi.basvuruListele({ durum: 'onayimda' });
  expect(liste.find((x) => x.no === b.no)?.kararSifati).toBe('bolum-baskani');
  const son = await mockApi.basvuruKarar(b.no, { karar: 'onayla', not: '' });
  expect(son.durum).toBe('onaylandi');
  expect(son.adimlar.at(-1)?.karar?.yazar).toMatch(/Bölüm Başkanlığı/);

  uygulamayiAc('/bolum-onaylari');
  expect(await screen.findByRole('heading', { name: 'Bölüm onayları' })).toBeInTheDocument();
});

test('bölüm başkanı bölümünün bütün öğrencilerini ve danışmanlarını görür; başkası göremez', async () => {
  // Merve'yi başka bölümden bir danışmana ver: başkanın danışanı değil ama bölümünün öğrencisi.
  mockOturumAc('yonetici');
  await mockApi.danismanAta({ ogrenciNolar: [MERVE], hocaId: 'd5', aciklama: 'Yük dengeleme' });
  await danismanOl('d3');
  expect((await mockApi.danismanOgrencileri()).some((o) => o.no === MERVE)).toBe(false);
  const liste = await mockApi.bolumOgrencileri();
  expect(liste.every((o) => o.bolum === 'Makine Mühendisliği')).toBe(true);
  const merve = liste.find((o) => o.no === MERVE);
  expect(merve?.danismanId).toBe('d5');
  expect(merve?.danismanAd).toBeTruthy();
  // Yalnız kimlik ve danışman: akademik durum ve iletişim bilgisi dönmez.
  expect(merve).not.toHaveProperty('gano');
  expect(merve).not.toHaveProperty('eposta');

  await danismanOl('d1');
  await expect(mockApi.bolumOgrencileri()).rejects.toMatchObject({ durum: 403 });
  mockOturumAc('yonetici');
  await expect(mockApi.bolumOgrencileri()).rejects.toMatchObject({ durum: 403 });
  mockOturumAc('ogrenci', MERVE);
  await expect(mockApi.bolumOgrencileri()).rejects.toMatchObject({ durum: 403 });
});

test('ÇAP programıyla ilgili dilekçe o programın danışmanına gider', async () => {
  mockOturumAc('ogrenci', ZEYNEP);
  await expect(mockApi.basvuruOlustur(cakisanDers({ program: 'Makine Mühendisliği' }))).rejects.toMatchObject({ durum: 400 });
  const b = await mockApi.basvuruOlustur(cakisanDers({ program: 'Elektrik-Elektronik Mühendisliği' }));
  expect(b.danismanId).toBe('d2');

  await danismanOl('d2');
  expect((await mockApi.danismanOgrencileri()).find((o) => o.no === ZEYNEP)?.iliski).toBe('cap');
  expect((await mockApi.basvuruGetir(b.no)).kararYetkim).toBe(true);
  await danismanOl('d1');
  expect((await mockApi.basvuruGetir(b.no)).kararYetkim).toBe(false);
});

test('kaydı kapanan öğrencinin açık işleri kapanır, danışman listesinden çıkar, yeni başvuru veremez', async () => {
  mockOturumAc('ogrenci', AHMET);
  const acik = (await mockApi.basvuruListele()).filter((b) => b.durum === 'onayda' || b.durum === 'duzeltme');
  expect(acik.length).toBeGreaterThan(0);

  mockOturumAc('yonetici');
  await expect(mockApi.ogrenciStatusuGuncelle(AHMET, { statu: 'mezun', aciklama: '' })).rejects.toMatchObject({ durum: 400 });
  await mockApi.ogrenciStatusuGuncelle(AHMET, { statu: 'mezun', aciklama: 'Mezuniyet kararı 2026/12' });

  mockOturumAc('ogrenci', AHMET);
  const sonra = await mockApi.basvuruListele();
  for (const b of acik) expect(sonra.find((x) => x.no === b.no)?.durum).toBe('geri-cekildi');
  await expect(mockApi.basvuruOlustur(cakisanDers())).rejects.toMatchObject({ durum: 403 });

  await danismanOl('d1');
  expect((await mockApi.danismanOgrencileri()).some((o) => o.no === AHMET)).toBe(false);
});

test('danışman değişince açık dilekçeler yeni danışmana geçer, eski danışmanla alınan randevular iptal olur', async () => {
  mockOturumAc('ogrenci', ELIF);
  const gelecek = (await mockApi.randevuListele({ kapsam: 'benim' })).filter((r) => r.durum !== 'iptal' && +new Date(r.bas) > Date.now());
  expect(gelecek.length).toBeGreaterThan(0);
  const b = await mockApi.basvuruOlustur(cakisanDers());

  mockOturumAc('yonetici');
  await mockApi.danismanAta({ ogrenciNolar: [ELIF], hocaId: 'd2', aciklama: 'Danışman yurt dışı görevine gitti' });

  mockOturumAc('ogrenci', ELIF);
  const randevular = await mockApi.randevuListele({ kapsam: 'benim' });
  // İptal edilen randevular listede görünmez
  for (const r of gelecek) expect(randevular.some((x) => x.id === r.id)).toBe(false);
  const bildirim = (await mockApi.bildirimler()).find((x) => x.baslik === 'Danışmanın değişti');
  expect(bildirim?.metin).toMatch(/randevun iptal edildi/);

  await danismanOl('d2');
  const devralinan = await mockApi.basvuruGetir(b.no);
  expect(devralinan.danismanId).toBe('d2');
  expect(devralinan.kararYetkim).toBe(true);
  await danismanOl('d1');
  await expect(mockApi.basvuruGetir(b.no)).rejects.toMatchObject({ durum: 404 });
});

test('yönetici öğrenci çekmecesinden statü değiştirir', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const user = userEvent.setup();
  uygulamayiAc('/danisman-atama', { rol: 'yonetici' });
  await user.click(await screen.findByRole('button', { name: 'Elif Kaya ayrıntıları' }));
  await user.selectOptions(await screen.findByLabelText('Yeni statü'), 'degisimde');
  await user.type(screen.getByLabelText('Gerekçe / karar bilgisi'), 'Erasmus 2026 Güz');
  await user.click(screen.getByRole('button', { name: 'Statüyü kaydet' }));
  expect(await screen.findByText('Statü güncellendi: Değişimde')).toBeInTheDocument();
  mockOturumAc('yonetici');
  expect((await mockApi.yonetimOgrencileri()).find((o) => o.no === ELIF)?.statu).toBe('degisimde');
});
