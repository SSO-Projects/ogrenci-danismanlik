// Canlı kullanım için eklenen ekranlar: giriş hatası, görüşmeye çağırma, ofis saatleri, talep eki,
// içerik yönetimi, erişim kayıtları, bilinmeyen OBİS alanları.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { mockApi, mockOturumAc } from '@/services/adapters/mock';
import { riskHesapla } from '@/domain/risk';
import { uygulamayiAc } from './yardimci';

const basliklar = async () => (await mockApi.bildirimler()).map((b) => b.baslik);

test('TekSifre girişi kabul etmezse nedeni açıklanır; SSO açıksa istenen sayfaya dönülür', async () => {
  uygulamayiAc('/giris-yapilamadi?teksifre_hata=kayit_yok', { girisYok: true });
  expect(await screen.findByText(/bu sistemde öğrenci ya da danışman kaydın bulunamadı/)).toBeInTheDocument();
});

test('gerçek sistemde yalnızca TekSifre düğmesi görünür', async () => {
  const s = vi.spyOn(mockApi, 'girisAyarlari').mockResolvedValue({ sso: true, demo: false });
  uygulamayiAc('/talepler/DNS-1', { girisYok: true });
  expect(await screen.findByRole('link', { name: /TekSifre ile giriş yap/ })).toHaveAttribute('href', '/api/auth/login?returnUrl=%2Ftalepler%2FDNS-1');
  expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  s.mockRestore();
});

test('danışman öğrencileri görüşmeye çağırır, öğrenciye bildirim gider', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrencilerim', { rol: 'danisman' });
  await k.click(await screen.findByRole('checkbox', { name: /Ahmet Yılmaz seç/ }));
  await k.click(screen.getByRole('button', { name: /Görüşmeye çağır/ }));
  expect(await screen.findByText('Görüşmeye çağrıldı')).toBeInTheDocument();
  mockOturumAc('ogrenci', '2023010112');
  expect(await basliklar()).toContain('Danışmanın seni görüşmeye çağırıyor');
});

test('danışman ofis saatlerini değiştirir', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/randevularim', { rol: 'danisman' });
  await k.click(await screen.findByRole('button', { name: /Ofis saatlerini düzenle/ }));
  const ofis = await screen.findByLabelText('Ofis');
  await k.clear(ofis);
  await k.type(ofis, 'C Blok, Oda 5');
  await k.click(screen.getByRole('button', { name: /Kaydet/ }));
  await waitFor(async () => expect((await mockApi.oturum())?.danisman?.ofis).toBe('C Blok, Oda 5'));
});

test('talep eki yüklenir; danışman indirebilir, gizli ekte indiremez', async () => {
  mockOturumAc('ogrenci', '2023010245');
  const dosya = await mockApi.dosyaYukle(new File(['%PDF-1.4'], 'belge.pdf', { type: 'application/pdf' }));
  const temel = { baslik: 'Staj belgesi', aciklama: 'Belgem ektedir, inceler misiniz?', oncelik: 'normal', iletisim: 'sistem', gizli: false } as const;
  const ek = { ad: 'x', boyut: 1, dosyaId: dosya.id };
  await expect(mockApi.talepOlustur({ ...temel, kategoriId: 'staj', ekler: [{ ad: 'x', boyut: 1 }] })).rejects.toMatchObject({ durum: 400 });
  await mockApi.talepOlustur({ ...temel, kategoriId: 'staj', ekler: [ek], gizli: true });
  mockOturumAc('danisman');
  await expect(mockApi.dosyaIndir(dosya.id)).rejects.toMatchObject({ durum: 404 });
  mockOturumAc('ogrenci', '2023010245');
  const t = await mockApi.talepOlustur({ ...temel, kategoriId: 'staj', ekler: [ek] });
  expect(t.ekler[0]).toMatchObject({ ad: 'belge.pdf', dosyaId: dosya.id });
  mockOturumAc('danisman');
  expect(await mockApi.dosyaIndir(dosya.id)).toBeInstanceOf(Blob);
  expect(await basliklar()).toContain('Yeni talep');
});

test('birimi bağlı olmayan gizli konuda öğrenci uyarılır, adres girilince uyarı kalkar', async () => {
  const gizli = (await mockApi.kategoriler()).find((x) => x.gizli)!;
  const k = userEvent.setup();
  const ilk = uygulamayiAc(`/talep?k=${gizli.id}`);
  await k.click(await screen.findByRole('button', { name: /Devam/ }));
  expect(await screen.findByText(/henüz bu sisteme bağlı değil/)).toBeInTheDocument();
  ilk.unmount();
  mockOturumAc('yonetici');
  await expect(mockApi.birimIletisimKaydet({ birim: gizli.birim, eposta: 'x@gmail.com' })).rejects.toMatchObject({ durum: 400 });
  await mockApi.birimIletisimKaydet({ birim: gizli.birim, eposta: 'birim@selcuk.edu.tr' });
  expect((await mockApi.kategoriler()).find((x) => x.id === gizli.id)?.birimBagli).toBe(true);
});

test('yönetici duyuru ekler ve siler, soru ekler', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/icerik', { rol: 'yonetici' });
  await k.click(await screen.findByRole('button', { name: /Duyuru ekle/ }));
  await k.type(await screen.findByLabelText('Başlık'), 'Ofis saatleri değişti');
  await k.type(screen.getByLabelText('Metin'), 'Bu hafta ofis saatleri salı günü.');
  await k.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Kaydet/ }));
  const bolum = screen.getByRole('region', { name: 'Duyurular' });
  expect(await within(bolum).findByText('Ofis saatleri değişti')).toBeInTheDocument();
  await k.click(within(bolum).getByRole('button', { name: 'Ofis saatleri değişti: sil' }));
  await k.click(within(bolum).getByRole('button', { name: 'Silmeyi onayla' }));
  await waitFor(() => expect(within(bolum).queryByText('Ofis saatleri değişti')).not.toBeInTheDocument());
  await expect(mockApi.sssEkle({ kategoriId: 'yok', soru: 'Soru nedir?', cevap: 'Cevap budur.' })).rejects.toMatchObject({ durum: 400 });
});

test('erişim kayıtları danışmanın işlemini gösterir, öğrenciye kapalıdır', async () => {
  mockOturumAc('danisman');
  await mockApi.danismanNotuKaydet('2023010112', 'Takip edilecek.');
  uygulamayiAc('/erisim-kayitlari', { rol: 'yonetici' });
  expect(await screen.findByText('Danışman notunu değiştirdi')).toBeInTheDocument();
  mockOturumAc('ogrenci');
  await expect(mockApi.erisimKayitlari()).rejects.toMatchObject({ durum: 403 });
});

test('eşitleme bağlı değilken sayfa bunu söyler', async () => {
  uygulamayiAc('/esitleme', { rol: 'yonetici' });
  expect(await screen.findByText(/Öğrenci API'si bağlı değil/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Şimdi eşitle/ })).toBeDisabled();
});

test('OBİS bildirmeyen göstergeler riske katılmaz', () => {
  expect(riskHesapla({ gano: 3, acikTalep: 0 })).toEqual({ puan: 0, duzey: 'dusuk', nedenler: [] });
});

test('notu henüz oluşmamış öğrenci düşük GANO uyarısı almaz', () => {
  expect(riskHesapla({ gano: 0, akts: 0, acikTalep: 0 }).nedenler).toEqual([]);
  expect(riskHesapla({ gano: 0, akts: 30, acikTalep: 0 }).nedenler).toContain('GANO 2,00 altında');
});
