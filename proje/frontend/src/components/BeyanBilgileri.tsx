// Danışmanın öğrenci profilinde gördüğü beyan bilgileri, burslar ve burs puanı (salt okunur).
// Vekil danışmana gösterilmez; veri sunucudan zaten gelmez.

import type { ReactNode } from 'react';
import { ondalik, sayi, tarih } from '@/core/format';
import { AILE_DURUMLARI, BARINMA, ENGEL_DURUMLARI, aylikBursToplami } from '@/domain/burs';
import type { DanisanOgrenci } from '@/domain/tipler';
import { Bos, Rozet } from './GeriBildirim';
import { Ikon } from './Ikon';

export function BeyanBilgileri({ ogrenci: o }: { ogrenci: DanisanOgrenci }) {
  const p = o.profil ?? {};
  const burslar = o.burslar ?? [];
  const bp = o.bursPuani;
  const satir = (etiket: string, deger: ReactNode) => <div key={etiket}><dt>{etiket}</dt><dd>{deger ?? '—'}</dd></div>;
  const bos = !p.guncelleme;
  return (
    <>
      <div className="kart">
        <div className="kart__bas"><h3>Öğrencinin beyan ettiği bilgiler</h3><Rozet ton="notr" duz>Öğrenci beyanı</Rozet></div>
        <div className="kart__govde">
          {bos ? <Bos ikon="kisi" baslik="Henüz bilgi girilmemiş" metin="Öğrenci “Bilgilerim ve burslarım” sayfasını doldurunca burada görünür." /> : (
            <>
              <dl className="bilgi-izgara">
                {satir('Doğum yeri', p.dogumYeri)}
                {satir('Ailenin yaşadığı il', p.aileIli)}
                {satir('Barınma', p.barinma ? BARINMA[p.barinma] : undefined)}
                {satir('Aile durumu', p.aileDurumu ? AILE_DURUMLARI[p.aileDurumu] : undefined)}
                {satir('Aylık hane geliri', p.haneGeliri !== undefined ? `${sayi(p.haneGeliri)} TL` : undefined)}
                {satir('Hanedeki kişi', p.haneKisi)}
                {satir('Kişi başına gelir', p.haneGeliri !== undefined && p.haneKisi ? `${sayi(Math.round(p.haneGeliri / p.haneKisi))} TL` : undefined)}
                {satir('Öğrenim gören kardeş', p.okuyanKardes)}
                {satir('Kan grubu', p.kanGrubu)}
                {satir('Engel durumu', p.engel ? ENGEL_DURUMLARI[p.engel] : undefined)}
                {satir('Şehit / gazi yakını', p.sehitGaziYakini === undefined ? undefined : p.sehitGaziYakini ? 'Evet' : 'Hayır')}
              </dl>
              <p className="profil-kaynak"><Ikon ad="kilit" /> Öğrencinin kendi beyanı, {tarih(p.guncelleme!)}. Kan grubu, engel ve şehit/gazi bilgisi açık rızayla paylaşıldı; başkasıyla paylaşma.</p>
            </>
          )}
        </div>
      </div>
      <div className="kart">
        <div className="kart__bas">
          <h3>Burslar ve burs puanı</h3>
          {bp ? <Rozet ton={bp.eksik.length ? 'uyari' : 'bilgi'}>Burs puanı {bp.puan}/100</Rozet> : null}
        </div>
        <div className="kart__govde">
          {burslar.length ? (
            <div className="tablo-sar"><table className="tablo">
              <caption className="gizli-metin">Öğrencinin aldığı burslar</caption>
              <thead><tr><th>Burs</th><th>Kurum</th><th>Tür</th><th>Aylık</th></tr></thead>
              <tbody>
                {burslar.map((b) => (
                  <tr key={b.id}><td>{b.ad}{b.standartId ? null : <div className="tablo__alt">Öğrenci ekledi</div>}</td><td>{b.kurum}</td><td>{b.karsiliksiz ? 'Karşılıksız' : 'Geri ödemeli'}</td><td style={{ fontVariantNumeric: 'tabular-nums' }}>{sayi(b.aylikTutar)} TL</td></tr>
                ))}
              </tbody>
              <tfoot><tr><th colSpan={3}>Aylık toplam</th><th>{sayi(aylikBursToplami(burslar))} TL</th></tr></tfoot>
            </table></div>
          ) : <p className="soluk-metin">Öğrenci burs ya da kredi kaydı girmemiş.</p>}
          {bp ? (
            <details className="burs-dokum">
              <summary>Puan dökümü ({ondalik(bp.toplam, 0)} / {ondalik(bp.tavan, 0)})</summary>
              <ul>
                {bp.kalemler.map((k) => <li key={k.kriterId}><span>{k.ad}{k.etiket ? <small> · {k.etiket}</small> : <small> · bilgi yok</small>}</span><b>{k.puan} / {k.enCok}</b></li>)}
              </ul>
              {bp.eksik.length ? <p className="soluk-metin">Bilgisi girilmediği için puanlanamayan: {bp.eksik.join(', ')}.</p> : null}
            </details>
          ) : null}
        </div>
      </div>
    </>
  );
}
