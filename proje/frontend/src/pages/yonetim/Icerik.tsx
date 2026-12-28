// Süper yöneticinin içerik sayfası: duyurular, sık sorulan sorular, konuların yanıt süresi ve
// birimlerin haber alacağı e-posta adresleri. Değişiklik öğrencide hemen görünür.

import { useState, type FormEvent, type ReactNode } from 'react';
import { tarih } from '@/core/format';
import type { BirimIletisim, Duyuru, Kategori, Sss } from '@/domain/tipler';
import {
  useBirimIletisimKaydet, useBirimIletisimleri, useDuyuruKaydet, useDuyuruSil, useDuyurular, useKategoriKaydet, useKategoriler, useSss, useSssKaydet, useSssSil,
} from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { Modal } from '@/components/Katman';
import { useToast } from '@/components/Toast';
import { YonetimSayfasi } from './ortak';

export default function Icerik() {
  return (
    <YonetimSayfasi baslik="İçerik" aciklama="Öğrencinin gördüğü duyuruları, sık sorulan soruları ve konu ayarlarını düzenle.">
      <Duyurular />
      <Sorular />
      <Konular />
      <Birimler />
    </YonetimSayfasi>
  );
}

function Bolum({ id, baslik, aciklama, aksiyon, children }: { id: string; baslik: string; aciklama?: string; aksiyon?: ReactNode; children: ReactNode }) {
  return (
    <section className="kart" aria-labelledby={id}>
      <div className="kart__bas"><h2 id={id}>{baslik}</h2>{aksiyon}</div>
      {aciklama ? <p className="icerik-aciklama">{aciklama}</p> : null}
      {children}
    </section>
  );
}

const Yukleme = ({ hata }: { hata: unknown }) => (hata ? <HataKutusu hata={hata} /> : <Iskelet satir={3} />);

// Silme iki adımlı: ilk tıklama onay ister.
function SilDugmesi({ ad, onSil, bekliyor }: { ad: string; onSil: () => void; bekliyor: boolean }) {
  const [onay, setOnay] = useState(false);
  if (!onay) return <button type="button" className="btn btn--cizgi btn--sm" aria-label={`${ad}: sil`} onClick={() => setOnay(true)}>Sil</button>;
  return (
    <>
      <button type="button" className="btn btn--tehlike btn--sm" disabled={bekliyor} onClick={onSil}>Silmeyi onayla</button>
      <button type="button" className="btn-baglanti" onClick={() => setOnay(false)}>Vazgeç</button>
    </>
  );
}

function FormAlti({ bekliyor, hata, onKapat }: { bekliyor: boolean; hata: unknown; onKapat: () => void }) {
  return (
    <>
      {hata ? <HataKutusu hata={hata} /> : null}
      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={onKapat}>Vazgeç</button>
        <button type="submit" className="btn btn--mavi" disabled={bekliyor}><Ikon ad="tik" /> Kaydet</button>
      </div>
    </>
  );
}

// ---------- Duyurular ----------
const TURLER: Record<Duyuru['tur'], string> = { duyuru: 'Duyuru', takvim: 'Akademik takvim' };

