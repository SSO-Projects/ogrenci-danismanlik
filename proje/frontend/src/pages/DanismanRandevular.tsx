// Danışmanın randevuları: yaklaşanlar günlere göre; altında son 30 günün görüşmeleri ve
// her birinin görüşme notu durumu. Notu olmayan görüşmeye tek tıkla not eklenir.

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { gunAdi, saat, tarih } from '@/core/format';
import { GORUSME_TURLERI } from '@/domain/randevu';
import type { Danisman, Randevu } from '@/domain/tipler';
import { ofisSaatleriHatasi } from '@/domain/yonetim';
import { useDanismanOgrencileri, useGorusmeler, useKategoriler, useOfisGuncelle, useOturum, useRandevular } from '@/hooks/sorgular';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { RolKapisi } from '@/components/Sayfa';
import { DanismanRandevuListesi } from '@/components/DanismanParcalari';
import { GorusmePenceresi } from '@/components/Gorusmeler';
import { Ikon } from '@/components/Ikon';
import { Modal } from '@/components/Katman';
import { OfisSaatleri } from '@/components/OfisSaatleri';
import { useToast } from '@/components/Toast';

export default function DanismanRandevular() {
  const randevular = useRandevular('danisman');
  const kategoriler = useKategoriler();
  const gorusmeler = useGorusmeler();
  const ogrenciler = useDanismanOgrencileri();
  const [notRandevu, setNotRandevu] = useState<Randevu | null>(null);
  const ben = useOturum().data?.danisman;
  const [ofisAcik, setOfisAcik] = useState(false);
  const simdi = Date.now();
  const yaklasan = (randevular.data ?? []).filter((r) => +new Date(r.bas) > simdi);
  const gecmis = (randevular.data ?? []).filter((r) => { const t = +new Date(r.bas); return t <= simdi && t > simdi - 30 * 86400e3; })
    .sort((a, b) => +new Date(b.bas) - +new Date(a.bas));
  const notu = (r: Randevu) => (gorusmeler.data ?? []).find((g) => g.randevuId === r.id);
  const notsuz = gecmis.filter((r) => !notu(r)).length;

  return (
    <RolKapisi rol="danisman">
      <div className="kap sayfa-govde">
        <SayfaUst baslik="Randevular" aciklama="Öğrencilerin ofis saatlerinden aldığı 20 dakikalık görüşmeler ve görüşme notları."
          aksiyon={<button type="button" className="btn btn--cizgi btn--sm" onClick={() => setOfisAcik(true)}><Ikon ad="saat" /> Ofis saatlerini düzenle</button>} />
        {ben && !ben.ofisSaatleri.length ? <NotKutusu tur="sari" ikon="uyari">Ofis saatin tanımlı değil; öğrencilerin senden randevu alamaz.</NotKutusu> : null}
        <Modal acik={ofisAcik} onKapat={() => setOfisAcik(false)} baslik="Ofis ve ofis saatleri">
          {ben ? <OfisFormu ben={ben} onKapat={() => setOfisAcik(false)} /> : null}
        </Modal>
        {randevular.error ? <HataKutusu hata={randevular.error} /> : !randevular.data || !kategoriler.data ? <Iskelet satir={6} /> : (
          <div className="randevu-duzen">
            <div className="kart">
              <div className="kart__bas"><h2>Yaklaşan</h2><Rozet ton="bilgi">{yaklasan.length}</Rozet></div>
              <DanismanRandevuListesi liste={yaklasan} kategoriler={kategoriler.data} />
            </div>
            <div className="kart">
              <div className="kart__bas"><h2>Son 30 günün görüşmeleri</h2>{notsuz ? <Rozet ton="uyari">{notsuz} not eksik</Rozet> : null}</div>
              {gecmis.length ? (
                <ul className="gecmis-gorusme">
                  {gecmis.map((r) => {
                    const g = notu(r);
                    return (
                      <li key={r.id}>
                        <span className="gecmis-gorusme__tarih">{gunAdi(r.bas).slice(0, 3)} {tarih(r.bas)}<small>{saat(r.bas)}</small></span>
                        <span className="gecmis-gorusme__ana">
                          <Link to={`/ogrenci/${r.ogrenciNo}`}><b>{r.ogrenciAd}</b></Link>
                          <small>{kategoriler.data!.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel'} · {GORUSME_TURLERI[r.tur]}</small>
                        </span>
                        {g ? (
                          <Link className="gecmis-gorusme__not" to={`/ogrenci/${r.ogrenciNo}/gorusmeler`}><Ikon ad="tik" /> Not var</Link>
                        ) : (
                          <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setNotRandevu(r)}><Ikon ad="mesaj" /> Not ekle</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : <Bos ikon="takvim" baslik="Son 30 günde görüşme yok" />}
            </div>
          </div>
        )}
        {kategoriler.data && ogrenciler.data ? (
          <GorusmePenceresi acik={!!notRandevu} onKapat={() => setNotRandevu(null)} kategoriler={kategoriler.data} ogrenciler={ogrenciler.data} randevu={notRandevu ?? undefined} />
        ) : null}
      </div>
    </RolKapisi>
  );
}

// Danışman kendi ofisini ve saatlerini günceller. Alınmış randevular olduğu gibi kalır.
function OfisFormu({ ben, onKapat }: { ben: Danisman; onKapat: () => void }) {
  const [ofis, setOfis] = useState(ben.ofis);
  const [saatler, setSaatler] = useState(ben.ofisSaatleri);
  const [hata, setHata] = useState('');
  const kaydet = useOfisGuncelle();
  const toast = useToast();
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    const h = ofisSaatleriHatasi(saatler, true);
    setHata(h ?? '');
    if (!h) kaydet.mutate({ ofis, ofisSaatleri: saatler }, { onSuccess: () => { toast('Ofis saatlerin güncellendi'); onKapat(); } });
  };
  return (
    <form onSubmit={gonder} noValidate>
      <div className="alan"><label htmlFor="of-ofis">Ofis</label><input className="girdi" id="of-ofis" maxLength={200} placeholder="Teknoloji Fakültesi B Blok, Oda 214" value={ofis} onChange={(e) => setOfis(e.target.value)} /></div>
      <OfisSaatleri onek="of" saatler={saatler} onDegis={(s) => { setSaatler(s); setHata(''); }} hata={hata} />
      <p className="alan__ipucu">Alınmış randevular değişmez; gerekiyorsa listeden tek tek iptal et.</p>
      {kaydet.error ? <HataKutusu hata={kaydet.error} /> : null}
      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={onKapat}>Vazgeç</button>
        <button type="submit" className="btn btn--mavi" disabled={kaydet.isPending}><Ikon ad="tik" /> Kaydet</button>
      </div>
    </form>
  );
}
