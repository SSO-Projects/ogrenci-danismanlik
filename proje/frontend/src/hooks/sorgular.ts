// Sunucu durumu (server state) kancaları. Bileşenler veriye yalnızca buradan erişir.
// TanStack Query; önbellek, yükleniyor/hata durumları, yeniden deneme ve
// mutasyon sonrası ilgili listelerin tazelenmesini tek yerden yönetir.
// Sorgu anahtarları `anahtar` nesnesinde toplandı ki geçersizleştirme tutarlı olsun.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type {
  BursGirdisi, BursKriteri, ProfilGirdisi,
  DanismanAtamaGirdisi, EkDanisman, HocaGirdisi, HocaGuncelleGirdisi, StatuGirdisi,
  BirimIletisim, DuyuruGirdisi, KategoriGirdisi, OfisSaati, SssGirdisi,
  GirisGirdisi, GorusmeGirdisi, GorusmeGuncelleGirdisi,
  BasvuruFiltresi, BasvuruGuncelleGirdisi, BasvuruOlusturGirdisi, IceAktarimSatiri, KararGirdisi,
  RandevuOlusturGirdisi, Rol, TalepDurumu, TalepFiltresi, TalepOlusturGirdisi,
} from '@/domain/tipler';

export const anahtar = {
  oturum: ['oturum'] as const,
  kategoriler: ['kategoriler'] as const,
  sss: ['sss'] as const,
  duyurular: ['duyurular'] as const,
  istatistikler: ['istatistikler'] as const,
  talepler: ['talepler'] as const,
  talepListe: (f: TalepFiltresi) => ['talepler', 'liste', f] as const,
  talep: (id: string) => ['talepler', 'detay', id] as const,
  randevular: ['randevular'] as const,
  randevuListe: (kapsam: 'benim' | 'danisman') => ['randevular', 'liste', kapsam] as const,
  slotlar: ['randevular', 'slotlar'] as const,
  danismanOgrencileri: ['danisman', 'ogrenciler'] as const,
  bolumOgrencileri: ['danisman', 'bolum-ogrencileri'] as const,
  gorusmeler: ['danisman', 'gorusmeler'] as const,
  gorusmeListe: (ogrenciNo?: string) => ['danisman', 'gorusmeler', ogrenciNo ?? 'tumu'] as const,
  formlar: ['formlar'] as const,
  basvurular: ['basvurular'] as const,
  basvuruListe: (f: BasvuruFiltresi) => ['basvurular', 'liste', f] as const,
  basvuru: (no: string) => ['basvurular', 'detay', no] as const,
  birimler: ['birimler'] as const,
  hocalar: ['yonetim', 'hocalar'] as const,
  yonetimOgrencileri: ['yonetim', 'ogrenciler'] as const,
  atamaGecmisi: (ogrenciNo?: string) => ['yonetim', 'atama-gecmisi', ogrenciNo ?? 'tumu'] as const,
  bildirimler: ['bildirimler'] as const,
  birimIletisim: ['yonetim', 'birim-iletisim'] as const,
  esitleme: ['yonetim', 'esitleme'] as const,
  erisimKayitlari: (f: { ogrenciNo?: string; kisi?: string }) => ['yonetim', 'erisim-kayitlari', f] as const,
  bilgilerim: ['ogrenci', 'bilgiler'] as const,
  bursKriterleri: ['burs-kriterleri'] as const,
};

const SABIT = { staleTime: Infinity }; // katalog verisi oturum boyunca değişmez

// ---------- Okuma ----------
export const useOturum = () => useQuery({ queryKey: anahtar.oturum, queryFn: api.oturum, ...SABIT });
export const useGirisAyarlari = () => useQuery({ queryKey: ['giris-secenekleri', 'ayarlar'], queryFn: api.girisAyarlari, ...SABIT });
export const useGirisSecenekleri = (etkin = true) => useQuery({ queryKey: ['giris-secenekleri'], queryFn: api.girisSecenekleri, enabled: etkin, ...SABIT });

