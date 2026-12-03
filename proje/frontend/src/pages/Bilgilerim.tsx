// Öğrencinin "Bilgilerim ve burslarım" sayfası: OBİS'te olmayan, öğrencinin kendi beyan ettiği
// bilgiler (doğum yeri, ailenin ili, hane geliri, kan grubu…) ve aldığı burslar.
// Kan grubu, engel durumu ve şehit/gazi yakınlığı özel nitelikli veridir: boş bırakılabilir,
// doldurulursa açık rıza istenir. Bu bilgileri yalnızca öğrencinin danışmanı görür.

import { useState, type FormEvent } from 'react';
import { sayi } from '@/core/format';
import { IL_SECENEKLERI } from '@/data/iller';
import { STANDART_BURSLAR } from '@/data/burs';
import { AILE_DURUMLARI, BARINMA, BURS_EN_FAZLA, ENGEL_DURUMLARI, KAN_GRUPLARI, aylikBursToplami, ozelAlanDoluMu, profilHatasi, profilTemizle } from '@/domain/burs';
import type { AileDurumu, BarinmaDurumu, BursGirdisi, BursKaydi, EngelDurumu, KanGrubu, OgrenciBilgileri, OgrenciProfili, ProfilGirdisi } from '@/domain/tipler';
import { useBilgilerim, useBurslarKaydet, useProfilKaydet } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { HataKutusu, Iskelet, NotKutusu } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { useToast } from '@/components/Toast';

export default function Bilgilerim() {
  return (
    <>
      <SayfaBasligi baslik="Bilgilerim ve burslarım" aciklama="Danışmanının seni tanıması ve burs değerlendirmesi için kendi beyan ettiğin bilgiler." />
      <RolKapisi rol="ogrenci"><div className="kap sayfa-govde"><Icerik /></div></RolKapisi>
    </>
  );
}

function Icerik() {
  const bilgiler = useBilgilerim();
  if (bilgiler.error) return <HataKutusu hata={bilgiler.error} />;
  if (!bilgiler.data) return <div className="kart"><Iskelet satir={8} /></div>;
  return (
    <div className="bilgilerim">
      <NotKutusu tur="bilgi" ikon="kilit">
        Bu bilgileri yalnızca akademik danışmanın görür; bölüm başkanı ve yönetim göremez. Her alan isteğe bağlıdır, istediğin zaman değiştirebilir ya da silebilirsin.
      </NotKutusu>
      <ProfilFormu key={bilgiler.data.profil.guncelleme ?? 'yeni'} profil={bilgiler.data.profil} />
      <BursFormu key={bilgiler.data.burslar.map((b) => b.id).join()} burslar={bilgiler.data.burslar} />
    </div>
  );
}

const sayiOku = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));

