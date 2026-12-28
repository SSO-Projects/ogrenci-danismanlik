// Süper yönetici: öğretim elemanı kaydı, danışman ataması ve bunların danışman/öğrenci tarafına yansıması.
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { mockApi, mockOturumAc } from '@/services/adapters/mock';
import { hocaDogrula } from '@/domain/yonetim';
import { AKADEMIK_BIRIMLER, PILOT_BIRIM_ID } from '@/data/akademikBirimler';
import type { HocaGirdisi } from '@/domain/tipler';
import { uygulamayiAc } from './yardimci';

const yeniHoca = (x: Partial<HocaGirdisi> = {}): HocaGirdisi => ({
  unvan: 'Doç. Dr.', ad: 'Leyla', soyad: 'Karaca', eposta: 'leyla.karaca@selcuk.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'bilgisayar',
  ofis: 'Teknoloji Fakültesi B Blok, Oda 301', ofisSaatleri: [{ gun: 2, bas: '10:00', bit: '12:00' }], danismanlik: true, bolumBaskani: false, ...x,
});

test('akademik birim kataloğu selcuk.edu.tr listesini ve pilot fakülteyi içerir', () => {
  const say = (tur: string) => AKADEMIK_BIRIMLER.filter((b) => b.tur === tur).length;
  expect([say('fakulte'), say('enstitu'), say('yuksekokul'), say('myo'), say('konservatuvar')]).toEqual([24, 7, 5, 22, 1]);
  const pilot = AKADEMIK_BIRIMLER.filter((b) => b.aktif);
  expect(pilot.map((b) => b.ad)).toEqual(['Teknoloji Fakültesi']);
  expect(pilot[0]!.bolumler).toHaveLength(5);
  expect(new Set(AKADEMIK_BIRIMLER.map((b) => b.id)).size).toBe(AKADEMIK_BIRIMLER.length);
});

test('hoca doğrulaması: kurumsal e-posta, pilot dışı birim, çakışan ofis saati', () => {
  expect(hocaDogrula(yeniHoca(), AKADEMIK_BIRIMLER)).toEqual({});
  expect(hocaDogrula(yeniHoca({ eposta: 'leyla@gmail.com' }), AKADEMIK_BIRIMLER).eposta).toMatch(/Kurumsal/);
  expect(hocaDogrula(yeniHoca(), AKADEMIK_BIRIMLER, ['LEYLA.KARACA@selcuk.edu.tr']).eposta).toMatch(/zaten var/);
  expect(hocaDogrula(yeniHoca({ birimId: 'tip', bolumId: '' }), AKADEMIK_BIRIMLER).birimId).toMatch(/henüz sisteme alınmadı/);
  expect(hocaDogrula(yeniHoca({ ofisSaatleri: [] }), AKADEMIK_BIRIMLER).ofisSaatleri).toMatch(/en az bir ofis saati/);
  expect(hocaDogrula(yeniHoca({ ofisSaatleri: [] , danismanlik: false }), AKADEMIK_BIRIMLER)).toEqual({});
  expect(hocaDogrula(yeniHoca({ ofisSaatleri: [{ gun: 1, bas: '10:00', bit: '12:00' }, { gun: 1, bas: '11:00', bit: '13:00' }] }), AKADEMIK_BIRIMLER).ofisSaatleri).toMatch(/çakışıyor/);
});

test('yönetim uçları yalnızca süper yöneticiye açık; yönetici öğrenci verisi görmez', async () => {
  mockOturumAc('danisman');
  await expect(mockApi.hocaEkle(yeniHoca())).rejects.toMatchObject({ durum: 403 });
  await expect(mockApi.danismanAta({ ogrenciNolar: ['2023010245'], hocaId: 'd2', aciklama: 'Yük dengeleme' })).rejects.toMatchObject({ durum: 403 });
  await expect(mockApi.atamaGecmisi()).rejects.toMatchObject({ durum: 403 });
  mockOturumAc('yonetici');
  await expect(mockApi.talepListele({ kapsam: 'danisman' })).rejects.toMatchObject({ durum: 403 });
  // Yönetici öğrenci başvurularından yalnızca danışman değişikliği taleplerini görür
  expect((await mockApi.basvuruListele()).map((b) => b.formId)).toEqual(['danisman-degisikligi']);
});