// Giriş ve çıkışta önceki kullanıcının bütün verisi önbellekten silinir; yeni kullanıcı
// başka birinin talebini bir an bile görmemeli. Oturum sorgusu silinmez, güncellenir
// (onu izleyen App, yeni oturumu hemen görsün).
export const oturumHaric = { predicate: (q: { queryKey: readonly unknown[] }) => q.queryKey[0] !== anahtar.oturum[0] && q.queryKey[0] !== 'giris-secenekleri' };

export function useGiris() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (g: GirisGirdisi) => api.giris(g),
    onSuccess: (oturum) => { qc.removeQueries(oturumHaric); qc.setQueryData(anahtar.oturum, oturum); },
  });
}

// Öğretim elemanı + yönetici olan kişi diğer görevine geçer; önceki görevin verisi önbellekten silinir.
export function useGorevDegistir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rol: Rol) => api.gorevDegistir(rol),
    onSuccess: (oturum) => { qc.setQueryData(anahtar.oturum, oturum); qc.removeQueries({ ...oturumHaric, type: 'inactive' }); void qc.invalidateQueries({ ...oturumHaric, refetchType: 'none' }); },
  });
}

export function useCikis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.cikis(),
    // Önce oturum kapanır (sayfalar ekrandan kalkar); veriler App'te, kalktıktan sonra silinir.
    // Önce silinseydi ekrandaki sayfa verisini eski çerezle yeniden isterdi (gerçek API'de 403).
    onSuccess: () => { qc.setQueryData(anahtar.oturum, null); },
  });
}
export const useKategoriler = () => useQuery({ queryKey: anahtar.kategoriler, queryFn: api.kategoriler, ...SABIT });
export const useSss = () => useQuery({ queryKey: anahtar.sss, queryFn: api.sss, ...SABIT });
export const useDuyurular = () => useQuery({ queryKey: anahtar.duyurular, queryFn: api.duyurular });
export const useIstatistikler = () => useQuery({ queryKey: anahtar.istatistikler, queryFn: api.istatistikler });
// etkin: false → sorgu çalışmaz (ör. yönetici menüsü öğrenci verisi istemez).
export const useTalepler = (f: TalepFiltresi, etkin = true) => useQuery({ queryKey: anahtar.talepListe(f), queryFn: () => api.talepListele(f), enabled: etkin });
export const useTalep = (id: string | null | undefined) =>
  useQuery({ queryKey: anahtar.talep(id ?? ''), queryFn: () => api.talepGetir(id!), enabled: !!id });
export const useRandevular = (kapsam: 'benim' | 'danisman') =>
  useQuery({ queryKey: anahtar.randevuListe(kapsam), queryFn: () => api.randevuListele({ kapsam }) });
export const useSlotlar = () => useQuery({ queryKey: anahtar.slotlar, queryFn: () => api.randevuSlotlari({ gunSayisi: 10 }) });
export const useDanismanOgrencileri = () => useQuery({ queryKey: anahtar.danismanOgrencileri, queryFn: api.danismanOgrencileri });
export const useBolumOgrencileri = (etkin = true) => useQuery({ queryKey: anahtar.bolumOgrencileri, queryFn: api.bolumOgrencileri, enabled: etkin });
export const useGorusmeler = (ogrenciNo?: string) =>
  useQuery({ queryKey: anahtar.gorusmeListe(ogrenciNo), queryFn: () => api.gorusmeListele(ogrenciNo ? { ogrenciNo } : {}) });
export const useBilgilerim = () => useQuery({ queryKey: anahtar.bilgilerim, queryFn: api.bilgilerim });
export const useBursKriterleri = () => useQuery({ queryKey: anahtar.bursKriterleri, queryFn: api.bursKriterleri });
export const useFormlar = () => useQuery({ queryKey: anahtar.formlar, queryFn: api.formlar, ...SABIT });
export const useBasvurular = (f: BasvuruFiltresi = {}, etkin = true) => useQuery({ queryKey: anahtar.basvuruListe(f), queryFn: () => api.basvuruListele(f), enabled: etkin });
export const useBasvuru = (no: string | null | undefined) =>
  useQuery({ queryKey: anahtar.basvuru(no ?? ''), queryFn: () => api.basvuruGetir(no!), enabled: !!no });

