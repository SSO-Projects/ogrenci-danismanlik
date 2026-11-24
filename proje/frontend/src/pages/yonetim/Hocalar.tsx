// Süper yönetici: öğretim elemanı (hoca) kaydı. Liste + yandan açılan kayıt/düzenleme formu.
// Yeni kayıt yalnızca sistemde açık (pilot) birime yapılır. Danışmanlık yapan ve aktif olan hoca
// giriş ekranında danışman olarak görünür; danışanı olan hoca pasife alınamaz (önce aktarılmalı).
// ?yeni=1 formu açar, ?bolum=<id> listeyi o bölüme süzer.

import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { normallestir } from '@/core/metin';
import { GUN_ADLARI, UNVANLAR, bolumAdi, hocaDogrula, hocaTamAd, vekaletAktifMi, vekaletHatasi, type HocaHatalari } from '@/domain/yonetim';
import { isoGun } from '@/core/format';
import type { AkademikBirim, Hoca, HocaGirdisi, OfisSaati, Unvan, Vekalet } from '@/domain/tipler';
import { useBirimler, useHocaEkle, useHocaGuncelle, useHocalar } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Cekmece } from '@/components/Katman';
import { Ikon } from '@/components/Ikon';
import { useToast } from '@/components/Toast';
import { YonetimSayfasi } from './ortak';

export default function Hocalar() {
  return (
    <YonetimSayfasi baslik="Öğretim elemanları" aciklama="Öğretim elemanlarını kaydet, bilgilerini güncelle, danışmanlık yetkisini ve hesap durumunu yönet.">
      <Liste />
    </YonetimSayfasi>
  );
}

type Pencere = { tur: 'yeni' } | { tur: 'duzenle'; hoca: Hoca } | null;

