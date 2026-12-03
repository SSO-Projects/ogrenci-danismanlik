// Öğrencinin beyan bilgileri, burs kayıtları, değiştirilebilir burs puanlaması, danışmanın özellik
// süzgeci ve danışman değişince notların devri. .NET karşılığı: BursTestleri.cs.
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { mockApi, mockOturumAc } from '@/services/adapters/mock';
import { VARSAYILAN_BURS_KRITERLERI } from '@/data/burs';
import { bursKriterleriHatasi, bursPuaniHesapla } from '@/domain/burs';
import { ozellikUyuyor } from '@/domain/ogrenciSuzgeci';
import { uygulamayiAc } from './yardimci';

const AHMET = '2023010112';
const ZEYNEP = '2023010187';
const CANAN = '2023010305';
const ONUR = '2023040158'; // danışmanı d4 izinde, vekili d3
const danismanOl = (kimlik: string) => mockApi.giris({ rol: 'danisman', kimlik });
const adlar = (tablo: HTMLElement) => within(tablo).getAllByRole('row').slice(1).map((r) => r.querySelector('.tablo__ana')!.textContent);

test('burs puanı: her etkin kriterde ilk eşleşen kademe toplanır, 100 üzerinden oranlanır', () => {
  const p = bursPuaniHesapla(VARSAYILAN_BURS_KRITERLERI, { haneGeliri: 42000, haneKisi: 4, okuyanKardes: 1, barinma: 'aile', aileDurumu: 'birlikte', sehitGaziYakini: false, engel: 'yok' }, [], 2.84);
  // gelir 10.500 → 12, GANO 2,84 → 10, 1 kardeş → 4, burs almıyor → 5
  expect(p).toMatchObject({ toplam: 31, tavan: 100, puan: 31, eksik: [] });
  // Bilgi girilmemiş kriter puan almaz ve eksik olarak bildirilir; sınır değeri ilk kademeye düşer.
  const bos = bursPuaniHesapla(VARSAYILAN_BURS_KRITERLERI, {}, undefined, 3.5);
  expect(bos.toplam).toBe(25); // GANO 3,50 → 20, burs almıyor → 5
  expect(bos.eksik).toContain('Kişi başına düşen aylık gelir');
  // Kapalı kriter tavana da toplama da girmez.
  const yalnizGano = VARSAYILAN_BURS_KRITERLERI.map((k) => ({ ...k, aktif: k.id === 'basari' }));
  expect(bursPuaniHesapla(yalnizGano, {}, [], 3.6)).toMatchObject({ toplam: 20, tavan: 20, puan: 100 });
});

test('burs kriterleri doğrulanır: etkin kriter, geçerli seçenek ve tutarlı sınır şart', () => {
  expect(bursKriterleriHatasi(VARSAYILAN_BURS_KRITERLERI)).toBeNull();
  expect(bursKriterleriHatasi(VARSAYILAN_BURS_KRITERLERI.map((k) => ({ ...k, aktif: false })))).toMatch(/etkin/);
  expect(bursKriterleriHatasi([{ id: 'x', ad: 'Barınma', alan: 'barinma', aktif: true, kademeler: [{ etiket: 'Uydu', deger: 'uydu', puan: 5 }] }])).toMatch(/geçersiz seçenek/);
  expect(bursKriterleriHatasi([{ id: 'x', ad: 'GANO', alan: 'gano', aktif: true, kademeler: [{ etiket: 'Ters', enAz: 3, enCok: 2, puan: 5 }] }])).toMatch(/alt sınır/);
});

test('öğrenci bilgilerini ve burslarını kendisi girer; özel nitelikli alanlar açık rıza ister', async () => {
  mockOturumAc('ogrenci', '2023010284'); // Emre: hiç bilgi girmemiş
  expect(await mockApi.bilgilerim()).toEqual({ profil: {}, burslar: [] });
  await expect(mockApi.profilKaydet({ dogumYeri: 'Ankara', kanGrubu: 'AB Rh+' })).rejects.toMatchObject({ durum: 400 });
  await expect(mockApi.profilKaydet({ dogumYeri: 'Atlantis' })).rejects.toMatchObject({ durum: 400 });
  const kayit = await mockApi.profilKaydet({ dogumYeri: 'Ankara', aileIli: 'Ankara', kanGrubu: 'AB Rh+', haneGeliri: 12000, haneKisi: 4, riza: true });
  expect(kayit.profil).toMatchObject({ dogumYeri: 'Ankara', kanGrubu: 'AB Rh+' });
  expect(kayit.profil.rizaZamani).toBeTruthy();

  // Standart burs katalogdan gelir (adı ve türü öğrenci değiştiremez); diğerini öğrenci yazar.
  await expect(mockApi.burslarKaydet([{ standartId: 'yok-boyle', aylikTutar: 100 }])).rejects.toMatchObject({ durum: 400 });
  await expect(mockApi.burslarKaydet([{ standartId: 'kyk-burs', aylikTutar: 3000 }, { standartId: 'kyk-burs', aylikTutar: 3000 }])).rejects.toMatchObject({ durum: 400 });
  const { burslar } = await mockApi.burslarKaydet([{ standartId: 'kyk-kredi', aylikTutar: 3000, karsiliksiz: true }, { kurum: 'Konya Sanayi Odası', ad: 'Mühendislik Bursu', aylikTutar: 1500 }]);
  expect(burslar[0]).toMatchObject({ ad: 'KYK Öğrenim Kredisi', karsiliksiz: false, aylikTutar: 3000 });
  expect(burslar[1]).toMatchObject({ kurum: 'Konya Sanayi Odası', karsiliksiz: true });
  expect(burslar[1]).not.toHaveProperty('standartId');

  // Danışmanı görür ve burs puanı hesaplanır; başka roller bu uçları kullanamaz.
  await danismanOl('d1');
  const emre = (await mockApi.danismanOgrencileri()).find((o) => o.no === '2023010284')!;
  expect(emre.profil?.dogumYeri).toBe('Ankara');
  expect(emre.burslar).toHaveLength(2);
  expect(emre.bursPuani?.puan).toBeGreaterThan(0);
  await expect(mockApi.bilgilerim()).rejects.toMatchObject({ durum: 403 });
  await expect(mockApi.profilKaydet({ dogumYeri: 'Konya' })).rejects.toMatchObject({ durum: 403 });
});