// ---------- Yazma ----------
// Talep değişince: liste, detay, istatistik ve danışan listesindeki "açık talep" sayısı tazelenir.
function useTalepTazele() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: anahtar.talepler }),
    qc.invalidateQueries({ queryKey: anahtar.istatistikler }),
    qc.invalidateQueries({ queryKey: anahtar.danismanOgrencileri }),
  ]);
}

export function useTalepOlustur() {
  const tazele = useTalepTazele();
  return useMutation({ mutationFn: (g: TalepOlusturGirdisi) => api.talepOlustur(g), onSuccess: tazele });
}

export function useTalepMesaj(id: string) {
  const tazele = useTalepTazele();
  return useMutation({ mutationFn: (metin: string) => api.talepMesajEkle(id, { metin }), onSuccess: tazele });
}

export function useTalepDurum(id: string) {
  const tazele = useTalepTazele();
  return useMutation({ mutationFn: ({ durum, not }: { durum: TalepDurumu; not?: string }) => api.talepDurumGuncelle(id, durum, not), onSuccess: tazele });
}

export function useTalepYonlendir(id: string) {
  const tazele = useTalepTazele();
  return useMutation({ mutationFn: (birim: string) => api.talepYonlendir(id, birim), onSuccess: tazele });
}

// ---------- Dijital başvurular ----------
// Başvuru kararı atamayı da değiştirebilir (danışman değişikliği): yönetim listeleri ve bildirimler de tazelenir.
function useBasvuruTazele() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: anahtar.basvurular }),
    qc.invalidateQueries({ queryKey: ['yonetim'] }),
    qc.invalidateQueries({ queryKey: anahtar.bildirimler }),
  ]);
}

// ---------- Bildirimler ----------
// Dakikada bir tazelenir (gerçek sistemde sunucu itmesi / SSE ile değiştirilebilir).
export const useBildirimler = () => useQuery({ queryKey: anahtar.bildirimler, queryFn: api.bildirimler, refetchInterval: 60_000 });
export function useBildirimleriOku() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (idler?: string[]) => api.bildirimleriOku(idler), onSuccess: () => qc.invalidateQueries({ queryKey: anahtar.bildirimler }) });
}

export function useBasvuruOlustur() {
  const tazele = useBasvuruTazele();
  return useMutation({ mutationFn: (g: BasvuruOlusturGirdisi) => api.basvuruOlustur(g), onSuccess: tazele });
}

export function useBasvuruGuncelle(no: string) {
  const tazele = useBasvuruTazele();
  return useMutation({ mutationFn: (g: BasvuruGuncelleGirdisi) => api.basvuruGuncelle(no, g), onSuccess: tazele });
}

export function useBasvuruKarar(no: string) {
  const tazele = useBasvuruTazele();
  return useMutation({ mutationFn: (g: KararGirdisi) => api.basvuruKarar(no, g), onSuccess: tazele });
}

// Kuyruktan toplu onay: seçilen dilekçeler sırayla onaylanır; biri hata verirse kalanlar sürer.
export function useTopluOnay() {
  const tazele = useBasvuruTazele();
  return useMutation({
    mutationFn: async (nolar: string[]) => {
      const sonuc = { onaylanan: 0, hatali: [] as string[] };
      for (const no of nolar) {
        try { await api.basvuruKarar(no, { karar: 'onayla', not: '' }); sonuc.onaylanan++; } catch { sonuc.hatali.push(no); }
      }
      return sonuc;
    },
    onSettled: tazele,
  });
}

export function useBasvuruGeriCek(no: string) {
  const tazele = useBasvuruTazele();
  return useMutation({ mutationFn: () => api.basvuruGeriCek(no), onSuccess: tazele });
}

export function useBasvuruIceAktar() {
  const tazele = useBasvuruTazele();
  return useMutation({ mutationFn: (s: IceAktarimSatiri[]) => api.basvuruIceAktar(s), onSuccess: tazele });
}

export const useDosyaYukle = () => useMutation({ mutationFn: (f: File) => api.dosyaYukle(f) });