function ProfilFormu({ profil }: { profil: OgrenciProfili }) {
  const kaydet = useProfilKaydet();
  const toast = useToast();
  const [g, setG] = useState<ProfilGirdisi>(() => { const { rizaZamani: _r, guncelleme: _g, ...alanlar } = profil; void _r; void _g; return alanlar; });
  const [riza, setRiza] = useState(!!profil.rizaZamani);
  const [hata, setHata] = useState('');
  const degis = <K extends keyof ProfilGirdisi>(k: K, v: ProfilGirdisi[K] | undefined) => setG((x) => ({ ...x, [k]: v }));
  const ozel = ozelAlanDoluMu(profilTemizle(g));

  const gonder = (e: FormEvent) => {
    e.preventDefault();
    const temiz = { ...profilTemizle(g), ...(ozel ? { riza } : {}) };
    const h = profilHatasi(temiz);
    setHata(h ?? '');
    if (h) return;
    kaydet.mutate(temiz, { onSuccess: () => toast('Bilgilerin kaydedildi'), onError: (err) => setHata(hataMesaji(err)) });
  };

  return (
    <form className="kart" onSubmit={gonder} noValidate aria-labelledby="pf-baslik">
      <div className="kart__bas"><h3 id="pf-baslik">Kişisel bilgiler</h3>{profil.guncelleme ? <span className="soluk-metin">Son güncelleme {new Date(profil.guncelleme).toLocaleDateString('tr-TR')}</span> : null}</div>
      <div className="kart__govde hoca-form">
        <fieldset className="hoca-form__bolum">
          <legend>Aile ve barınma</legend>
          <div className="form-izgara">
            <div className="alan">
              <label htmlFor="pf-dogum">Doğum yeri</label>
              <select className="secim" id="pf-dogum" value={g.dogumYeri ?? ''} onChange={(e) => degis('dogumYeri', e.target.value || undefined)}>
                <option value="">Belirtilmedi</option>{IL_SECENEKLERI.map((i) => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-aile-ili">Ailenin yaşadığı il</label>
              <select className="secim" id="pf-aile-ili" value={g.aileIli ?? ''} onChange={(e) => degis('aileIli', e.target.value || undefined)}>
                <option value="">Belirtilmedi</option>{IL_SECENEKLERI.map((i) => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-barinma">Barınma</label>
              <select className="secim" id="pf-barinma" value={g.barinma ?? ''} onChange={(e) => degis('barinma', (e.target.value || undefined) as BarinmaDurumu | undefined)}>
                <option value="">Belirtilmedi</option>{(Object.keys(BARINMA) as BarinmaDurumu[]).map((k) => <option key={k} value={k}>{BARINMA[k]}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-aile">Aile durumu</label>
              <select className="secim" id="pf-aile" value={g.aileDurumu ?? ''} onChange={(e) => degis('aileDurumu', (e.target.value || undefined) as AileDurumu | undefined)}>
                <option value="">Belirtilmedi</option>{(Object.keys(AILE_DURUMLARI) as AileDurumu[]).map((k) => <option key={k} value={k}>{AILE_DURUMLARI[k]}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-gelir">Aylık toplam hane geliri (TL)</label>
              <input className="girdi" id="pf-gelir" inputMode="numeric" value={g.haneGeliri ?? ''} onChange={(e) => degis('haneGeliri', sayiOku(e.target.value))} />
            </div>
            <div className="alan">
              <label htmlFor="pf-kisi">Hanede yaşayan kişi sayısı</label>
              <input className="girdi" id="pf-kisi" inputMode="numeric" value={g.haneKisi ?? ''} onChange={(e) => degis('haneKisi', sayiOku(e.target.value))} />
            </div>
            <div className="alan">
              <label htmlFor="pf-kardes">Öğrenim gören kardeş sayısı</label>
              <input className="girdi" id="pf-kardes" inputMode="numeric" value={g.okuyanKardes ?? ''} onChange={(e) => degis('okuyanKardes', sayiOku(e.target.value))} />
            </div>
          </div>
        </fieldset>

        <fieldset className="hoca-form__bolum">
          <legend>Özel nitelikli bilgiler (isteğe bağlı)</legend>
          <div className="form-izgara">
            <div className="alan">
              <label htmlFor="pf-kan">Kan grubu</label>
              <select className="secim" id="pf-kan" value={g.kanGrubu ?? ''} onChange={(e) => degis('kanGrubu', (e.target.value || undefined) as KanGrubu | undefined)}>
                <option value="">Belirtmek istemiyorum</option>{KAN_GRUPLARI.map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-engel">Engel durumu</label>
              <select className="secim" id="pf-engel" value={g.engel ?? ''} onChange={(e) => degis('engel', (e.target.value || undefined) as EngelDurumu | undefined)}>
                <option value="">Belirtmek istemiyorum</option>{(Object.keys(ENGEL_DURUMLARI) as EngelDurumu[]).map((k) => <option key={k} value={k}>{ENGEL_DURUMLARI[k]}</option>)}
              </select>
            </div>
            <div className="alan">
              <label htmlFor="pf-sehit">Şehit / gazi yakını</label>
              <select className="secim" id="pf-sehit" value={g.sehitGaziYakini === undefined ? '' : g.sehitGaziYakini ? 'evet' : 'hayir'}
                onChange={(e) => degis('sehitGaziYakini', e.target.value === '' ? undefined : e.target.value === 'evet')}>
                <option value="">Belirtmek istemiyorum</option><option value="evet">Evet</option><option value="hayir">Hayır</option>
              </select>
            </div>
          </div>
          {ozel ? (
            <label className="onay">
              <input type="checkbox" checked={riza} onChange={(e) => setRiza(e.target.checked)} />
              <span>Kan grubu, engel durumu ve şehit/gazi yakınlığı bilgimin akademik danışmanım tarafından görülmesine ve burs değerlendirmesinde kullanılmasına <b>açık rıza veriyorum</b>. Rızamı bu alanları boşaltarak geri alabilirim.</span>
            </label>
          ) : null}
        </fieldset>

        {hata ? <div className="not-kutu not-kutu--tehlike" role="alert"><Ikon ad="uyari" /><p>{hata}</p></div> : null}
        <div><button type="submit" className="btn btn--mavi" disabled={kaydet.isPending}>Bilgileri kaydet</button></div>
      </div>
    </form>
  );
}

interface BursSatiri { anahtar: string; standartId: string; kurum: string; ad: string; karsiliksiz: boolean; tutar: string }
const DIGER = 'diger';
const satirdan = (b: BursKaydi): BursSatiri => ({ anahtar: b.id, standartId: b.standartId ?? DIGER, kurum: b.kurum, ad: b.ad, karsiliksiz: b.karsiliksiz, tutar: String(b.aylikTutar) });

function BursFormu({ burslar }: { burslar: OgrenciBilgileri['burslar'] }) {
  const kaydet = useBurslarKaydet();
  const toast = useToast();
  const [satirlar, setSatirlar] = useState<BursSatiri[]>(() => burslar.map(satirdan));
  const [hata, setHata] = useState('');
  const degis = (i: number, y: Partial<BursSatiri>) => setSatirlar((s) => s.map((x, j) => (j === i ? { ...x, ...y } : x)));
  const kullanilan = new Set(satirlar.map((s) => s.standartId));
  const ilkBos = STANDART_BURSLAR.find((b) => !kullanilan.has(b.id))?.id ?? DIGER;
  const ekle = () => setSatirlar((s) => [...s, { anahtar: `yeni-${Date.now()}`, standartId: ilkBos, kurum: '', ad: '', karsiliksiz: true, tutar: '' }]);

  const gonder = (e: FormEvent) => {
    e.preventDefault();
    const girdi: BursGirdisi[] = satirlar.map((s) => ({
      aylikTutar: sayiOku(s.tutar) ?? NaN,
      ...(s.standartId === DIGER ? { kurum: s.kurum, ad: s.ad, karsiliksiz: s.karsiliksiz } : { standartId: s.standartId }),
    }));
    setHata('');
    kaydet.mutate(girdi, { onSuccess: () => toast('Burs bilgilerin kaydedildi'), onError: (err) => setHata(hataMesaji(err)) });
  };

  return (
    <form className="kart" onSubmit={gonder} noValidate aria-labelledby="bf-baslik">
      <div className="kart__bas">
        <h3 id="bf-baslik">Aldığım burslar ve krediler</h3>
        <span className="soluk-metin">Kayıtlı aylık toplam: {sayi(aylikBursToplami(burslar))} TL</span>
      </div>
      <div className="kart__govde hoca-form">
        {satirlar.length ? satirlar.map((s, i) => {
          const standart = STANDART_BURSLAR.find((b) => b.id === s.standartId);
          return (
            <div className="burs-satiri" key={s.anahtar}>
              <div className="alan">
                <label htmlFor={`bf-tur-${i}`}>{i + 1}. burs</label>
                <select className="secim" id={`bf-tur-${i}`} value={s.standartId} onChange={(e) => degis(i, { standartId: e.target.value })}>
                  {STANDART_BURSLAR.map((b) => <option key={b.id} value={b.id} disabled={b.id !== s.standartId && kullanilan.has(b.id)}>{b.ad} · {b.kurum}</option>)}
                  <option value={DIGER}>Diğer (kendim yazacağım)</option>
                </select>
                {standart ? <span className="alan__ipucu">{standart.karsiliksiz ? 'Karşılıksız burs' : 'Geri ödemeli kredi'}</span> : null}
              </div>
              {s.standartId === DIGER ? (
                <>
                  <div className="alan"><label htmlFor={`bf-kurum-${i}`}>Bursu veren kurum</label><input className="girdi" id={`bf-kurum-${i}`} maxLength={120} value={s.kurum} onChange={(e) => degis(i, { kurum: e.target.value })} /></div>
                  <div className="alan"><label htmlFor={`bf-ad-${i}`}>Bursun adı</label><input className="girdi" id={`bf-ad-${i}`} maxLength={120} value={s.ad} onChange={(e) => degis(i, { ad: e.target.value })} /></div>
                  <div className="alan">
                    <label htmlFor={`bf-geri-${i}`}>Türü</label>
                    <select className="secim" id={`bf-geri-${i}`} value={s.karsiliksiz ? 'burs' : 'kredi'} onChange={(e) => degis(i, { karsiliksiz: e.target.value === 'burs' })}>
                      <option value="burs">Karşılıksız burs</option><option value="kredi">Geri ödemeli kredi</option>
                    </select>
                  </div>
                </>
              ) : null}
              <div className="alan"><label htmlFor={`bf-tutar-${i}`}>Aylık tutar (TL)</label><input className="girdi" id={`bf-tutar-${i}`} inputMode="numeric" value={s.tutar} onChange={(e) => degis(i, { tutar: e.target.value })} /></div>
              <button type="button" className="btn btn--tehlike btn--sm burs-satiri__sil" onClick={() => setSatirlar((x) => x.filter((_, j) => j !== i))} aria-label={`${i + 1}. bursu kaldır`}><Ikon ad="kapat" /> Kaldır</button>
            </div>
          );
        }) : <p className="soluk-metin">Kayıtlı bursun yok. Burs ya da öğrenim kredisi alıyorsan ekle; almıyorsan boş bırakıp kaydet.</p>}

        {hata ? <div className="not-kutu not-kutu--tehlike" role="alert"><Ikon ad="uyari" /><p>{hata}</p></div> : null}
        <div className="burs-alt">
          <button type="button" className="btn btn--cizgi" onClick={ekle} disabled={satirlar.length >= BURS_EN_FAZLA}><Ikon ad="arti" /> Burs ekle</button>
          <button type="submit" className="btn btn--mavi" disabled={kaydet.isPending}>Bursları kaydet</button>
        </div>
      </div>
    </form>
  );
}