test('yeni hoca kaydedilir, öğrenci atanır; yeni danışman öğrenciyi görür, eskisi görmez', async () => {
  mockOturumAc('yonetici');
  const h = await mockApi.hocaEkle(yeniHoca());
  expect(h.aktif).toBe(true);
  await expect(mockApi.hocaEkle(yeniHoca())).rejects.toMatchObject({ durum: 400 }); // aynı e-posta
  expect((await mockApi.girisSecenekleri()).danismanlar.find((d) => d.id === h.id)?.danisanSayisi).toBe(0);

  await expect(mockApi.danismanAta({ ogrenciNolar: ['2023010245'], hocaId: h.id, aciklama: '' })).rejects.toMatchObject({ durum: 400 }); // gerekçe zorunlu
  expect(await mockApi.danismanAta({ ogrenciNolar: ['2023010245'], hocaId: h.id, aciklama: 'Yük dengeleme' })).toEqual({ guncellenen: 1 });
  // Danışanı olan hoca pasife alınamaz
  await expect(mockApi.hocaGuncelle(h.id, { ...yeniHoca(), aktif: false })).rejects.toMatchObject({ durum: 400 });

  await mockApi.giris({ rol: 'danisman', kimlik: h.id });
  expect((await mockApi.danismanOgrencileri()).map((o) => o.no)).toEqual(['2023010245']);
  expect((await mockApi.basvuruListele()).every((b) => b.ogrenci.no === '2023010245')).toBe(true);

  await mockApi.giris({ rol: 'danisman', kimlik: 'd1' });
  expect((await mockApi.danismanOgrencileri()).map((o) => o.no)).not.toContain('2023010245');

  // Öğrenci tarafı: danışmanı ve randevu ofis saatleri yeni hocadan gelir
  await mockApi.giris({ rol: 'ogrenci', kimlik: '2023010245' });
  expect((await mockApi.oturum())?.danisman?.ad).toBe('Doç. Dr. Leyla Karaca');
  expect((await mockApi.randevuSlotlari()).danisman.id).toBe(h.id);
});

test('pasif ya da danışmanlık yapmayan hoca danışman olarak giriş yapamaz', async () => {
  // d6 seed: danışmanlık yapmıyor
  await expect(mockApi.giris({ rol: 'danisman', kimlik: 'd6' })).rejects.toMatchObject({ durum: 401 });
  expect((await mockApi.girisSecenekleri()).danismanlar.map((d) => d.id)).not.toContain('d6');
});

test('yönetici giriş ekranından girer, formla hoca kaydeder ve listede görür', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { girisYok: true });
  await k.click(await screen.findByRole('tab', { name: /Yönetici/ }));
  await k.click(await screen.findByRole('button', { name: /Sistem Yöneticisi/ }));
  expect(await screen.findByRole('heading', { name: 'Genel bakış' })).toBeInTheDocument();
  expect(await screen.findByText('Bilgisayar Mühendisliği')).toBeInTheDocument();

  await k.click(screen.getByRole('link', { name: 'Öğretim elemanları' }));
  await k.click(await screen.findByRole('button', { name: /Yeni öğretim elemanı/ }));
  const pencere = await screen.findByRole('dialog', { name: 'Yeni öğretim elemanı' });
  // Boş gönderim: alan hataları ve ilk hatalı alana odak
  await k.click(within(pencere).getByRole('button', { name: /Öğretim elemanını kaydet/ }));
  expect(within(pencere).getByText('Adı yaz.')).toBeInTheDocument();
  expect(within(pencere).getByLabelText('Ad')).toHaveFocus();

  await k.type(within(pencere).getByLabelText('Ad'), 'Leyla');
  await k.type(within(pencere).getByLabelText('Soyad'), 'Karaca');
  await k.type(within(pencere).getByLabelText('Kurumsal e-posta'), 'leyla.karaca@selcuk.edu.tr');
  await k.selectOptions(within(pencere).getByLabelText('Bölüm'), 'Mekatronik Mühendisliği');
  await k.type(within(pencere).getByLabelText('Ofis'), 'Teknoloji Fakültesi B Blok, Oda 301');
  await k.click(within(pencere).getByRole('button', { name: /Öğretim elemanını kaydet/ }));

  await waitFor(() => expect(screen.getByText('Dr. Öğr. Üyesi Leyla Karaca')).toBeInTheDocument());
  const satir = screen.getByText('Dr. Öğr. Üyesi Leyla Karaca').closest('tr')!;
  expect(within(satir).getByText('Mekatronik Mühendisliği')).toBeInTheDocument();
});

