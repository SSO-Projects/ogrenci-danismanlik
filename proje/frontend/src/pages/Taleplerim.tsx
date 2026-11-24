// Bir sorunun (talep) yazışması, durum izi ve süreci. TalepDetay sayfası kullanır.

import { Link } from 'react-router';
import { acikMi } from '@/domain/talep';
import { useKategoriler, useTalep, useTalepDurum, useTalepMesaj } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { DurumRozeti, HataKutusu, Iskelet, NotKutusu, OncelikRozeti } from '@/components/GeriBildirim';
import { DurumIzi, MesajAkisi, TalepBilgiKarti, YanitFormu, ZamanCizelgesi } from '@/components/TalepParcalari';
import { useToast } from '@/components/Toast';

export function TalepDetayi({ id, onKapandi }: { id: string; onKapandi: () => void }) {
  const { data: t, error } = useTalep(id);
  const kategoriler = useKategoriler();
  const mesaj = useTalepMesaj(id);
  const durum = useTalepDurum(id);
  const toast = useToast();

  if (error) return <HataKutusu hata={error} />;
  if (!t) return <div className="kart"><Iskelet satir={6} /></div>;
  const k = kategoriler.data?.find((x) => x.id === t.kategoriId);
  const yanitBekleniyor = t.durum === 'yanit-bekleniyor';

  const coz = () => durum.mutate(
    { durum: 'cozuldu', not: 'Öğrenci sorununun çözüldüğünü bildirdi.' },
    { onSuccess: () => { toast('Talebin kapatıldı. Geri bildirimin için teşekkürler!'); onKapandi(); }, onError: (e) => toast(hataMesaji(e), 'hata') },
  );

  return (
    <>
      <div className="kart" style={{ marginBottom: 20 }}><div className="kart__govde">
        <div className="talep-detay-bas">
          <div>
            <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--metin-ince)', fontWeight: 600 }}>{t.id}</span>
            <h2>{t.baslik}</h2>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><DurumRozeti durum={t.durum} /> <OncelikRozeti oncelik={t.oncelik} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!t.gizli ? <Link className="btn btn--cizgi btn--sm" to={`/randevu?k=${t.kategoriId}`}><Ikon ad="takvim" /> Randevu al</Link> : null}
            {acikMi(t) ? <button type="button" className="btn btn--cizgi btn--sm" onClick={coz} disabled={durum.isPending}><Ikon ad="onay" /> Sorunum çözüldü</button> : null}
          </div>
        </div>
        <DurumIzi t={t} />
        {yanitBekleniyor ? <NotKutusu tur="sari" ikon="zil" style={{ marginTop: 16 }}><b>Senden yanıt bekleniyor.</b> Talebin sen yanıt verene kadar beklemede.</NotKutusu> : null}
      </div></div>
      <div className="detay-izgara">
        <div className="kart">
          <div className="kart__bas"><h3>Yazışma</h3></div>
          <div className="kart__govde">
            <MesajAkisi t={t} ben="ogrenci" />
            {acikMi(t) ? (
              <YanitFormu
                yerTutucu={yanitBekleniyor ? 'İstenen bilgiyi buraya yaz…' : 'Ek bilgi veya soru yaz…'}
                gonderiliyor={mesaj.isPending}
                onGonder={async (m) => {
                  try { await mesaj.mutateAsync(m); toast('Yanıtın iletildi'); }
                  catch (e) { toast(hataMesaji(e), 'hata'); throw e; }
                }}
              />
            ) : (
              <p style={{ marginTop: 16, fontSize: 'var(--fs-sm)', color: 'var(--metin-ince)' }}>
                Bu talep sonuçlandı. Sorun devam ediyorsa <Link to={`/talep?k=${t.kategoriId}`}>yeni talep aç</Link>.
              </p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <TalepBilgiKarti t={t} kategori={k} />
          <div className="kart"><div className="kart__bas"><h3>Süreç</h3></div><div className="kart__govde"><ZamanCizelgesi t={t} /></div></div>
        </div>
      </div>
    </>
  );
}
