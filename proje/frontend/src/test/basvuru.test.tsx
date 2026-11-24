// Dijital başvuru ve profil akışları — gerçek bileşenler + mock adaptör.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { mockApi } from '@/services/adapters/mock';
import { uygulamayiAc } from './yardimci';

const pdf = (ad: string) => new File(['%PDF-1.4 deneme'], ad, { type: 'application/pdf' });

test('öğrenci ana sayfası: senden beklenenler net cevap ve tek eylemle gelir', async () => {
  uygulamayiAc('/');
  expect(await screen.findByRole('heading', { name: 'Merhaba Elif' })).toBeInTheDocument();
  const bekleyen = screen.getByRole('heading', { name: 'Senden beklenenler' }).closest('section')!;
  expect(within(bekleyen).getByRole('heading', { name: 'Düzeltmen gerekiyor' })).toBeInTheDocument();
  expect(within(bekleyen).getByText(/Kaç adet ve hangi dilde/)).toBeInTheDocument();
  expect(within(bekleyen).getByRole('link', { name: /Düzelt ve yeniden gönder/ })).toHaveAttribute('href', '/basvuru/genel-dilekce?duzelt=BSV-2026-00014');
  expect(within(bekleyen).getByRole('link', { name: /Yanıtla/ })).toHaveAttribute('href', '/talepler/DNS-2026-00041');
});

test('İşlerim: dilekçe ve sorular tek listede, sıra sende sekmesiyle açılır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/islerim');
  expect(await screen.findByRole('tab', { name: /Sıra sende/ })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('link', { name: /Genel Amaçlı Dilekçe/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Veri Tabanı Sistemleri/ })).toBeInTheDocument();
  await k.click(screen.getByRole('tab', { name: /Süreçte/ }));
  await k.click(screen.getByRole('button', { name: 'Sorular' }));
  expect(screen.getByRole('link', { name: /Yaz stajı için SGK giriş işlemi/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Mazeret Sınavı/ })).not.toBeInTheDocument();
});

test('OBİS\'te dijital olan işlem için form açılmaz, OBİS\'e yönlendirilir', async () => {
  uygulamayiAc('/basvuru/ders-kaydi-onay');
  expect(await screen.findByRole('heading', { name: /ayrıca form doldurmana gerek yok/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Resmî sisteme git/ })).toHaveAttribute('href', 'https://obis.selcuk.edu.tr');
});

test('dijital dilekçe: doğrulama, zorunlu belge yükleme ve gönderim', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/basvuru/kayit-dondurma');
  expect(await screen.findByText("OBİS'ten gelen bilgiler")).toBeInTheDocument();
  await k.click(screen.getByRole('button', { name: /Başvuruyu gönder/ }));
  expect(await screen.findByText('Dönem zorunludur.')).toBeInTheDocument();
  expect(screen.getByText('Mazeret belgesi yüklenmeli.')).toBeInTheDocument();

  await k.selectOptions(screen.getByLabelText('Dönem'), '2026–2027 Bahar');
  await k.selectOptions(screen.getByLabelText('Dondurma süresi'), '1 yarıyıl');
  await k.selectOptions(screen.getByLabelText('Neden'), 'Sağlık');
  await k.type(screen.getByLabelText('Açıklama'), 'Ameliyat sonrası iyileşme süreci.');
  await k.upload(screen.getByLabelText('Mazeret belgesi yükle'), pdf('rapor.pdf'));
  expect(await screen.findByText('rapor.pdf')).toBeInTheDocument();
  await k.click(screen.getByRole('checkbox', { name: /beyan ediyorum/ }));
  await k.click(screen.getByRole('button', { name: /Başvuruyu gönder/ }));

  expect(await screen.findByRole('heading', { name: 'Başvurun alındı' })).toBeInTheDocument();
  expect(screen.getByText('BSV-2026-00015')).toBeInTheDocument();
  const b = await mockApi.basvuruGetir('BSV-2026-00015');
  expect(b.ekler[0]).toMatchObject({ ekId: 'mazeret-belgesi', dosya: { ad: 'rapor.pdf', tur: 'application/pdf' } });
  expect(b.ekler[0]!.dosya.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(b.adimlar.map((a) => a.durum)).toEqual(['bekliyor', 'sirada']);
});