test('danışman ataması ekranında öğrenci seçilip başka danışmana aktarılır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/danisman-atama', { rol: 'yonetici' });
  await k.click(await screen.findByRole('checkbox', { name: 'Onur Bulut seç' }));
  await k.selectOptions(screen.getByLabelText('Atanacak danışman'), 'd1');
  expect(screen.getByText(/bölümü danışmandan farklı/)).toBeInTheDocument();
  // Gerekçe yazılmadan atanamaz
  expect(screen.getByRole('button', { name: /Danışman olarak ata/ })).toBeDisabled();
  await k.type(screen.getByLabelText('Atama gerekçesi'), 'Bölüm danışmanı izinde');
  await k.click(screen.getByRole('button', { name: /Danışman olarak ata/ }));
  await waitFor(() => {
    const satir = screen.getAllByText('Onur Bulut')[0]!.closest('tr')!;
    expect(within(satir).getByText('Dr. Öğr. Üyesi Murat Demir')).toBeInTheDocument();
    expect(within(satir).getByText(/Danışmanın bölümü: Bilgisayar Mühendisliği/)).toBeInTheDocument();
  });
  // Atama geçmişinde gerekçesiyle görünür
  const gecmis = screen.getByRole('region', { name: 'Atama geçmişi' });
  await waitFor(() => expect(within(gecmis).getByText('Bölüm danışmanı izinde')).toBeInTheDocument());
  expect(within(gecmis).getByText('Dr. Öğr. Üyesi Fatma Ergün')).toBeInTheDocument();
});

// ---------- Danışman değişikliği başvurusu (senaryo A2.1, A2.2) ----------

test('danışman değişikliği başvurusu gizlidir: mevcut danışman görmez, yönetici görür', async () => {
  mockOturumAc('danisman'); // d1, Ahmet Yılmaz'ın danışmanı
  expect((await mockApi.basvuruListele()).some((b) => b.formId === 'danisman-degisikligi')).toBe(false);
  await expect(mockApi.basvuruGetir(`BSV-${new Date().getFullYear()}-00005`)).rejects.toMatchObject({ durum: 404 });
  mockOturumAc('yonetici');
  const talepler = await mockApi.basvuruListele();
  expect(talepler).toHaveLength(1);
  expect(talepler[0]!.ogrenci.ad).toBe('Ahmet Yılmaz');
});

