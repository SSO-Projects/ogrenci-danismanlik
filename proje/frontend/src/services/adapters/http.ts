// ASP.NET Core Web API adaptörü. İmzalar mock ile aynıdır;
// uç noktalar MIMARI.md → "API sözleşmesi" bölümünde listelenir.
//
// .NET uyumu için alınan kararlar:
//  - JSON camelCase (ASP.NET Core varsayılanı) → TS tipleriyle birebir.
//  - Hatalar RFC 9457 ProblemDetails ({ title, detail, status, errors }) olarak okunur;
//    [ApiController] doğrulama hataları `errors` alanından alan bazlı gösterilir.
//  - Kimlik doğrulama HttpOnly çerezle; giriş TekSifre'de, /api/auth/login üzerinden.
//  - X-Requested-With: TekSifre paketi yazma isteklerinde bu başlığı zorunlu tutar (CSRF).

import { API } from '@/config';
import type { DanismanlikApi } from '@/domain/tipler';
import { ApiHatasi } from '../hata';

interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

type Sorgu = Record<string, string | number | boolean | undefined | null>;

interface IstekSecenek { method?: string; govde?: unknown; sorgu?: Sorgu; form?: FormData }

async function ham(yol: string, { method = 'GET', govde, sorgu, form }: IstekSecenek = {}): Promise<Response> {
  const url = new URL(API.tabanUrl + yol, window.location.origin);
  if (sorgu) for (const [k, v] of Object.entries(sorgu)) if (v != null && v !== '') url.searchParams.set(k, String(v));

  let yanit: Response;
  try {
    yanit = await fetch(url, {
      method,
      credentials: 'include',
      // FormData'da Content-Type'ı tarayıcı (multipart sınırıyla birlikte) kendisi yazar.
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(govde !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: form ?? (govde !== undefined ? JSON.stringify(govde) : undefined),
    });
  } catch {
    throw new ApiHatasi(0, 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.');
  }

  if (!yanit.ok) {
    const p = (await yanit.json().catch(() => ({}))) as ProblemDetails;
    const ilkAlanHatasi = p.errors ? Object.values(p.errors)[0]?.[0] : undefined;
    const mesaj = p.detail ?? ilkAlanHatasi ?? p.title ?? `İstek başarısız (${yanit.status}).`;
    throw new ApiHatasi(yanit.status, mesaj, p.errors);
  }
  return yanit;
}

async function istek<T>(yol: string, secenek: IstekSecenek = {}): Promise<T> {
  const yanit = await ham(yol, secenek);
  return (yanit.status === 204 ? null : await yanit.json()) as T;
}

const kodla = encodeURIComponent;

export const httpApi: DanismanlikApi = {
  // 401 = giriş yapılmamış: hata değil, giriş ekranı gösterilir.
  oturum: async () => {
    try { return await istek('/oturum'); }
    catch (e) { if (e instanceof ApiHatasi && e.durum === 401) return null; throw e; }
  },
  girisAyarlari: () => istek('/oturum/giris-ayarlari'),
  girisSecenekleri: () => istek('/oturum/demo-hesaplar'),
  giris: (girdi) => istek('/oturum/giris', { method: 'POST', govde: girdi }),
  cikis: async () => { await istek('/oturum/cikis', { method: 'POST' }); },
  gorevDegistir: (rol) => istek('/oturum/gorev', { method: 'POST', govde: { rol } }),
  rolDegistir: (rol) => istek('/oturum/rol', { method: 'POST', govde: { rol } }),

  kategoriler: () => istek('/kategoriler'),
  sss: () => istek('/sss'),
  duyurular: () => istek('/duyurular'),

  talepListele: (filtre = {}) => istek('/talepler', { sorgu: { ...filtre } }),
  talepGetir: (id) => istek(`/talepler/${kodla(id)}`),
  talepOlustur: (girdi) => istek('/talepler', { method: 'POST', govde: girdi }),
  talepMesajEkle: (id, govde) => istek(`/talepler/${kodla(id)}/mesajlar`, { method: 'POST', govde }),
  talepDurumGuncelle: (id, durum, not) => istek(`/talepler/${kodla(id)}/durum`, { method: 'PATCH', govde: { durum, not } }),
  talepYonlendir: (id, birim) => istek(`/talepler/${kodla(id)}/yonlendir`, { method: 'POST', govde: { birim } }),

  randevuSlotlari: (secenek = {}) => istek('/randevular/slotlar', { sorgu: secenek }),
  randevuOlustur: (girdi) => istek('/randevular', { method: 'POST', govde: girdi }),
  randevuListele: (secenek = {}) => istek('/randevular', { sorgu: secenek }),
  randevuIptal: (id) => istek(`/randevular/${kodla(id)}/iptal`, { method: 'POST' }),

  danismanOgrencileri: () => istek('/danisman/ogrenciler'),
  bolumOgrencileri: () => istek('/danisman/bolum-ogrencileri'),
  ogrencileriDavetEt: (girdi) => istek('/danisman/ogrenciler/davet', { method: 'POST', govde: girdi }),
  ofisGuncelle: (girdi) => istek('/danisman/ofis', { method: 'PUT', govde: girdi }),
  danismanNotuKaydet: (no, metin) => istek(`/danisman/ogrenciler/${encodeURIComponent(no)}/not`, { method: 'PUT', govde: { metin } }),
  gorusmeListele: (filtre = {}) => istek('/danisman/gorusmeler', { sorgu: filtre }),
  gorusmeEkle: (girdi) => istek('/danisman/gorusmeler', { method: 'POST', govde: girdi }),
  gorusmeGuncelle: (id, girdi) => istek(`/danisman/gorusmeler/${encodeURIComponent(id)}`, { method: 'PATCH', govde: girdi }),
  istatistikler: () => istek('/istatistikler'),
  bilgilerim: () => istek('/ogrenci/bilgiler'),
  profilKaydet: (girdi) => istek('/ogrenci/profil', { method: 'PUT', govde: girdi }),
  burslarKaydet: (burslar) => istek('/ogrenci/burslar', { method: 'PUT', govde: { burslar } }),
  bursKriterleri: () => istek('/burs-kriterleri'),
  bursKriterleriKaydet: (kriterler) => istek('/yonetim/burs-kriterleri', { method: 'PUT', govde: { kriterler } }),

  formlar: () => istek('/formlar'),
  basvuruListele: (filtre = {}) => istek('/basvurular', { sorgu: { ...filtre } }),
  basvuruGetir: (no) => istek(`/basvurular/${kodla(no)}`),
  basvuruOlustur: (girdi) => istek('/basvurular', { method: 'POST', govde: girdi }),
  basvuruGuncelle: (no, girdi) => istek(`/basvurular/${kodla(no)}`, { method: 'PUT', govde: girdi }),
  basvuruKarar: (no, girdi) => istek(`/basvurular/${kodla(no)}/karar`, { method: 'POST', govde: girdi }),
  basvuruGeriCek: (no) => istek(`/basvurular/${kodla(no)}/geri-cek`, { method: 'POST' }),
  basvuruIceAktar: (satirlar) => istek('/basvurular/ice-aktar', { method: 'POST', govde: { satirlar } }),
  dosyaYukle: (dosya) => {
    const form = new FormData();
    form.append('dosya', dosya, dosya.name);
    return istek('/dosyalar', { method: 'POST', form });
  },
  dosyaIndir: async (id) => (await ham(`/dosyalar/${kodla(id)}`)).blob(),

  birimler: () => istek('/birimler'),
  hocaListele: () => istek('/yonetim/hocalar'),
  hocaEkle: (girdi) => istek('/yonetim/hocalar', { method: 'POST', govde: girdi }),
  hocaGuncelle: (id, girdi) => istek(`/yonetim/hocalar/${kodla(id)}`, { method: 'PUT', govde: girdi }),
  yonetimOgrencileri: () => istek('/yonetim/ogrenciler'),
  danismanAta: (girdi) => istek('/yonetim/danisman-atama', { method: 'POST', govde: girdi }),
  atamaGecmisi: (filtre = {}) => istek('/yonetim/atama-gecmisi', { sorgu: filtre }),
  ogrenciStatusuGuncelle: (no, girdi) => istek(`/yonetim/ogrenciler/${kodla(no)}/statu`, { method: 'PUT', govde: girdi }),
  ekDanismanlarGuncelle: (no, ekDanismanlar) => istek(`/yonetim/ogrenciler/${kodla(no)}/ek-danismanlar`, { method: 'PUT', govde: { ekDanismanlar } }),
  duyuruEkle: (girdi) => istek('/yonetim/duyurular', { method: 'POST', govde: girdi }),
  duyuruGuncelle: (id, girdi) => istek(`/yonetim/duyurular/${kodla(id)}`, { method: 'PUT', govde: girdi }),
  duyuruSil: async (id) => { await istek(`/yonetim/duyurular/${kodla(id)}`, { method: 'DELETE' }); },
  sssEkle: (girdi) => istek('/yonetim/sss', { method: 'POST', govde: girdi }),
  sssGuncelle: (id, girdi) => istek(`/yonetim/sss/${kodla(id)}`, { method: 'PUT', govde: girdi }),
  sssSil: async (id) => { await istek(`/yonetim/sss/${kodla(id)}`, { method: 'DELETE' }); },
  kategoriGuncelle: (id, girdi) => istek(`/yonetim/kategoriler/${kodla(id)}`, { method: 'PUT', govde: girdi }),
  birimIletisimleri: () => istek('/yonetim/birim-iletisim'),
  birimIletisimKaydet: (girdi) => istek('/yonetim/birim-iletisim', { method: 'PUT', govde: girdi }),
  esitlemeDurumu: () => istek('/yonetim/esitleme'),
  esitlemeCalistir: () => istek('/yonetim/esitleme', { method: 'POST' }),
  erisimKayitlari: (filtre = {}) => istek('/yonetim/erisim-kayitlari', { sorgu: filtre }),
  bildirimler: () => istek('/bildirimler'),
  bildirimleriOku: async (idler) => { await istek('/bildirimler/okundu', { method: 'POST', govde: { idler } }); },

  demoSifirla: () => Promise.resolve(false), // gerçek backend'de yok
};