test('danışman onaylar; sıra birime geçer ve öğrenci profilinde görünür', async () => {
  const k = userEvent.setup();
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/basvurular/BSV-2026-00012');
  const panel = (await screen.findByRole('heading', { name: 'Karar: Akademik Danışman' })).closest('form')!;
  expect(screen.queryByRole('region', { name: 'Durum' })).not.toBeInTheDocument(); // danışmana öğrenci kartı gösterilmez
  await k.click(within(panel).getByRole('button', { name: 'Onayla' }));
  expect(await screen.findByRole('heading', { name: 'Karar: Bölüm Başkanlığı' })).toBeInTheDocument();
  // Birim adımında karar sayısı alanı çıkar
  expect(screen.getByLabelText(/Karar sayısı/)).toBeInTheDocument();
  const zincir = screen.getByRole('list', { name: 'Onay zinciri' });
  expect(within(zincir).getAllByRole('listitem')[0]).toHaveAttribute('data-durum', 'onaylandi');
});

test('danışman iade eder, öğrenci düzeltip yeniden gönderir', async () => {
  const k = userEvent.setup();
  await mockApi.rolDegistir('danisman');
  await mockApi.basvuruKarar('BSV-2026-00012', { karar: 'iade', not: 'İkinci dersin kodunu yaz.' });
  await mockApi.rolDegistir('ogrenci');

  uygulamayiAc('/basvuru/mazeret-sinavi?duzelt=BSV-2026-00012');
  expect(await screen.findByText(/İkinci dersin kodunu yaz/)).toBeInTheDocument();
  // Önceki değerler ve ek hazır gelir
  expect(screen.getByLabelText('Giremediğin ara sınavlar')).toHaveValue('BİL305 İşletim Sistemleri\nMAT201 Olasılık ve İstatistik');
  expect(screen.getByText('saglik-raporu.pdf')).toBeInTheDocument();
  await k.click(screen.getByRole('checkbox', { name: /beyan ediyorum/ }));
  await k.click(screen.getByRole('button', { name: /Düzeltip yeniden gönder/ }));
  expect(await screen.findByRole('heading', { name: 'Başvurun yeniden gönderildi' })).toBeInTheDocument();
  expect((await mockApi.basvuruGetir('BSV-2026-00012')).durum).toBe('onayda');
});

test('gizli başvuru danışmana görünmez, danışman başkasının dosyasını indiremez', async () => {
  await mockApi.rolDegistir('danisman');
  const liste = await mockApi.basvuruListele();
  expect(liste.some((b) => b.formId === 'engelli-destek')).toBe(false);
  await expect(mockApi.basvuruGetir('BSV-2026-00006')).rejects.toMatchObject({ durum: 404 });
});

test('danışman CSV ile toplu içe aktarır; hatalı satır önizlemede ayrılır', async () => {
  const k = userEvent.setup();
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/arsiv');
  await k.click(await screen.findByRole('button', { name: /İçe aktar/ }));
  const pencere = await screen.findByRole('dialog');
  const csv = 'ogrenciNo;formId;dersler\r\n2023010305;uc-ders;BİL401 Yazılım Mühendisliği\r\n9999999999;uc-ders;MAT101\r\n';
  await k.upload(within(pencere).getByLabelText('İçe aktarılacak dosya'), new File([csv], 'liste.csv', { type: 'text/csv' }));
  expect(await within(pencere).findByText('Danışanların arasında yok')).toBeInTheDocument();
  await k.click(within(pencere).getByRole('button', { name: '1 başvuruyu içe aktar' }));
  expect(await within(pencere).findByText(/1 başvuru eklendi/)).toBeInTheDocument();
  const yeni = (await mockApi.basvuruListele({ ogrenciNo: '2023010305' })).find((b) => b.formId === 'uc-ders')!;
  expect(yeni).toMatchObject({ kanal: 'ice-aktarim', degerler: { dersler: ['BİL401 Yazılım Mühendisliği'] } });
});