test('beyan bilgileri yalnızca danışmana açılır: vekil, bölüm başkanı ve yönetici göremez', async () => {
  mockOturumAc('ogrenci', ONUR);
  await mockApi.profilKaydet({ dogumYeri: 'Konya', kanGrubu: '0 Rh+', riza: true });
  await danismanOl('d3'); // Onur'a vekâleten bakıyor, aynı zamanda bölüm başkanı
  const onur = (await mockApi.danismanOgrencileri()).find((o) => o.no === ONUR)!;
  expect(onur.iliski).toBe('vekil');
  expect(onur).not.toHaveProperty('profil');
  expect(onur).not.toHaveProperty('burslar');
  expect(onur).not.toHaveProperty('bursPuani');
  for (const o of await mockApi.bolumOgrencileri()) expect(o).not.toHaveProperty('profil');
  mockOturumAc('yonetici');
  for (const o of await mockApi.yonetimOgrencileri()) { expect(o).not.toHaveProperty('profil'); expect(o).not.toHaveProperty('burslar'); }
});

test('burs kriterlerini yalnızca süper yönetici değiştirir; puanlar yeni kurala göre hesaplanır', async () => {
  await danismanOl('d1');
  const once = (await mockApi.danismanOgrencileri()).find((o) => o.no === CANAN)!;
  expect(once.bursPuani?.puan).toBe(80);
  const { kriterler } = await mockApi.bursKriterleri();
  await expect(mockApi.bursKriterleriKaydet(kriterler)).rejects.toMatchObject({ durum: 403 });

  mockOturumAc('yonetici');
  await expect(mockApi.bursKriterleriKaydet(kriterler.map((k) => ({ ...k, aktif: false })))).rejects.toMatchObject({ durum: 400 });
  // Şehit/gazi yakınlığı 10 → 40 puan, barınma kriteri kapatılır.
  const yeni = kriterler.map((k) => k.id === 'sehit-gazi' ? { ...k, kademeler: k.kademeler.map((x) => (x.deger === 'evet' ? { ...x, puan: 40 } : x)) } : k.id === 'barinma' ? { ...k, aktif: false } : k);
  const kayit = await mockApi.bursKriterleriKaydet(yeni);
  expect(kayit.guncelleyen).toBe('Sistem Yöneticisi');

  await danismanOl('d1');
  const sonra = (await mockApi.danismanOgrencileri()).find((o) => o.no === CANAN)!;
  expect(sonra.bursPuani).toMatchObject({ toplam: 104, tavan: 120, puan: 87 }); // 80 - 6 (barınma) + 30
});

test('danışman değişince notlar yeni danışmana geçer ve yazanın adıyla kalır', async () => {
  await danismanOl('d1');
  await mockApi.danismanNotuKaydet(AHMET, 'Sabah derslerine yetişemiyor; programı öğleden sonraya alındı.');
  mockOturumAc('yonetici');
  await mockApi.danismanAta({ ogrenciNolar: [AHMET], hocaId: 'd2', aciklama: 'Danışman değişikliği talebi' });

  await danismanOl('d2');
  const ahmet = (await mockApi.danismanOgrencileri()).find((o) => o.no === AHMET)!;
  expect(ahmet.danismanNotu).toMatchObject({ metin: 'Sabah derslerine yetişemiyor; programı öğleden sonraya alındı.', yazan: 'Dr. Öğr. Üyesi Murat Demir' });
  const gorusmeler = await mockApi.gorusmeListele({ ogrenciNo: AHMET });
  expect(gorusmeler.length).toBeGreaterThan(0);
  expect(gorusmeler.every((g) => g.yazan === 'Dr. Öğr. Üyesi Murat Demir')).toBe(true);

  // Yeni danışman kendi notunu yazınca eskisi silinmez, yazarının adıyla saklanır.
  const yeni = await mockApi.danismanNotuKaydet(AHMET, 'İlk görüşme yapıldı.');
  expect(yeni).toMatchObject({ metin: 'İlk görüşme yapıldı.', yazan: 'Doç. Dr. Ayşe Yıldız' });
  expect(yeni?.oncekiler).toEqual([expect.objectContaining({ yazan: 'Dr. Öğr. Üyesi Murat Demir', metin: 'Sabah derslerine yetişemiyor; programı öğleden sonraya alındı.' })]);
  const bos = await mockApi.danismanNotuKaydet(AHMET, '');
  expect(bos?.oncekiler).toHaveLength(1); // kendi notunu silse de öncekinin notu durur

  await danismanOl('d1');
  expect((await mockApi.danismanOgrencileri()).some((o) => o.no === AHMET)).toBe(false);
  await expect(mockApi.danismanNotuKaydet(AHMET, 'x')).rejects.toMatchObject({ durum: 404 });
});