export function useRandevuOlustur() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (g: RandevuOlusturGirdisi) => api.randevuOlustur(g),
    // Çakışma (409) olsa bile slotlar tazelenir ki dolan saat hemen görünsün.
    onSettled: () => qc.invalidateQueries({ queryKey: anahtar.randevular }),
  });
}

export function useRandevuIptal() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.randevuIptal(id), onSuccess: () => qc.invalidateQueries({ queryKey: anahtar.randevular }) });
}

// Rol değişince her rol farklı veri görür. Tüm sorgular yalnızca "bayat" işaretlenir
// (refetchType: 'none'), hemen yalnızca oturum yenilenir. Böylece ekrandan çıkmak
// üzere olan eski rolün sayfası (ör. danışman paneli) yeni rolün çereziyle istek atıp
// 403 almaz; yeni sayfa açılınca kendi verisini taze çeker.
export function useRolDegistir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rol: Rol) => api.rolDegistir(rol),
    onSuccess: async () => {
      await qc.invalidateQueries({ refetchType: 'none' });
      await qc.refetchQueries({ queryKey: anahtar.oturum });
    },
  });
}

export function useDemoSifirla() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.demoSifirla, onSuccess: () => qc.invalidateQueries() });
}

// ---------- Danışman: görüşme kayıtları ----------
// Görüşme eklenince danışan listesi de tazelenir (son görüşme günü ve takip sayısı değişir).
function useGorusmeTazele() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: anahtar.gorusmeler }),
    qc.invalidateQueries({ queryKey: anahtar.danismanOgrencileri }),
  ]);
}
export function useGorusmeEkle() {
  const tazele = useGorusmeTazele();
  return useMutation({ mutationFn: (g: GorusmeGirdisi) => api.gorusmeEkle(g), onSuccess: tazele });
}
export function useGorusmeGuncelle() {
  const tazele = useGorusmeTazele();
  return useMutation({ mutationFn: ({ id, ...g }: GorusmeGuncelleGirdisi & { id: string }) => api.gorusmeGuncelle(id, g), onSuccess: tazele });
}

// ---------- Yönetim (süper yönetici) ----------
export const useBirimler = () => useQuery({ queryKey: anahtar.birimler, queryFn: api.birimler, ...SABIT });
export const useHocalar = () => useQuery({ queryKey: anahtar.hocalar, queryFn: api.hocaListele });
export const useYonetimOgrencileri = () => useQuery({ queryKey: anahtar.yonetimOgrencileri, queryFn: api.yonetimOgrencileri });

export const useAtamaGecmisi = (ogrenciNo?: string) =>
  useQuery({ queryKey: anahtar.atamaGecmisi(ogrenciNo), queryFn: () => api.atamaGecmisi(ogrenciNo ? { ogrenciNo } : {}) });

// Hoca ya da atama değişince: hoca listesi (danışan sayıları), öğrenci listesi, atama geçmişi,
// giriş ekranındaki danışman listesi ve bildirimler tazelenir.
function useYonetimTazele() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: ['yonetim'] }),
    qc.invalidateQueries({ queryKey: ['giris-secenekleri'] }),
    qc.invalidateQueries({ queryKey: anahtar.bildirimler }),
  ]);
}
export function useHocaEkle() {
  const tazele = useYonetimTazele();
  return useMutation({ mutationFn: (g: HocaGirdisi) => api.hocaEkle(g), onSuccess: tazele });
}
export function useHocaGuncelle() {
  const tazele = useYonetimTazele();
  return useMutation({ mutationFn: ({ id, ...g }: HocaGuncelleGirdisi & { id: string }) => api.hocaGuncelle(id, g), onSuccess: tazele });
}
export function useDanismanAta() {
  const tazele = useYonetimTazele();
  return useMutation({ mutationFn: (g: DanismanAtamaGirdisi) => api.danismanAta(g), onSuccess: tazele });
}
export function useStatuGuncelle() {
  const tazele = useYonetimTazele();
  return useMutation({ mutationFn: ({ no, ...g }: StatuGirdisi & { no: string }) => api.ogrenciStatusuGuncelle(no, g), onSuccess: tazele });
}
export function useEkDanismanlar() {
  const tazele = useYonetimTazele();
  return useMutation({ mutationFn: ({ no, ekler }: { no: string; ekler: EkDanisman[] }) => api.ekDanismanlarGuncelle(no, ekler), onSuccess: tazele });
}