test('danışman kâğıtla gelen dilekçeyi taranmış haliyle öğrenci adına kaydeder', async () => {
  const k = userEvent.setup();
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/arsiv');
  await k.click(await screen.findByRole('button', { name: /Kâğıt belge kaydet/ }));
  const pencere = await screen.findByRole('dialog');
  await k.selectOptions(within(pencere).getByLabelText('Öğrenci'), '2023010187');
  await k.selectOptions(within(pencere).getByLabelText('Form'), 'genel-dilekce');
  await k.type(within(pencere).getByLabelText('Konu'), 'İsim değişikliği');
  await k.type(within(pencere).getByLabelText('Dilekçe metni'), 'Nüfus kaydımdaki soyadı değişikliğinin işlenmesini istiyorum.');
  await k.click(within(pencere).getByRole('button', { name: /Kaydet ve onaya gönder/ }));
  expect(await within(pencere).findByText('Dilekçenin taranmış halini yükle.')).toBeInTheDocument();
  await k.upload(within(pencere).getByLabelText('Taranmış dilekçe yükle'), pdf('dilekce-tarama.pdf'));
  await within(pencere).findByText('dilekce-tarama.pdf');
  await k.click(within(pencere).getByRole('button', { name: /Kaydet ve onaya gönder/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const b = (await mockApi.basvuruListele({ ogrenciNo: '2023010187' }))[0]!;
  expect(b).toMatchObject({ formId: 'genel-dilekce', kanal: 'kagit', ekler: [{ ekId: 'dilekce' }] });
});

test('danışman Öğrencilerim\'de tüm danışanlarını görür, riske göre süzer ve profile geçer', async () => {
  const k = userEvent.setup();
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/ogrencilerim');
  const tablo = await screen.findByRole('table');
  // Başlık + 10 danışan
  expect(within(tablo).getAllByRole('row')).toHaveLength(11);
  // Elif'in telefonu Öğrenci Bilgi Formu'ndan gelir
  expect(within(tablo).getByRole('link', { name: /Elif Kaya: ara \(0 \(5xx\) xxx xx xx\)/ })).toBeInTheDocument();
  await k.selectOptions(screen.getByLabelText('Risk'), 'yuksek');
  const yuksek = within(screen.getByRole('table')).getAllByRole('row').slice(1);
  expect(yuksek.length).toBeGreaterThan(0);
  expect(yuksek.every((r) => within(r).getByText('Yüksek'))).toBe(true);

  await k.click(within(yuksek[0]!).getAllByRole('link')[0]!);
  expect(await screen.findByRole('tab', { name: /Bilgiler/ })).toBeInTheDocument();
});

test('profil Bilgiler sekmesi OBİS kaydını ve bilgi formunu gösterir', async () => {
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/ogrenci/2023010245/bilgiler');
  expect(await screen.findByRole('heading', { name: 'OBİS kaydı' })).toBeInTheDocument();
  expect(screen.getByText('Bosna Hersek Mah., Selçuklu / Konya')).toBeInTheDocument();
  expect(screen.getByText('KYK yurdu')).toBeInTheDocument();
});

test('bilgi formu olmayan öğrencide danışmana e-posta seçeneği sunulur', async () => {
  await mockApi.rolDegistir('danisman');
  uygulamayiAc('/ogrenci/2023010112/bilgiler');
  expect(await screen.findByText('Bilgi formu doldurulmamış')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /E-posta gönder/ })).toHaveAttribute('href', 'mailto:ahmet.yilmaz@ogr.universite.edu.tr');
});

test('danışman iş kuyruğundan dilekçeyi yan panelde onaylar', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  await k.click(await screen.findByRole('button', { name: /Mazeret Sınavı \(Ara Sınav\).*Elif Kaya/ }));
  const cekmece = await screen.findByRole('dialog');
  const panel = (await within(cekmece).findByRole('heading', { name: 'Karar: Akademik Danışman' })).closest('form')!;
  await k.click(within(panel).getByRole('button', { name: 'Onayla' }));
  expect(await within(cekmece).findByRole('heading', { name: 'Karar: Bölüm Başkanlığı' })).toBeInTheDocument();
  expect((await mockApi.basvuruGetir('BSV-2026-00012')).adimlar[0]!.durum).toBe('onaylandi');
});

test('öğrenci dilekçe ayrıntısında net cevap kartını görür', async () => {
  uygulamayiAc('/basvurular/BSV-2026-00010');
  const kart = await screen.findByRole('region', { name: 'Durum' });
  expect(within(kart).getByRole('heading', { name: 'Bölüm Staj Komisyonu inceliyor' })).toBeInTheDocument();
  expect(within(kart).getByText(/Senden bir şey beklenmiyor\. Bu onaydan sonra 1 makam daha var\./)).toBeInTheDocument();
});
