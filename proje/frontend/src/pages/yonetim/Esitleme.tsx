// Süper yöneticinin OBİS eşitleme sayfası: öğrenci API'siyle son eşitlemeler, uyarılar ve e-posta
// kuyruğunun durumu. Eşitleme kendi aralığıyla çalışır; buradan elle de başlatılabilir.

import { tarihSaat } from '@/core/format';
import type { EsitlemeKaydi } from '@/domain/tipler';
import { useEsitleme, useEsitlemeCalistir } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { useToast } from '@/components/Toast';
import { Kpi, YonetimSayfasi } from './ortak';

export default function Esitleme() {
  return (
    <YonetimSayfasi baslik="OBİS eşitleme" aciklama="Öğrenciler, danışmanlar ve bölüm başkanları üniversitenin öğrenci API'sinden aktarılır.">
      <Icerik />
    </YonetimSayfasi>
  );
}

const aralikMetni = (dk: number) => (dk % 60 ? `${dk} dakikada` : dk === 60 ? 'saatte' : `${dk / 60} saatte`);

function Icerik() {
  const { data: d, error } = useEsitleme();
  const calistir = useEsitlemeCalistir();
  const toast = useToast();
  if (error) return <HataKutusu hata={error} />;
  if (!d) return <div className="kart"><Iskelet satir={6} /></div>;
  const son = d.kayitlar[0];
  const calisiyor = d.calisiyor || calistir.isPending;
  const baslat = () => calistir.mutate(undefined, {
    onSuccess: (k) => toast(k.basarili ? 'Eşitleme tamamlandı' : k.hata ?? 'Eşitleme başarısız', k.basarili ? undefined : 'hata'),
    onError: (e) => toast(hataMesaji(e), 'hata'),
  });
  return (
    <>
      {!d.etkin ? <NotKutusu tur="sari" ikon="uyari">Öğrenci API'si bağlı değil. Öğrenciler ve danışmanlar şu an yalnızca sistemdeki kayıtlardan okunur. Bağlantı sunucu ayarlarından açılır.</NotKutusu> : null}
      {son && !son.basarili ? <NotKutusu tur="sari" ikon="uyari"><b>Son eşitleme tamamlanmadı.</b> {son.hata}</NotKutusu> : null}
      {son?.basarili ? (
        <div className="kpi-izgara">
          <Kpi ikon="kep" deger={String(son.ozet.ogrenci)} etiket="Kaynaktaki öğrenci" alt={`${son.ozet.yeniOgrenci} yeni · ${son.ozet.guncellenenOgrenci} güncellendi`} />
          <Kpi ikon="kisiler" deger={String(son.ozet.danisman)} etiket="Kaynaktaki danışman" alt={`${son.ozet.yeniDanisman} yeni`} />
          <Kpi ikon="yonlendir" deger={String(son.ozet.danismaniDegisen)} etiket="Danışmanı değişen" />
          <Kpi ikon="uyari" deger={String(son.ozet.uyarilar.length)} etiket="Uyarı" uyari={son.ozet.uyarilar.length > 0} />
        </div>
      ) : null}
      {son?.ozet.uyarilar.length ? (
        <section className="kart yonetim-uyarilar" aria-labelledby="es-uyari">
          <div className="kart__bas"><h2 id="es-uyari"><Ikon ad="uyari" /> Son eşitlemenin uyarıları</h2></div>
          <ul className="kart__govde">{son.ozet.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>
        </section>
      ) : null}
      <section className="kart" aria-labelledby="es-gecmis">
        <div className="kart__bas">
          <h2 id="es-gecmis">Eşitlemeler</h2>
          <button type="button" className="btn btn--mavi btn--sm" disabled={!d.etkin || calisiyor} onClick={baslat}><Ikon ad="yenile" /> {calisiyor ? 'Eşitleniyor…' : 'Şimdi eşitle'}</button>
        </div>
        {d.etkin ? <p className="icerik-aciklama">Kaynak: {d.kaynak}. {aralikMetni(d.aralikDakika)} bir kendiliğinden çalışır.</p> : null}
        {d.kayitlar.length ? (
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Zaman</th><th>Sonuç</th><th>Değişiklik</th><th>Başlatan</th></tr></thead>
            <tbody>{d.kayitlar.map((k) => <Satir key={k.id} k={k} />)}</tbody>
          </table></div>
        ) : <Bos ikon="yenile" baslik="Henüz eşitleme yapılmadı" />}
      </section>
      <section className="kart" aria-labelledby="es-eposta">
        <div className="kart__bas"><h2 id="es-eposta">E-posta bildirimleri</h2><Rozet ton={d.epostaEtkin ? 'basari' : 'notr'}>{d.epostaEtkin ? 'Açık' : 'Kapalı'}</Rozet></div>
        <p className="icerik-aciklama">
          {!d.epostaEtkin ? 'E-posta sunucusu tanımlı değil. Bildirimler yalnızca sistemin içinde görünür.'
            : `${d.epostaBekleyen} ileti gönderilmeyi bekliyor${d.epostaBasarisiz ? `, ${d.epostaBasarisiz} ileti beş denemede gönderilemedi` : ''}.`}
        </p>
      </section>
    </>
  );
}

function Satir({ k }: { k: EsitlemeKaydi }) {
  const o = k.ozet;
  const degisen = [[o.yeniOgrenci, 'yeni öğrenci'], [o.guncellenenOgrenci, 'güncellenen'], [o.yeniDanisman, 'yeni danışman'], [o.danismaniDegisen, 'danışman değişikliği'], [o.statusuDegisen, 'statü değişikliği']]
    .filter(([n]) => n).map(([n, ad]) => `${n} ${ad}`).join(', ');
  return (
    <tr>
      <td>{tarihSaat(k.baslangic)}</td>
      <td><Rozet ton={k.basarili ? 'basari' : 'tehlike'} duz>{k.basarili ? 'Tamamlandı' : 'Başarısız'}</Rozet></td>
      <td>{k.basarili ? degisen || 'Değişiklik yok' : k.hata}</td>
      <td>{k.tetikleyen}</td>
    </tr>
  );
}
