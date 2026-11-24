// Danışmanın randevuları: yaklaşanlar günlere göre; altında son 30 günün görüşmeleri ve
// her birinin görüşme notu durumu. Notu olmayan görüşmeye tek tıkla not eklenir.

import { useState } from 'react';
import { Link } from 'react-router';
import { gunAdi, saat, tarih } from '@/core/format';
import { GORUSME_TURLERI } from '@/domain/randevu';
import type { Randevu } from '@/domain/tipler';
import { useDanismanOgrencileri, useGorusmeler, useKategoriler, useRandevular } from '@/hooks/sorgular';
import { Bos, HataKutusu, Iskelet, Rozet } from '@/components/GeriBildirim';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { RolKapisi } from '@/components/Sayfa';
import { DanismanRandevuListesi } from '@/components/DanismanParcalari';
import { GorusmePenceresi } from '@/components/Gorusmeler';
import { Ikon } from '@/components/Ikon';

export default function DanismanRandevular() {
  const randevular = useRandevular('danisman');
  const kategoriler = useKategoriler();
  const gorusmeler = useGorusmeler();
  const ogrenciler = useDanismanOgrencileri();
  const [notRandevu, setNotRandevu] = useState<Randevu | null>(null);
  const simdi = Date.now();
  const yaklasan = (randevular.data ?? []).filter((r) => +new Date(r.bas) > simdi);
  const gecmis = (randevular.data ?? []).filter((r) => { const t = +new Date(r.bas); return t <= simdi && t > simdi - 30 * 86400e3; })
    .sort((a, b) => +new Date(b.bas) - +new Date(a.bas));
  const notu = (r: Randevu) => (gorusmeler.data ?? []).find((g) => g.randevuId === r.id);
  const notsuz = gecmis.filter((r) => !notu(r)).length;

  return (
    <RolKapisi rol="danisman">
      <div className="kap sayfa-govde">
        <SayfaUst baslik="Randevular" aciklama="Öğrencilerin ofis saatlerinden aldığı 20 dakikalık görüşmeler ve görüşme notları." />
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
