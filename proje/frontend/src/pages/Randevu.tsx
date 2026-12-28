// Randevu: danışmanın ofis saatlerinden üretilen 20 dakikalık slotlar.
// Slot seç → konu ve görüşme türü → onay. Yan panelde yaklaşan randevular.

import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { ayKisa, gunAdi, gunNo, saat, tarih, tarihSaat } from '@/core/format';
import { basHarfler } from '@/core/metin';
import { GORUSME_TURLERI } from '@/domain/randevu';
import type { GorusmeTuru, Kategori } from '@/domain/tipler';
import { useKategoriler, useOturum, useRandevuIptal, useRandevuOlustur, useRandevular, useSlotlar } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { Bos, HataKutusu, Iskelet, NotKutusu } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import { AdimTakip } from '@/components/Illustrasyonlar';

export default function Randevu() {
  return (
    <>
      <SayfaBasligi baslik="Danışman Randevusu" kirinti="Randevu Al" aciklama="Danışmanının ofis saatlerinden sana uygun olanı seç." />
      <RolKapisi rol="ogrenci"><div className="kap sayfa-govde"><RandevuDuzeni /></div></RolKapisi>
    </>
  );
}

function RandevuDuzeni() {
  const slotlar = useSlotlar();
  const oturum = useOturum();
  const kategoriler = useKategoriler();
  const [secili, setSecili] = useState<string | null>(null);

  if (slotlar.error) return <HataKutusu hata={slotlar.error} />;
  if (!slotlar.data || !kategoriler.data) return <div className="kart"><Iskelet satir={6} /></div>;
  const d = slotlar.data.danisman;
  const vekil = oturum.data?.vekilDanisman;

  const sec = (bas: string) => {
    setSecili(bas);
    if (matchMedia('(max-width: 980px)').matches) document.getElementById('randevu-form-kart')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="iki-sutun">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {vekil ? (
          <NotKutusu tur="sari" ikon="bilgi">
            Danışmanın {vekil.bit.split('-').reverse().join('.')} tarihine kadar izinde. Randevular bu sürede vekil danışmanın <b>{vekil.ad}</b> ofis saatlerinden alınır.
          </NotKutusu>
        ) : null}
        <div className="kart"><div className="kart__govde danisman-kart">
          <span className="avatar" aria-hidden="true">{basHarfler(d.ad)}</span>
          <div>
            <b style={{ color: 'var(--metin)', display: 'block' }}>{d.ad}</b>
            <span style={{ fontSize: 'var(--fs-sm)' }}>{d.bolum} · Akademik Danışman</span>
            <div className="meta" style={{ marginTop: 6 }}><span><Ikon ad="konum" />{d.ofis || 'Ofis bilgisi girilmedi'}</span><span><Ikon ad="eposta" />{d.eposta}</span></div>
          </div>
        </div></div>
        <div className="kart">
          <div className="kart__bas"><h2>Uygun saatler</h2><span style={{ fontSize: 'var(--fs-xs)', color: 'var(--metin-ince)' }}>20 dakikalık görüşmeler</span></div>
          <div className="kart__govde">
            {!d.ofisSaatleri.length ? <NotKutusu tur="sari" ikon="bilgi">Danışmanın henüz ofis saati girmedi. Şimdilik {d.eposta} adresine yaz ya da soru sor.</NotKutusu> : null}
            <div className="gun-seritleri">
              {slotlar.data.gunler.map((g) => (
                <div className="gun" key={g.tarih}>
                  <div className="gun__bas"><b>{gunNo(g.tarih)} {ayKisa(g.tarih)}</b><span>{gunAdi(g.tarih)}</span></div>
                  <div className="gun__slotlar">
                    {g.slotlar.length ? g.slotlar.map((s) => (
                      <button key={s.bas} type="button" className="slot" disabled={s.dolu} aria-pressed={s.bas === secili}
                        aria-label={`${tarih(s.bas)} ${saat(s.bas)}${s.dolu ? ' dolu' : ''}`} onClick={() => sec(s.bas)}>
                        {saat(s.bas)}
                      </button>
                    )) : <span className="gun__bos">Ofis saati yok</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <aside className="yapiskan">
        <div className="kart" id="randevu-form-kart">
          {secili ? <RandevuFormu bas={secili} kategoriler={kategoriler.data} onTamam={() => setSecili(null)} />
            : <div className="kart__govde"><Bos gorsel={<AdimTakip />} baslik="Bir saat seç" metin="Soldaki takvimden sana uygun bir saati seçerek başla." /></div>}
        </div>
        <Randevularim kategoriler={kategoriler.data} />
      </aside>
    </div>
  );
}

function RandevuFormu({ bas, kategoriler, onTamam }: { bas: string; kategoriler: Kategori[]; onTamam: () => void }) {
  const [params] = useSearchParams();
  const [kategoriId, setKategoriId] = useState(params.get('k') ?? '');
  const [tur, setTur] = useState<GorusmeTuru>('yuzyuze');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const olustur = useRandevuOlustur();
  const toast = useToast();
  const bitis = new Date(new Date(bas).getTime() + 20 * 60000);

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    if (!kategoriId) { setHata('Görüşme konusunu seç.'); document.getElementById('konu')?.focus(); return; }
    try {
      const r = await olustur.mutateAsync({ bas, kategoriId, tur, not });
      toast(`Randevun oluşturuldu: ${tarihSaat(r.bas)}`);
      onTamam();
    } catch (err) { toast(hataMesaji(err), 'hata'); onTamam(); }
  };

  return (
    <>
      <div className="kart__bas"><h3>Randevu bilgileri</h3></div>
      <form className="kart__govde" onSubmit={gonder} noValidate>
        <NotKutusu ikon="takvim" style={{ marginBottom: 16 }}><b>{gunAdi(bas)}, {tarih(bas)}</b><br />{saat(bas)} – {saat(bitis)}</NotKutusu>
        <div className="alan">
          <label htmlFor="konu">Görüşme konusu</label>
          <select className="secim" id="konu" value={kategoriId} onChange={(e) => { setKategoriId(e.target.value); setHata(''); }} aria-invalid={!!hata} aria-describedby="konu-hata">
            <option value="">Seç…</option>
            {/* Gizli konular (PDR, haklar) akademik danışmanla görüşülmez */}
            {kategoriler.filter((k) => !k.gizli).map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}
          </select>
          {hata ? <span className="alan__hata" id="konu-hata">{hata}</span> : null}
        </div>
        <div className="alan">
          <span className="alan__etiket" id="tur-etiket">Görüşme türü</span>
          <div className="secenek-grup" role="radiogroup" aria-labelledby="tur-etiket">
            {(Object.keys(GORUSME_TURLERI) as GorusmeTuru[]).map((t) => (
              <label className="secenek" key={t}>
                <input type="radio" name="tur" value={t} checked={tur === t} onChange={() => setTur(t)} />
                <span><Ikon ad={t === 'yuzyuze' ? 'konum' : 'video'} />{GORUSME_TURLERI[t]}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="alan">
          <label htmlFor="not">Not <span style={{ fontWeight: 400, color: 'var(--metin-ince)' }}>(isteğe bağlı)</span></label>
          <textarea className="metin-alani" id="not" style={{ minHeight: 80 }} maxLength={500} value={not} onChange={(e) => setNot(e.target.value)} placeholder="Danışmanın hazırlıklı gelsin diye kısaca yaz." />
        </div>
        <button className="btn btn--sari btn--blok" type="submit" disabled={olustur.isPending}><Ikon ad="onay" /> Randevuyu onayla</button>
      </form>
    </>
  );
}

export function Randevularim({ kategoriler }: { kategoriler: Kategori[] }) {
  const { data } = useRandevular('benim');
  const iptal = useRandevuIptal();
  const toast = useToast();
  const gelecek = (data ?? []).filter((r) => new Date(r.bas) > new Date());
  return (
    <div className="kart">
      <div className="kart__bas"><h3>Randevularım</h3></div>
      <div className="kart__govde" style={{ paddingBlock: 4 }}>
        {gelecek.length ? gelecek.map((r) => (
          <div className="randevu-oge" key={r.id}>
            <div className="tarih-kutu" aria-hidden="true"><span className="tarih-kutu__gun">{gunNo(r.bas)}</span><span className="tarih-kutu__ay">{ayKisa(r.bas)}</span></div>
            <div className="randevu-oge__bilgi">
              <b>{saat(r.bas)} · {kategoriler.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel görüşme'}</b>
              <small>{GORUSME_TURLERI[r.tur]}</small>
            </div>
            <button type="button" className="btn btn--tehlike btn--sm" aria-label={`${tarihSaat(r.bas)} randevusunu iptal et`}
              disabled={iptal.isPending} onClick={() => iptal.mutate(r.id, { onSuccess: () => toast('Randevu iptal edildi') })}>İptal</button>
          </div>
        )) : <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--metin-ince)', padding: '12px 0' }}>Yaklaşan randevun yok.</p>}
      </div>
    </div>
  );
}
