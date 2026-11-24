// Süper yönetici: öğrencilerin Danışman Değişikliği başvuruları. Yönergeye göre bölüm başkanlığı
// uygun bulur, dekanlık onaylar (Md. 6/3-4). Bu roller sisteme gelene kadar iki adımı yönetici
// "birim adına" işler; son onayda yeni danışman seçilir ve atama kendiliğinden değişir.
// Başvuru gizlidir: mevcut danışman talebi ve gerekçesini görmez.

import { useState } from 'react';
import { tarihSaat } from '@/core/format';
import { acikBasvuruMu, aktifAdim } from '@/domain/form';
import type { Basvuru } from '@/domain/tipler';
import { useBasvurular, useFormlar } from '@/hooks/sorgular';
import { BasvuruCekmeceIcerigi } from '@/pages/BasvuruDetay';
import { BasvuruDurumRozeti } from '@/components/BasvuruParcalari';
import { Bos, HataKutusu, Iskelet, NotKutusu } from '@/components/GeriBildirim';
import { Cekmece } from '@/components/Katman';
import { YonetimSayfasi } from './ortak';

export default function DanismanDegisikligi() {
  return (
    <YonetimSayfasi baslik="Danışman değişikliği talepleri" aciklama="Öğrencilerin danışman değişikliği başvuruları. Bölüm başkanlığı ve dekanlık adımlarını işle; son onayda yeni danışmanı seç.">
      <Liste />
    </YonetimSayfasi>
  );
}

function Liste() {
  const basvurular = useBasvurular();
  const formlar = useFormlar();
  const [sekme, setSekme] = useState<'acik' | 'kapali'>('acik');
  const [secili, setSecili] = useState<string | null>(null);

  if (basvurular.error) return <HataKutusu hata={basvurular.error} />;
  if (!basvurular.data || !formlar.data) return <div className="kart"><Iskelet satir={6} /></div>;

  const acik = basvurular.data.filter(acikBasvuruMu);
  const kapali = basvurular.data.filter((b) => !acikBasvuruMu(b));
  const liste = sekme === 'acik' ? acik : kapali;
  // Seçili başvuru her zaman güncel listeden okunur (karar sonrası tazelenir).
  const b = basvurular.data.find((x) => x.no === secili);

  return (
    <>
      <NotKutusu tur="bilgi" ikon="kilit" style={{ marginBottom: 20 }}>
        Bu başvurular gizlidir: öğrencinin şu anki danışmanı talebi ve gerekçesini görmez. Atama değişince danışmana yalnızca "öğrenci başka bir danışmana atandı" bilgisi gider.
      </NotKutusu>
      <div className="kart">
        <div className="giris__sekmeler yonetim-sekmeler" role="tablist" aria-label="Talep durumu">
          <button type="button" role="tab" aria-selected={sekme === 'acik'} onClick={() => setSekme('acik')}>Bekleyen ({acik.length})</button>
          <button type="button" role="tab" aria-selected={sekme === 'kapali'} onClick={() => setSekme('kapali')}>Sonuçlanan ({kapali.length})</button>
        </div>
        {liste.length ? (
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Başvuru</th><th>Öğrenci</th><th>Şu anki danışman</th><th>Durum</th><th>Tarih</th></tr></thead>
            <tbody>
              {liste.map((x) => <Satir key={x.no} b={x} onAc={() => setSecili(x.no)} />)}
            </tbody>
          </table></div>
        ) : <Bos ikon="donus" baslik={sekme === 'acik' ? 'Bekleyen talep yok' : 'Sonuçlanan talep yok'} />}
      </div>

      <Cekmece acik={!!b} onKapat={() => setSecili(null)} baslik={b ? `${b.ogrenci.ad}: danışman değişikliği` : ''} ust={b ? <small className="soluk-metin">{b.no}</small> : null}>
        {b ? <BasvuruCekmeceIcerigi b={b} form={formlar.data.find((f) => f.id === b.formId)} /> : null}
      </Cekmece>
    </>
  );
}

function Satir({ b, onAc }: { b: Basvuru; onAc: () => void }) {
  const adim = aktifAdim(b);
  return (
    <tr data-tikla tabIndex={0} aria-label={`${b.ogrenci.ad} talebini aç`} onClick={onAc} onKeyDown={(e) => { if (e.key === 'Enter') onAc(); }}>
      <td><span className="tablo__ana">{b.no}</span></td>
      <td>{b.ogrenci.ad}<div className="tablo__alt">{b.ogrenci.no} · {b.ogrenci.bolum}</div></td>
      <td>{b.ogrenci.danismanAd}</td>
      <td><BasvuruDurumRozeti b={b} />{adim && b.durum === 'onayda' ? <div className="tablo__alt">{adim.ad} onayında</div> : null}</td>
      <td>{tarihSaat(b.olusturma)}</td>
    </tr>
  );
}