function Duyurular() {
  const { data, error } = useDuyurular();
  const sil = useDuyuruSil();
  const toast = useToast();
  const [form, setForm] = useState<Duyuru | 'yeni' | null>(null);
  return (
    <Bolum id="ic-duyuru" baslik="Duyurular" aksiyon={<button type="button" className="btn btn--mavi btn--sm" onClick={() => setForm('yeni')}><Ikon ad="arti" /> Duyuru ekle</button>}>
      {!data ? <Yukleme hata={error} /> : data.length ? (
        <ul className="icerik-liste">
          {data.map((d) => (
            <li key={d.id}>
              <div><b>{d.baslik}</b><small>{TURLER[d.tur]} · {tarih(d.tarih)}</small><p>{d.ozet}</p></div>
              <div className="icerik-liste__islem">
                <button type="button" className="btn btn--cizgi btn--sm" aria-label={`${d.baslik}: düzenle`} onClick={() => setForm(d)}>Düzenle</button>
                <SilDugmesi ad={d.baslik} bekliyor={sil.isPending} onSil={() => sil.mutate(d.id, { onSuccess: () => toast('Duyuru silindi'), onError: (e) => toast(hataMesaji(e), 'hata') })} />
              </div>
            </li>
          ))}
        </ul>
      ) : <Bos ikon="zil" baslik="Yayında duyuru yok" />}
      <Modal acik={!!form} onKapat={() => setForm(null)} baslik={form === 'yeni' ? 'Duyuru ekle' : 'Duyuruyu düzenle'}>
        {form ? <DuyuruFormu duyuru={form === 'yeni' ? undefined : form} onKapat={() => setForm(null)} /> : null}
      </Modal>
    </Bolum>
  );
}

const gunMetni = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function DuyuruFormu({ duyuru, onKapat }: { duyuru?: Duyuru; onKapat: () => void }) {
  const kaydet = useDuyuruKaydet();
  const toast = useToast();
  const [g, setG] = useState({ tur: duyuru?.tur ?? 'duyuru' as Duyuru['tur'], gun: gunMetni(duyuru ? new Date(duyuru.tarih) : new Date()), baslik: duyuru?.baslik ?? '', ozet: duyuru?.ozet ?? '' });
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    const { gun, ...kalan } = g;
    // Öğlen saati: saat dilimi farkı günü kaydırmasın.
    kaydet.mutate({ ...kalan, tarih: gun ? new Date(`${gun}T12:00:00`).toISOString() : '', id: duyuru?.id }, { onSuccess: () => { toast('Duyuru kaydedildi'); onKapat(); } });
  };
  return (
    <form onSubmit={gonder} noValidate>
      <div className="form-izgara">
        <div className="alan"><label htmlFor="df-tur">Tür</label>
          <select className="secim" id="df-tur" value={g.tur} onChange={(e) => setG({ ...g, tur: e.target.value as Duyuru['tur'] })}>
            {Object.entries(TURLER).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
          </select></div>
        <div className="alan"><label htmlFor="df-tarih">Tarih</label><input className="girdi" type="date" id="df-tarih" value={g.gun} onChange={(e) => setG({ ...g, gun: e.target.value })} /></div>
      </div>
      <div className="alan"><label htmlFor="df-baslik">Başlık</label><input className="girdi" id="df-baslik" maxLength={160} value={g.baslik} onChange={(e) => setG({ ...g, baslik: e.target.value })} /></div>
      <div className="alan"><label htmlFor="df-ozet">Metin</label><textarea className="metin-alani" id="df-ozet" maxLength={600} value={g.ozet} onChange={(e) => setG({ ...g, ozet: e.target.value })} /></div>
      <FormAlti bekliyor={kaydet.isPending} hata={kaydet.error} onKapat={onKapat} />
    </form>
  );
}