test('son onayda yeni danışman seçilir; atama değişir, geçmişe ve bildirimlere yazılır', async () => {
  mockOturumAc('yonetici');
  const [b] = await mockApi.basvuruListele();
  await mockApi.basvuruKarar(b!.no, { karar: 'onayla', not: '' }); // Bölüm Başkanlığı
  // Dekanlık: yeni danışman seçmeden onaylanamaz, mevcut danışman seçilemez
  await expect(mockApi.basvuruKarar(b!.no, { karar: 'onayla', not: '' })).rejects.toMatchObject({ durum: 400 });
  await expect(mockApi.basvuruKarar(b!.no, { karar: 'onayla', not: '', yeniDanismanId: 'd1' })).rejects.toMatchObject({ durum: 400 });
  const son = await mockApi.basvuruKarar(b!.no, { karar: 'onayla', not: 'Uygundur.', yeniDanismanId: 'd2' });
  expect(son.durum).toBe('onaylandi');
  expect(son.gecmis.at(-1)!.metin).toMatch(/Yeni danışman: Doç\. Dr\. Ayşe Yıldız/);

  const [kayit] = await mockApi.atamaGecmisi({ ogrenciNo: '2023010112' });
  expect(kayit).toMatchObject({ eskiDanismanId: 'd1', yeniDanismanId: 'd2', neden: 'danisman-degisikligi', basvuruNo: b!.no });

  // Öğrenci: yeni danışman ve bildirim
  await mockApi.giris({ rol: 'ogrenci', kimlik: '2023010112' });
  expect((await mockApi.oturum())?.danisman?.id).toBe('d2');
  const gelen = await mockApi.bildirimler();
  expect(gelen.find((x) => x.baslik === 'Danışmanın değişti')).toMatchObject({ okundu: false });
  expect(gelen.some((x) => x.baslik === 'Başvurun onaylandı')).toBe(true);

  // Yeni danışman: öğrenci listesinde + bildirim
  await mockApi.giris({ rol: 'danisman', kimlik: 'd2' });
  expect((await mockApi.danismanOgrencileri()).map((o) => o.no)).toContain('2023010112');
  expect((await mockApi.bildirimler()).some((x) => x.baslik === 'Yeni danışan')).toBe(true);

  // Eski danışman: öğrenci listeden çıkar; bildirimde gerekçe yok
  await mockApi.giris({ rol: 'danisman', kimlik: 'd1' });
  expect((await mockApi.danismanOgrencileri()).map((o) => o.no)).not.toContain('2023010112');
  const eski = (await mockApi.bildirimler()).find((x) => x.baslik === 'Danışmanlık ataması değişti')!;
  expect(eski.metin).not.toMatch(/ofis saatlerine|yarı zamanlı|başvuru/i);
  await mockApi.bildirimleriOku();
  expect((await mockApi.bildirimler()).every((x) => x.okundu)).toBe(true);
});

test('yönetici talebi arayüzden işler: iki adım, yeni danışman seçimi, bildirim zili', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/danisman-degisikligi', { rol: 'yonetici' });
  expect(await screen.findByRole('button', { name: 'Bildirimler, 1 okunmamış' })).toBeInTheDocument();
  await k.click(await screen.findByRole('row', { name: 'Ahmet Yılmaz talebini aç' }));
  let pencere = await screen.findByRole('dialog', { name: /Ahmet Yılmaz: danışman değişikliği/ });
  await k.click(within(pencere).getByRole('button', { name: /Onayla/ })); // Bölüm Başkanlığı

  pencere = await screen.findByRole('dialog', { name: /Ahmet Yılmaz: danışman değişikliği/ });
  const secim = await within(pencere).findByLabelText('Yeni danışman');
  expect(within(secim).queryByRole('option', { name: /Murat Demir/ })).toBeNull(); // mevcut danışman listede yok
  await k.click(within(pencere).getByRole('button', { name: /Onayla/ }));
  expect(within(pencere).getByText('Onaylamak için yeni danışmanı seç.')).toBeInTheDocument();
  await k.selectOptions(secim, 'd2');
  await k.click(within(pencere).getByRole('button', { name: /Onayla/ }));
  // Sonuçlandı: karar paneli kalkar, atama geçmişe yazılır
  await waitFor(() => expect(within(pencere).queryByLabelText('Yeni danışman')).toBeNull());
  expect((await mockApi.atamaGecmisi({ ogrenciNo: '2023010112' }))[0]?.yeniDanismanId).toBe('d2');
});