test('özellik süzgeci: bilgi girmemiş öğrenci eşleşmez', async () => {
  await danismanOl('d1');
  const liste = await mockApi.danismanOgrencileri();
  const uyan = (s: Parameters<typeof ozellikUyuyor>[1]) => liste.filter((o) => ozellikUyuyor(o, s)).map((o) => o.no).sort();
  expect(uyan({ kanGrubu: 'AB Rh+' })).toEqual([ZEYNEP, '2023010270']);
  expect(uyan({ dogumYeri: 'Ankara' })).toEqual([AHMET, '2023010221']);
  expect(uyan({ aileIli: 'Ankara' })).toEqual([AHMET, ZEYNEP]);
  expect(uyan({ engel: 'var' })).toEqual(['2023010203', '2023010256']);
  expect(uyan({ engel: 'beyan' })).toEqual(['2023010256']);
  expect(uyan({ burs: 'alan' })).toHaveLength(5);
  expect(uyan({ burs: 'almayan' })).toHaveLength(5);
  expect(uyan({ ganoEnAz: 3.5 })).toEqual([CANAN]);
  expect(uyan({ sehitGazi: 'hayir' })).not.toContain('2023010221'); // Ayşe bu bilgiyi girmedi
  expect(uyan({ sehitGazi: 'evet', bursPuaniEnAz: 70 })).toEqual([CANAN]);
});

test('öğrencilerim: özellik süzgeci listeyi daraltır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrencilerim', { rol: 'danisman' });
  const tablo = await screen.findByRole('table');
  expect(adlar(tablo)).toHaveLength(10);
  await k.click(screen.getByRole('button', { name: /Özellik süzgeci/ }));
  const panel = screen.getByRole('group', { name: 'Özellik süzgeci' });
  await k.selectOptions(within(panel).getByLabelText(/Şehit \/ gazi yakını/), 'evet');
  await waitFor(() => expect(adlar(screen.getByRole('table')).sort()).toEqual(['Canan Polat', 'Zeynep Arslan']));
  await k.type(within(panel).getByLabelText(/Burs puanı en az/), '70');
  await waitFor(() => expect(adlar(screen.getByRole('table'))).toEqual(['Canan Polat']));
  expect(within(panel).getByText('1 öğrenci')).toBeInTheDocument();
  await k.click(within(panel).getByRole('button', { name: 'Süzgeci temizle' }));
  await waitFor(() => expect(adlar(screen.getByRole('table'))).toHaveLength(10));
});

test('öğrenci bilgilerini sayfadan kaydeder; danışman profilde görür', async () => {
  const k = userEvent.setup();
  mockOturumAc('ogrenci', '2023010284');
  const { unmount } = uygulamayiAc('/bilgilerim');
  await k.selectOptions(await screen.findByLabelText('Doğum yeri'), 'Ankara');
  await k.selectOptions(screen.getByLabelText('Engel durumu'), 'beyan');
  await k.click(screen.getByRole('button', { name: 'Bilgileri kaydet' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/açık rızanla/);
  await k.click(screen.getByRole('checkbox', { name: /açık rıza veriyorum/ }));
  await k.click(screen.getByRole('button', { name: 'Bilgileri kaydet' }));
  await waitFor(async () => expect((await mockApi.bilgilerim()).profil.engel).toBe('beyan'));

  await k.click(screen.getByRole('button', { name: /Burs ekle/ }));
  await k.type(screen.getByLabelText('Aylık tutar (TL)'), '3000');
  await k.click(screen.getByRole('button', { name: 'Bursları kaydet' }));
  await waitFor(async () => expect((await mockApi.bilgilerim()).burslar).toEqual([expect.objectContaining({ ad: 'KYK Bursu', aylikTutar: 3000 })]));
  unmount();

  uygulamayiAc('/ogrenci/2023010284/bilgiler', { rol: 'danisman' });
  expect(await screen.findByText('Var (raporsuz, beyan)')).toBeInTheDocument();
  expect(screen.getByText('KYK Bursu')).toBeInTheDocument();
  expect(screen.getByText(/Burs puanı \d+\/100/)).toBeInTheDocument();
});