// ---------- Sık sorulan sorular ----------
function Sorular() {
  const sss = useSss();
  const kategoriler = useKategoriler();
  const sil = useSssSil();
  const toast = useToast();
  const [konu, setKonu] = useState('');
  const [form, setForm] = useState<Sss | 'yeni' | null>(null);
  const liste = (sss.data ?? []).filter((s) => !konu || s.kategoriId === konu);
  const konuAdi = (id: string) => kategoriler.data?.find((k) => k.id === id)?.ad ?? id;
  return (
    <Bolum id="ic-sss" baslik="Sık sorulan sorular" aksiyon={<button type="button" className="btn btn--mavi btn--sm" onClick={() => setForm('yeni')}><Ikon ad="arti" /> Soru ekle</button>}>
      {!sss.data || !kategoriler.data ? <Yukleme hata={sss.error ?? kategoriler.error} /> : (
        <>
          <div className="arac-cubugu">
            <label className="gizli-metin" htmlFor="sss-konu">Konu</label>
            <select className="secim" id="sss-konu" value={konu} onChange={(e) => setKonu(e.target.value)}>
              <option value="">Tüm konular ({sss.data.length} soru)</option>
              {kategoriler.data.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}
            </select>
          </div>
          {liste.length ? (
            <ul className="icerik-liste">
              {liste.map((s) => (
                <li key={s.id}>
                  <div><b>{s.soru}</b><small>{konuAdi(s.kategoriId)}</small><p>{s.cevap}</p></div>
                  <div className="icerik-liste__islem">
                    <button type="button" className="btn btn--cizgi btn--sm" aria-label={`${s.soru}: düzenle`} onClick={() => setForm(s)}>Düzenle</button>
                    <SilDugmesi ad={s.soru} bekliyor={sil.isPending} onSil={() => sil.mutate(s.id, { onSuccess: () => toast('Soru silindi'), onError: (e) => toast(hataMesaji(e), 'hata') })} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <Bos ikon="kitap" baslik="Bu konuda soru yok" />}
          <Modal acik={!!form} onKapat={() => setForm(null)} baslik={form === 'yeni' ? 'Soru ekle' : 'Soruyu düzenle'}>
            {form ? <SssFormu soru={form === 'yeni' ? undefined : form} varsayilanKonu={konu} kategoriler={kategoriler.data} onKapat={() => setForm(null)} /> : null}
          </Modal>
        </>
      )}
    </Bolum>
  );
}

function SssFormu({ soru, varsayilanKonu, kategoriler, onKapat }: { soru?: Sss; varsayilanKonu: string; kategoriler: Kategori[]; onKapat: () => void }) {
  const kaydet = useSssKaydet();
  const toast = useToast();
  const [g, setG] = useState({ kategoriId: soru?.kategoriId ?? varsayilanKonu, soru: soru?.soru ?? '', cevap: soru?.cevap ?? '' });
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    kaydet.mutate({ ...g, id: soru?.id }, { onSuccess: () => { toast('Soru kaydedildi'); onKapat(); } });
  };
  return (
    <form onSubmit={gonder} noValidate>
      <div className="alan"><label htmlFor="sf-konu">Konu</label>
        <select className="secim" id="sf-konu" value={g.kategoriId} onChange={(e) => setG({ ...g, kategoriId: e.target.value })}>
          <option value="">Seç…</option>
          {kategoriler.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}
        </select></div>
      <div className="alan"><label htmlFor="sf-soru">Soru</label><input className="girdi" id="sf-soru" maxLength={300} value={g.soru} onChange={(e) => setG({ ...g, soru: e.target.value })} /></div>
      <div className="alan"><label htmlFor="sf-cevap">Cevap</label><textarea className="metin-alani" id="sf-cevap" maxLength={3000} value={g.cevap} onChange={(e) => setG({ ...g, cevap: e.target.value })} /></div>
      <FormAlti bekliyor={kaydet.isPending} hata={kaydet.error} onKapat={onKapat} />
    </form>
  );
}

// ---------- Konular ----------
function Konular() {
  const { data, error } = useKategoriler();
  const [form, setForm] = useState<Kategori | null>(null);
  return (
    <Bolum id="ic-konu" baslik="Konular ve yanıt süreleri" aciklama="Yeni süre yalnızca bundan sonra açılan taleplere uygulanır.">
      {!data ? <Yukleme hata={error} /> : (
        <div className="tablo-sar"><table className="tablo">
          <thead><tr><th>Konu</th><th>Birim</th><th>Yanıt süresi</th><th><span className="gizli-metin">İşlem</span></th></tr></thead>
          <tbody>
            {data.map((k) => (
              <tr key={k.id}>
                <td><span className="tablo__ana">{k.ad}</span> {k.gizli ? <Rozet ton="mor" duz>Gizli</Rozet> : null}<div className="tablo__alt">{k.ozet}</div></td>
                <td>{k.birim}</td>
                <td>{k.slaGun} iş günü</td>
                <td><button type="button" className="btn btn--cizgi btn--sm" aria-label={`${k.ad}: düzenle`} onClick={() => setForm(k)}>Düzenle</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <Modal acik={!!form} onKapat={() => setForm(null)} baslik={form?.ad ?? ''}>{form ? <KonuFormu konu={form} onKapat={() => setForm(null)} /> : null}</Modal>
    </Bolum>
  );
}

function KonuFormu({ konu, onKapat }: { konu: Kategori; onKapat: () => void }) {
  const kaydet = useKategoriKaydet();
  const toast = useToast();
  const [sla, setSla] = useState(String(konu.slaGun));
  const [ozet, setOzet] = useState(konu.ozet);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    kaydet.mutate({ id: konu.id, slaGun: Math.trunc(Number(sla)) || 0, ozet }, { onSuccess: () => { toast('Konu kaydedildi'); onKapat(); } });
  };
  return (
    <form onSubmit={gonder} noValidate>
      <div className="alan"><label htmlFor="kf-sla">Yanıt süresi (iş günü)</label><input className="girdi" id="kf-sla" type="number" min={1} max={30} value={sla} onChange={(e) => setSla(e.target.value)} /></div>
      <div className="alan"><label htmlFor="kf-ozet">Özet</label><textarea className="metin-alani" id="kf-ozet" maxLength={300} value={ozet} onChange={(e) => setOzet(e.target.value)} /></div>
      <FormAlti bekliyor={kaydet.isPending} hata={kaydet.error} onKapat={onKapat} />
    </form>
  );
}

// ---------- Birim adresleri ----------
function Birimler() {
  const { data, error } = useBirimIletisimleri();
  const kategoriler = useKategoriler();
  const gizliBirimler = new Set((kategoriler.data ?? []).filter((k) => k.gizli).map((k) => k.birim));
  const eksik = (data ?? []).filter((b) => gizliBirimler.has(b.birim) && !b.eposta);
  return (
    <Bolum id="ic-birim" baslik="Birim e-postaları" aciklama="Gizli ya da birime yönlendirilen taleplerde bu adrese haber gider. İletide talebin içeriği yer almaz.">
      {eksik.length ? (
        <div className="icerik-uyari"><NotKutusu tur="sari" ikon="uyari"><b>{eksik.map((b) => b.birim).join(', ')}</b> için adres yok. Bu birimlere açılan gizli talepleri kimse görmez; öğrenciye birime doğrudan başvurması söylenir.</NotKutusu></div>
      ) : null}
      {!data ? <Yukleme hata={error} /> : <ul className="icerik-liste">{data.map((b) => <BirimSatiri key={`${b.birim}:${b.eposta ?? ''}`} b={b} gizli={gizliBirimler.has(b.birim)} />)}</ul>}
    </Bolum>
  );
}

function BirimSatiri({ b, gizli }: { b: BirimIletisim; gizli: boolean }) {
  const kaydet = useBirimIletisimKaydet();
  const toast = useToast();
  const [eposta, setEposta] = useState(b.eposta ?? '');
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    kaydet.mutate({ birim: b.birim, eposta }, { onSuccess: () => toast(eposta.trim() ? `${b.birim}: adres kaydedildi` : `${b.birim}: adres kaldırıldı`), onError: (x) => toast(hataMesaji(x), 'hata') });
  };
  return (
    <li>
      <div><b>{b.birim}</b>{gizli ? <small>Gizli talepler bu birime gelir</small> : null}</div>
      <form className="icerik-liste__islem" onSubmit={gonder} noValidate>
        <input className="girdi" type="email" aria-label={`${b.birim} e-posta adresi`} placeholder="birim@selcuk.edu.tr" value={eposta} onChange={(e) => setEposta(e.target.value)} />
        <button type="submit" className="btn btn--cizgi btn--sm" disabled={kaydet.isPending || eposta.trim() === (b.eposta ?? '')}>Kaydet</button>
      </form>
    </li>
  );
}