export function useDanismanNotu(ogrenciNo: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (metin: string) => api.danismanNotuKaydet(ogrenciNo, metin),
    onSuccess: () => qc.invalidateQueries({ queryKey: anahtar.danismanOgrencileri }),
  });
}

// ---------- Öğrenci bilgileri, burslar ve burs kriterleri ----------
export function useProfilKaydet() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (g: ProfilGirdisi) => api.profilKaydet(g), onSuccess: (v) => qc.setQueryData(anahtar.bilgilerim, v) });
}
export function useBurslarKaydet() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (b: BursGirdisi[]) => api.burslarKaydet(b), onSuccess: (v) => qc.setQueryData(anahtar.bilgilerim, v) });
}
// Kriter değişince danışmanın listesindeki burs puanları da yeniden hesaplanır.
export function useBursKriterleriKaydet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (k: BursKriteri[]) => api.bursKriterleriKaydet(k),
    onSuccess: (v) => { qc.setQueryData(anahtar.bursKriterleri, v); void qc.invalidateQueries({ queryKey: anahtar.danismanOgrencileri }); },
  });
}

// ---------- Danışman: görüşmeye çağırma ve ofis saatleri ----------
export const useDavetEt = () => useMutation({ mutationFn: (g: { ogrenciNolar: string[]; mesaj?: string }) => api.ogrencileriDavetEt(g) });
export function useOfisGuncelle() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (g: { ofis: string; ofisSaatleri: OfisSaati[] }) => api.ofisGuncelle(g), onSuccess: () => qc.invalidateQueries({ queryKey: anahtar.oturum }) });
}

// ---------- İçerik, eşitleme ve erişim kayıtları (süper yönetici) ----------
function useKatalogYazma<G, S>(yaz: (g: G) => Promise<S>, ...anahtarlar: (readonly string[])[]) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: yaz, onSuccess: () => Promise.all(anahtarlar.map((k) => qc.invalidateQueries({ queryKey: k }))) });
}
// id yoksa ekler, varsa günceller.
export const useDuyuruKaydet = () => useKatalogYazma(({ id, ...g }: DuyuruGirdisi & { id?: string }) => (id ? api.duyuruGuncelle(id, g) : api.duyuruEkle(g)), anahtar.duyurular);
export const useDuyuruSil = () => useKatalogYazma((id: string) => api.duyuruSil(id), anahtar.duyurular);
export const useSssKaydet = () => useKatalogYazma(({ id, ...g }: SssGirdisi & { id?: string }) => (id ? api.sssGuncelle(id, g) : api.sssEkle(g)), anahtar.sss);
export const useSssSil = () => useKatalogYazma((id: string) => api.sssSil(id), anahtar.sss);
export const useKategoriKaydet = () => useKatalogYazma(({ id, ...g }: KategoriGirdisi & { id: string }) => api.kategoriGuncelle(id, g), anahtar.kategoriler);
export const useBirimIletisimleri = () => useQuery({ queryKey: anahtar.birimIletisim, queryFn: api.birimIletisimleri });
export const useBirimIletisimKaydet = () => useKatalogYazma((g: BirimIletisim) => api.birimIletisimKaydet(g), anahtar.birimIletisim, anahtar.kategoriler);
export const useEsitleme = () => useQuery({ queryKey: anahtar.esitleme, queryFn: api.esitlemeDurumu, refetchInterval: (q) => (q.state.data?.calisiyor ? 3_000 : 60_000) });
export function useEsitlemeCalistir() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.esitlemeCalistir(), onSettled: () => qc.invalidateQueries({ queryKey: ['yonetim'] }) });
}
export const useErisimKayitlari = (f: { ogrenciNo?: string; kisi?: string }) => useQuery({ queryKey: anahtar.erisimKayitlari(f), queryFn: () => api.erisimKayitlari(f), placeholderData: (o) => o });