function Liste() {
  const birimler = useBirimler();
  const hocalar = useHocalar();
  const [params, setParams] = useSearchParams();
  const [arama, setArama] = useState('');
  const [bolum, setBolum] = useState(params.get('bolum') ?? '');
  const [durum, setDurum] = useState<'' | 'aktif' | 'pasif'>('');
  const [pencere, setPencere] = useState<Pencere>(params.get('yeni') ? { tur: 'yeni' } : null);
  const q = normallestir(useDeferredValue(arama));

  const kapat = () => {
    setPencere(null);
    if (params.has('yeni')) { const p = new URLSearchParams(params); p.delete('yeni'); setParams(p, { replace: true }); }
  };

  const liste = useMemo(() => (hocalar.data ?? [])
    .filter((h) => !bolum || h.bolumId === bolum)
    .filter((h) => !durum || (durum === 'aktif') === h.aktif)
    .filter((h) => !q || normallestir(`${hocaTamAd(h)} ${h.eposta} ${h.ofis}`).includes(q)),
  [hocalar.data, bolum, durum, q]);

  const hata = birimler.error ?? hocalar.error;
  if (hata) return <HataKutusu hata={hata} />;
  if (!birimler.data || !hocalar.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const bolumler = birimler.data.filter((b) => b.aktif).flatMap((b) => b.bolumler);
  return (
    <>
      <div className="kart">
        <div className="arac-cubugu">
          <label className="gizli-metin" htmlFor="h-ara">Öğretim elemanı ara</label>
          <input className="girdi" id="h-ara" type="search" placeholder="Ad, e-posta ya da ofiste ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
          <label className="gizli-metin" htmlFor="h-bolum">Bölüm</label>
          <select className="secim" id="h-bolum" value={bolum} onChange={(e) => setBolum(e.target.value)}>
            <option value="">Tüm bölümler</option>
            {bolumler.map((b) => <option key={b.id} value={b.id}>{b.ad}</option>)}
          </select>
          <label className="gizli-metin" htmlFor="h-durum">Durum</label>
          <select className="secim" id="h-durum" value={durum} onChange={(e) => setDurum(e.target.value as typeof durum)}>
            <option value="">Tüm durumlar</option>
            <option value="aktif">Aktif</option>
            <option value="pasif">Pasif</option>
          </select>
          <button type="button" className="btn btn--mavi btn--sm" onClick={() => setPencere({ tur: 'yeni' })}><Ikon ad="arti" /> Yeni öğretim elemanı</button>
        </div>

        {liste.length ? (
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Öğretim elemanı</th><th>Bölüm</th><th>Ofis ve ofis saatleri</th><th>Danışan</th><th>Durum</th><th><span className="gizli-metin">İşlem</span></th></tr></thead>
            <tbody>
              {liste.map((h) => (
                <tr key={h.id}>
                  <td><span className="tablo__ana">{hocaTamAd(h)}</span><div className="tablo__alt">{h.eposta}{h.telefon ? ` · ${h.telefon}` : ''}</div></td>
                  <td>{bolumAdi(birimler.data, h.birimId, h.bolumId)}</td>
                  <td>{h.ofis}<div className="tablo__alt">{ofisSaatiOzeti(h.ofisSaatleri)}</div></td>
                  <td>{h.danismanlik ? h.danisanSayisi : '—'}</td>
                  <td>
                    <div className="bekleyen-rozetler">
                      {h.aktif ? <Rozet ton="basari" duz>Aktif</Rozet> : <Rozet ton="notr" duz>Pasif</Rozet>}
                      {h.danismanlik ? <Rozet ton="bilgi" duz>Danışman</Rozet> : null}
                      {h.bolumBaskani ? <Rozet ton="mor" duz>Bölüm başkanı</Rozet> : null}
                    </div>
                    {h.vekalet && vekaletAktifMi(h.vekalet) ? (
                      <div className="tablo__alt uyari-metin">İzinde ({h.vekalet.neden}) · vekil: {hocaTamAd(hocalar.data.find((x) => x.id === h.vekalet!.vekilId) ?? h)} · {h.vekalet.bit.split('-').reverse().join('.')} tarihine kadar</div>
                    ) : null}
                  </td>
                  <td><button type="button" className="btn btn--cizgi btn--sm" onClick={() => setPencere({ tur: 'duzenle', hoca: h })} aria-label={`${hocaTamAd(h)}: düzenle`}>Düzenle</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Bos ikon="kisiler" baslik="Bu filtrede öğretim elemanı yok" />}
      </div>

      <Cekmece acik={!!pencere} onKapat={kapat} baslik={pencere?.tur === 'duzenle' ? hocaTamAd(pencere.hoca) : 'Yeni öğretim elemanı'}>
        {pencere ? (
          <HocaFormu key={pencere.tur === 'duzenle' ? pencere.hoca.id : 'yeni'} birimler={birimler.data} hocalar={hocalar.data}
            hoca={pencere.tur === 'duzenle' ? pencere.hoca : undefined} varsayilanBolum={bolum} onBitti={kapat} />
        ) : null}
      </Cekmece>
    </>
  );
}

export const ofisSaatiOzeti = (s: OfisSaati[]) => s.length ? s.map((x) => `${GUN_ADLARI[x.gun]?.slice(0, 3)} ${x.bas}–${x.bit}`).join(', ') : 'Ofis saati yok';

interface FormOzellik { birimler: AkademikBirim[]; hocalar: Hoca[]; hoca?: Hoca; varsayilanBolum?: string; onBitti: () => void }

function HocaFormu({ birimler, hocalar, hoca, varsayilanBolum = '', onBitti }: FormOzellik) {
  const aktifBirimler = birimler.filter((b) => b.aktif);
  const [g, setG] = useState<HocaGirdisi & { aktif: boolean }>(() => hoca
    ? { unvan: hoca.unvan, ad: hoca.ad, soyad: hoca.soyad, eposta: hoca.eposta, telefon: hoca.telefon ?? '', birimId: hoca.birimId, bolumId: hoca.bolumId, ofis: hoca.ofis, ofisSaatleri: hoca.ofisSaatleri, danismanlik: hoca.danismanlik, bolumBaskani: hoca.bolumBaskani, aktif: hoca.aktif }
    : { unvan: 'Dr. Öğr. Üyesi', ad: '', soyad: '', eposta: '', telefon: '', birimId: aktifBirimler[0]?.id ?? '', bolumId: varsayilanBolum, ofis: '', ofisSaatleri: [{ gun: 1, bas: '10:00', bit: '12:00' }], danismanlik: true, bolumBaskani: false, aktif: true });
  const [vekaletAcik, setVekaletAcik] = useState(!!hoca?.vekalet);
  const [vekalet, setVekalet] = useState<Vekalet>(() => hoca?.vekalet ?? { vekilId: '', bas: isoGun(new Date()), bit: isoGun(new Date(Date.now() + 14 * 86400e3)), neden: '' });
  const [hatalar, setHatalar] = useState<HocaHatalari & { vekalet?: string }>({});
  const [sunucuHatasi, setSunucuHatasi] = useState('');
  const ekle = useHocaEkle();
  const guncelle = useHocaGuncelle();
  const toast = useToast();
  const bekliyor = ekle.isPending || guncelle.isPending;

  const degis = <K extends keyof typeof g>(alan: K, deger: (typeof g)[K]) => {
    setG((x) => ({ ...x, [alan]: deger }));
    setHatalar(({ [alan as keyof HocaHatalari]: _, ...kalan }) => { void _; return kalan; });
  };
  const saatDegis = (i: number, s: Partial<OfisSaati>) => degis('ofisSaatleri', g.ofisSaatleri.map((x, j) => (j === i ? { ...x, ...s } : x)));
  const bolumler = birimler.find((b) => b.id === g.birimId)?.bolumler ?? [];
  const vekilAdaylari = hocalar.filter((x) => x.id !== hoca?.id && x.aktif && x.danismanlik);
  const mevcutBaskan = hocalar.find((x) => x.id !== hoca?.id && x.aktif && x.bolumBaskani && x.birimId === g.birimId && x.bolumId === g.bolumId);
  const vekaletDegis = (v: Partial<Vekalet>) => { setVekalet((x) => ({ ...x, ...v })); setHatalar(({ vekalet: _v, ...k }) => { void _v; return k; }); };

  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    const digerleri = hocalar.filter((h) => h.id !== hoca?.id).map((h) => h.eposta);
    const h: HocaHatalari & { vekalet?: string } = hocaDogrula(g, birimler, digerleri);
    if (hoca && vekaletAcik) {
      const vh = vekaletHatasi(vekalet, hoca.id, vekilAdaylari.map((x) => x.id));
      if (vh) h.vekalet = vh;
    }
    setHatalar(h);
    setSunucuHatasi('');
    const ilk = Object.keys(h)[0];
    if (ilk) { document.getElementById(`hf-${ilk}`)?.focus(); return; }
    const secenek = {
      onSuccess: () => { toast(hoca ? 'Öğretim elemanı güncellendi' : `${hocaTamAd(g)} kaydedildi`); onBitti(); },
      onError: (err: unknown) => setSunucuHatasi(hataMesaji(err)),
    };
    if (hoca) guncelle.mutate({ ...g, id: hoca.id, vekalet: vekaletAcik ? vekalet : null }, secenek);
    else { const { aktif: _a, ...yeni } = g; void _a; ekle.mutate(yeni, secenek); }
  };

  const alan = (id: keyof HocaHatalari) => ({ id: `hf-${id}`, 'aria-invalid': !!hatalar[id], 'aria-describedby': hatalar[id] ? `hf-${id}-hata` : undefined });
  const Hata = ({ id }: { id: keyof HocaHatalari }) => hatalar[id] ? <span className="alan__hata" id={`hf-${id}-hata`}>{hatalar[id]}</span> : null;

  return (
    <form className="hoca-form" onSubmit={gonder} noValidate>
      <fieldset className="hoca-form__bolum">
        <legend>Kimlik ve iletişim</legend>
        <div className="form-izgara">
          <div className="alan">
            <label htmlFor="hf-unvan">Unvan</label>
            <select className="secim" {...alan('unvan')} value={g.unvan} onChange={(e) => degis('unvan', e.target.value as Unvan)}>
              {UNVANLAR.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
          <div className="alan"><label htmlFor="hf-ad">Ad</label><input className="girdi" {...alan('ad')} autoComplete="off" value={g.ad} onChange={(e) => degis('ad', e.target.value)} /><Hata id="ad" /></div>
          <div className="alan"><label htmlFor="hf-soyad">Soyad</label><input className="girdi" {...alan('soyad')} autoComplete="off" value={g.soyad} onChange={(e) => degis('soyad', e.target.value)} /><Hata id="soyad" /></div>
          <div className="alan"><label htmlFor="hf-eposta">Kurumsal e-posta</label><input className="girdi" type="email" {...alan('eposta')} autoComplete="off" placeholder="ad.soyad@selcuk.edu.tr" value={g.eposta} onChange={(e) => degis('eposta', e.target.value)} /><Hata id="eposta" /></div>
          <div className="alan"><label htmlFor="hf-telefon">Dahili / telefon <span className="alan__ipucu">(isteğe bağlı)</span></label><input className="girdi" type="tel" {...alan('telefon')} value={g.telefon ?? ''} onChange={(e) => degis('telefon', e.target.value)} /><Hata id="telefon" /></div>
        </div>
      </fieldset>

      <fieldset className="hoca-form__bolum">
        <legend>Birim ve ofis</legend>
        <div className="form-izgara">
          <div className="alan">
            <label htmlFor="hf-birimId">Fakülte</label>
            <select className="secim" {...alan('birimId')} value={g.birimId} onChange={(e) => { degis('birimId', e.target.value); degis('bolumId', ''); }}>
              {aktifBirimler.map((b) => <option key={b.id} value={b.id}>{b.ad}</option>)}
            </select>
            <span className="alan__ipucu">Şimdilik yalnızca pilot fakülte açık.</span><Hata id="birimId" />
          </div>
          <div className="alan">
            <label htmlFor="hf-bolumId">Bölüm</label>
            <select className="secim" {...alan('bolumId')} value={g.bolumId} onChange={(e) => degis('bolumId', e.target.value)}>
              <option value="">Seç…</option>
              {bolumler.map((b) => <option key={b.id} value={b.id}>{b.ad}</option>)}
            </select>
            <Hata id="bolumId" />
          </div>
          <div className="alan"><label htmlFor="hf-ofis">Ofis</label><input className="girdi" {...alan('ofis')} placeholder="Teknoloji Fakültesi B Blok, Oda 214" value={g.ofis} onChange={(e) => degis('ofis', e.target.value)} /><Hata id="ofis" /></div>
        </div>
      </fieldset>

      <fieldset className="hoca-form__bolum">
        <legend>Danışmanlık</legend>
        <label className="onay">
          <input type="checkbox" checked={g.danismanlik} onChange={(e) => degis('danismanlik', e.target.checked)} />
          <span><b>Akademik danışmanlık yapar.</b> Öğrenci atanabilir, giriş ekranında danışman olarak görünür, öğrenciler ofis saatlerinden randevu alır.</span>
        </label>
        <div className="ofis-saatleri" id="hf-ofisSaatleri" tabIndex={-1} aria-describedby={hatalar.ofisSaatleri ? 'hf-ofisSaatleri-hata' : undefined}>
          <span className="ofis-saatleri__baslik">Ofis saatleri</span>
          {g.ofisSaatleri.map((s, i) => (
            <div className="ofis-saatleri__satir" key={i}>
              <label className="gizli-metin" htmlFor={`hf-gun-${i}`}>{i + 1}. ofis saati günü</label>
              <select className="secim" id={`hf-gun-${i}`} value={s.gun} onChange={(e) => saatDegis(i, { gun: Number(e.target.value) })}>
                {Object.entries(GUN_ADLARI).map(([n, ad]) => <option key={n} value={n}>{ad}</option>)}
              </select>
              <label className="gizli-metin" htmlFor={`hf-bas-${i}`}>{i + 1}. ofis saati başlangıç</label>
              <input className="girdi" type="time" id={`hf-bas-${i}`} value={s.bas} step={600} onChange={(e) => saatDegis(i, { bas: e.target.value })} />
              <span aria-hidden="true">–</span>
              <label className="gizli-metin" htmlFor={`hf-bit-${i}`}>{i + 1}. ofis saati bitiş</label>
              <input className="girdi" type="time" id={`hf-bit-${i}`} value={s.bit} step={600} onChange={(e) => saatDegis(i, { bit: e.target.value })} />
              <button type="button" className="kapat" aria-label={`${i + 1}. ofis saatini sil`} onClick={() => degis('ofisSaatleri', g.ofisSaatleri.filter((_, j) => j !== i))}><Ikon ad="kapat" /></button>
            </div>
          ))}
          <button type="button" className="btn btn--cizgi btn--sm" onClick={() => degis('ofisSaatleri', [...g.ofisSaatleri, { gun: 1, bas: '10:00', bit: '11:00' }])}><Ikon ad="arti" /> Ofis saati ekle</button>
          <Hata id="ofisSaatleri" />
        </div>
      </fieldset>

      <fieldset className="hoca-form__bolum">
        <legend>İdari görev</legend>
        <label className="onay">
          <input type="checkbox" checked={g.bolumBaskani} onChange={(e) => degis('bolumBaskani', e.target.checked)} />
          <span><b>Bölüm başkanı.</b> Dilekçelerdeki "Bölüm Başkanlığı" onay adımlarını işler. Bölümde en fazla bir başkan olur; başkan önceki adımı kendisi onayladıysa o adım fakülte yöneticisine düşer.</span>
        </label>
        {g.bolumBaskani && mevcutBaskan ? <NotKutusu tur="sari" ikon="uyari">Bu bölümün başkanı şu an {hocaTamAd(mevcutBaskan)}. Kaydetmeden önce onun başkanlığını kaldır.</NotKutusu> : null}
      </fieldset>

      {hoca ? (
        <fieldset className="hoca-form__bolum">
          <legend>İzin ve vekâlet</legend>
          <label className="onay">
            <input type="checkbox" checked={vekaletAcik} onChange={(e) => { setVekaletAcik(e.target.checked); setHatalar(({ vekalet: _v, ...k }) => { void _v; return k; }); }} />
            <span><b>Süreli vekil danışman tanımla.</b> Uzun izin, görevlendirme ya da rapor süresince onaylar ve randevular vekilden yürür. Vekil asıl danışmanın notlarını görmez; süre bitince vekâlet kendiliğinden kalkar.</span>
          </label>
          {vekaletAcik ? (
            <div className="form-izgara" id="hf-vekalet" tabIndex={-1}>
              <div className="alan">
                <label htmlFor="hf-vekil">Vekil danışman</label>
                <select className="secim" id="hf-vekil" value={vekalet.vekilId} onChange={(e) => vekaletDegis({ vekilId: e.target.value })}>
                  <option value="">Seç…</option>
                  {vekilAdaylari.map((x) => <option key={x.id} value={x.id}>{hocaTamAd(x)} · {bolumAdi(birimler, x.birimId, x.bolumId)}</option>)}
                </select>
              </div>
              <div className="alan"><label htmlFor="hf-vbas">Başlangıç</label><input className="girdi" type="date" id="hf-vbas" value={vekalet.bas} onChange={(e) => vekaletDegis({ bas: e.target.value })} /></div>
              <div className="alan"><label htmlFor="hf-vbit">Bitiş</label><input className="girdi" type="date" id="hf-vbit" value={vekalet.bit} min={vekalet.bas} onChange={(e) => vekaletDegis({ bit: e.target.value })} /></div>
              <div className="alan"><label htmlFor="hf-vneden">Neden</label><input className="girdi" id="hf-vneden" placeholder="Doğum izni, yurt dışı görevlendirme…" value={vekalet.neden} onChange={(e) => vekaletDegis({ neden: e.target.value })} /></div>
            </div>
          ) : null}
          {hatalar.vekalet ? <span className="alan__hata" id="hf-vekalet-hata">{hatalar.vekalet}</span> : null}
        </fieldset>
      ) : null}

      {hoca ? (
        <fieldset className="hoca-form__bolum">
          <legend>Hesap durumu</legend>
          <label className="onay">
            <input type="checkbox" checked={g.aktif} onChange={(e) => degis('aktif', e.target.checked)} />
            <span><b>Hesap aktif.</b> Pasif hesap giriş yapamaz ve atama listelerinde görünmez; kayıt ve geçmişi silinmez.</span>
          </label>
          {hoca.danisanSayisi && (!g.aktif || !g.danismanlik)
            ? <NotKutusu tur="sari" ikon="uyari">{hoca.danisanSayisi} danışan öğrencisi var. Pasife almadan ya da danışmanlıktan çıkarmadan önce öğrencilerini Danışman ataması sayfasından başka bir danışmana aktar.</NotKutusu>
            : null}
        </fieldset>
      ) : null}

      {sunucuHatasi ? <HataKutusu hata={new Error(sunucuHatasi)} /> : null}
      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={onBitti}>Vazgeç</button>
        <button type="submit" className="btn btn--mavi" disabled={bekliyor}><Ikon ad="tik" /> {hoca ? 'Kaydet' : 'Öğretim elemanını kaydet'}</button>
      </div>
    </form>
  );
}
