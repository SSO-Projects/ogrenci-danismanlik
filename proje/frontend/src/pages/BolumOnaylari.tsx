// Bölüm başkanının "Bölüm onayları" sayfası: bölümündeki öğrencilerin, Bölüm Başkanlığı adımında
// bekleyen dilekçeleri. Danışman onayından geçmiş başvurular buraya düşer. Başkan önceki adımı
// kendisi onayladıysa (aynı zamanda danışmansa) adım fakülte yöneticisine gider; burada görünmez.

import { useState } from 'react';
import { tarih, tarihSaat } from '@/core/format';
import { aktifAdim, sureUyarisi } from '@/domain/form';
import { useBasvurular, useFormlar, useOturum } from '@/hooks/sorgular';
import { BasvuruCekmeceIcerigi } from '@/pages/BasvuruDetay';
import { BasvuruDurumRozeti } from '@/components/BasvuruParcalari';
import { Bos, HataKutusu, Iskelet, NotKutusu } from '@/components/GeriBildirim';
import { Cekmece } from '@/components/Katman';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';

export default function BolumOnaylari() {
  return (
    <>
      <SayfaBasligi baslik="Bölüm onayları" aciklama="Bölümündeki öğrencilerin, danışman onayından geçip bölüm başkanlığı kararını bekleyen dilekçeleri." />
      <RolKapisi rol="danisman"><div className="kap sayfa-govde"><Liste /></div></RolKapisi>
    </>
  );
}

function Liste() {
  const oturum = useOturum();
  const basvurular = useBasvurular({ durum: 'onayimda' });
  const formlar = useFormlar();
  const [secili, setSecili] = useState<string | null>(null);

  if (basvurular.error) return <HataKutusu hata={basvurular.error} />;
  if (!basvurular.data || !formlar.data || !oturum.data) return <div className="kart"><Iskelet satir={6} /></div>;
  if (!oturum.data.gorevler?.bolumBaskani) {
    return <NotKutusu tur="bilgi" ikon="bilgi">Bu sayfa yalnızca bölüm başkanlarına açık. Bölüm başkanlığı görevi süper yönetici tarafından tanımlanır.</NotKutusu>;
  }
  const liste = basvurular.data
    .filter((b) => b.kararSifati === 'bolum-baskani')
    .sort((a, b) => (a.sonTarih ?? '9999').localeCompare(b.sonTarih ?? '9999'));
  const b = liste.find((x) => x.no === secili);

  return (
    <>
      <div className="kart">
        {liste.length ? (
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Başvuru</th><th>Öğrenci</th><th>Danışman</th><th>Son gün</th><th>Durum</th></tr></thead>
            <tbody>
              {liste.map((x) => {
                const sure = sureUyarisi(x.sonTarih);
                return (
                  <tr key={x.no} data-tikla tabIndex={0} aria-label={`${x.ogrenci.ad}: ${x.formAd} aç`} onClick={() => setSecili(x.no)} onKeyDown={(e) => { if (e.key === 'Enter') setSecili(x.no); }}>
                    <td><span className="tablo__ana">{x.formAd}</span><div className="tablo__alt">{x.no} · {tarihSaat(x.olusturma)}</div></td>
                    <td>{x.ogrenci.ad}<div className="tablo__alt">{x.ogrenci.no} · {x.ogrenci.sinif}. sınıf</div></td>
                    <td>{x.ogrenci.danismanAd}</td>
                    <td>{x.sonTarih ? <span className={sure?.ton === 'tehlike' ? 'tehlike-metin' : undefined}>{tarih(x.sonTarih)}</span> : '—'}</td>
                    <td><BasvuruDurumRozeti b={x} /><div className="tablo__alt">{aktifAdim(x)?.ad}</div></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        ) : <Bos ikon="onay" baslik="Bölüm onayı bekleyen dilekçe yok" metin="Danışman onayından geçen dilekçeler burada listelenir." />}
        <div className="gizlilik-notu">Kendi danışmanı olduğun öğrencinin dilekçesini danışman olarak onayladıysan, bölüm adımı tarafsızlık için fakülte yöneticisine gider.</div>
      </div>
      <Cekmece acik={!!b} onKapat={() => setSecili(null)} baslik={b ? `${b.ogrenci.ad}: ${b.formAd}` : ''} ust={b ? <small className="soluk-metin">{b.no}</small> : null}>
        {b ? <BasvuruCekmeceIcerigi b={b} form={formlar.data.find((f) => f.id === b.formId)} /> : null}
      </Cekmece>
    </>
  );
}
