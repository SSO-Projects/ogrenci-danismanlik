// Başvuru ayrıntısı (/basvurular/:no) — iki rol de aynı sayfayı görür:
//  - Öğrenci: onay zincirinin neresinde olduğunu, iade notunu, eklerini görür;
//    düzeltip yeniden gönderir ya da geri çeker; dilekçeyi PDF/ZIP/JSON indirir.
//  - Danışman: sırası gelen adımda onaylar, düzeltmeye iade eder ya da reddeder.
//    Birim adımlarını (bölüm, yönetim kurulu) birim kullanıcıları sisteme bağlanana
//    kadar "birim adına" karar numarasıyla işler (MIMARI.md §13).

import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { ondalik, tarihSaat } from '@/core/format';
import { dilekceHtml } from '@/core/dilekce';
import { KANALLAR, acikBasvuruMu, aktifAdim, degerMetni } from '@/domain/form';
import type { Basvuru, FormTanimi, KararGirdisi, Rol } from '@/domain/tipler';
import { useBasvuru, useBasvuruGeriCek, useBasvuruKarar, useBirimler, useFormlar, useHocalar, useOturum, useYonetimOgrencileri } from '@/hooks/sorgular';
import { DANISMAN_DEGISIKLIGI_FORMU, bolumAdi, hocaTamAd } from '@/domain/yonetim';
import { basvuruOzeti } from '@/domain/durum';
import { CevapKarti } from '@/components/Isler';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { SayfaBasligi } from '@/components/Sayfa';
import { HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import {
  BasvuruDurumRozeti, DilekceDugmeleri, DisaAktarDugmeleri, EkListesi, OnayZinciri, SureNotu,
} from '@/components/BasvuruParcalari';

export default function BasvuruDetay() {
  const { no = '' } = useParams();
  const b = useBasvuru(no);
  const formlar = useFormlar();
  const oturum = useOturum();
  return (
    <>
      <SayfaBasligi baslik={b.data?.formAd ?? 'Başvuru'} kirinti={`Başvurular / ${no}`} aciklama={b.data ? `${b.data.no} · ${b.data.ogrenci.ad} · ${b.data.ogrenci.no}` : 'Başvuru ayrıntısı'} />
      <div className="kap sayfa-govde">
        {b.error ? <HataKutusu hata={b.error} />
          : !b.data || !formlar.data || !oturum.data ? <div className="kart"><Iskelet satir={8} /></div>
          : <Detay b={b.data} form={formlar.data.find((f) => f.id === b.data!.formId)} formlar={formlar.data} rol={oturum.data.rol} />}
      </div>
    </>
  );
}

function Detay({ b, form, formlar, rol }: { b: Basvuru; form?: FormTanimi; formlar: FormTanimi[]; rol: Rol }) {
  const adim = aktifAdim(b);
  const geriDonus = rol === 'danisman' ? '/' : rol === 'yonetici' ? '/danisman-degisikligi' : '/islerim';
  const geriAd = rol === 'danisman' ? 'İş kuyruğuna dön' : rol === 'yonetici' ? 'Değişiklik taleplerine dön' : 'İşlerime dön';

  return (
    <div className="iki-sutun">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <Link className="geri-baglanti" to={geriDonus}><Ikon ad="sol" /> {geriAd}</Link>
        {rol === 'ogrenci' ? <CevapKarti ozet={basvuruOzeti(b)} /> : null}
        <div className="kart"><div className="kart__govde">
          <div className="detay-ust">
            <div className="detay-ust__durum">
              <BasvuruDurumRozeti b={b} />
              {adim && b.durum === 'onayda' ? <span className="soluk-metin">{adim.ad} onayında</span> : null}
              {b.gizli ? <Rozet ton="mor" duz><Ikon ad="kilit" /> Gizli</Rozet> : null}
              {b.kanal !== 'sistem' ? <Rozet ton="notr" duz>{KANALLAR[b.kanal]}</Rozet> : null}
            </div>
            <div className="disa-aktar">
              <DilekceDugmeleri b={b} form={form} />
              <DisaAktarDugmeleri liste={[b]} formlar={formlar} menu />
            </div>
          </div>

          {acikBasvuruMu(b) ? <div style={{ marginTop: 16 }}><SureNotu sonTarih={b.sonTarih} /></div> : null}
        </div></div>

        {rol !== 'ogrenci' && b.kararYetkim !== false && b.durum === 'onayda' && adim ? <KararPaneli b={b} /> : null}
        {rol !== 'ogrenci' && b.kararYetkim === false && b.durum === 'onayda' && adim ? (
          <NotKutusu tur="bilgi" ikon="bilgi">Başvuru şu an <b>{adim.ad}</b> adımında; bu adımın kararı sende değil.</NotKutusu>
        ) : null}

        <div className="kart">
          <div className="kart__bas"><h3>Başvuru bilgileri</h3></div>
          <div className="kart__govde">
            <table className="ozet-tablo"><tbody>
              {(form?.alanlar ?? []).filter((a) => b.degerler[a.id] != null).map((a) => {
                const v = b.degerler[a.id]!;
                return <tr key={a.id}><th>{a.etiket}</th><td>{Array.isArray(v) ? <ul className="duz-liste">{v.map((x) => <li key={x}>{x}</li>)}</ul> : degerMetni(a, v)}</td></tr>;
              })}
            </tbody></table>
          </div>
        </div>

        <div className="kart">
          <div className="kart__bas"><h3>Ekler</h3><span className="soluk-metin">{b.ekler.length} dosya</span></div>
          <div className="kart__govde"><EkListesi ekler={b.ekler} form={form} /></div>
        </div>

        <details className="kart dilekce-onizleme">
          <summary><Ikon ad="dosya" /> Dilekçe önizlemesi (EBYS'ye bu belge girilir) <Ikon ad="asagi" className="ikon ok" /></summary>
          <iframe title={`${b.no} dilekçe önizlemesi`} srcDoc={dilekceHtml(b, form)} sandbox="" />
        </details>

      </div>

      <aside className="yapiskan">
        <div className="kart">
          <div className="kart__bas"><h3>Onay zinciri</h3></div>
          <div className="kart__govde"><OnayZinciri adimlar={b.adimlar} /></div>
        </div>
        <div className="kart"><div className="kart__govde">
          <dl className="bilgi-listesi">
            <div><dt>Öğrenci</dt><dd>{b.ogrenci.ad} · {b.ogrenci.no}</dd></div>
            <div><dt>Bölüm</dt><dd>{b.ogrenci.bolum} · {b.ogrenci.sinif}. sınıf · GANO {ondalik(b.ogrenci.gano)}</dd></div>
            <div><dt>Oluşturma</dt><dd>{tarihSaat(b.olusturma)}</dd></div>
            <div><dt>Doğrulama kodu</dt><dd><code>{b.dogrulamaKodu}</code></dd></div>
          </dl>
          {rol === 'danisman' ? <Link className="btn btn--cizgi btn--sm btn--blok" style={{ marginTop: 12 }} to={`/ogrenci/${b.ogrenci.no}`}><Ikon ad="kisi" /> Öğrenci profili</Link> : null}
          {rol === 'ogrenci' && acikBasvuruMu(b) ? <GeriCek b={b} /> : null}
        </div></div>
        <div className="kart">
          <div className="kart__bas"><h3>Süreç</h3></div>
          <div className="kart__govde">
            <div className="zaman">
              {b.gecmis.map((g, i) => (
                <div className="zaman__oge" key={i}>
                  <span className="zaman__nokta" aria-hidden="true" />
                  <p className="zaman__metin">{g.metin}</p>
                  <span className="zaman__alt">{g.yazar} · {tarihSaat(g.zaman)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function KararPaneli({ b }: { b: Basvuru }) {
  const adim = aktifAdim(b)!;
  const karar = useBasvuruKarar(b.no);
  const toast = useToast();
  const [not, setNot] = useState('');
  const [kararNo, setKararNo] = useState('');
  const [yeniDanisman, setYeniDanisman] = useState('');
  const [hata, setHata] = useState('');
  const birim = adim.rol === 'birim';
  // Danışman değişikliğinin son adımı: onayla birlikte yeni danışman atanır.
  const atamali = b.formId === DANISMAN_DEGISIKLIGI_FORMU && adim.sira === b.adimlar.length - 1;

  const ver = (tur: KararGirdisi['karar']) => (e?: FormEvent) => {
    e?.preventDefault();
    if (tur !== 'onayla' && !not.trim()) { setHata('Ret ve iade için öğrenciye gerekçe yaz.'); return; }
    if (tur === 'onayla' && atamali && !yeniDanisman) { setHata('Onaylamak için yeni danışmanı seç.'); document.getElementById('yeni-danisman')?.focus(); return; }
    setHata('');
    karar.mutate({ karar: tur, not, kararNo: birim ? kararNo : undefined, ...(atamali && tur === 'onayla' ? { yeniDanismanId: yeniDanisman } : {}) }, {
      onSuccess: () => { toast(tur === 'onayla' ? 'Onaylandı' : tur === 'iade' ? 'Öğrenciye düzeltme için iade edildi' : 'Reddedildi'); setNot(''); setKararNo(''); },
      onError: (err) => toast(hataMesaji(err), 'hata'),
    });
  };

  return (
    <form className="kart karar-paneli" onSubmit={ver('onayla')}>
      <div className="kart__bas"><h3>Karar: {adim.ad}</h3><Rozet ton="uyari" duz>Sıra sende</Rozet></div>
      <div className="kart__govde">
        {birim ? (
          <NotKutusu tur="sari" ikon="bilgi" style={{ marginBottom: 14 }}>
            Bu adım <b>{adim.ad}</b> kararıdır. Birim kullanıcıları sisteme bağlanana kadar kararı onun adına sen işliyorsun; karar sayısını yaz.
          </NotKutusu>
        ) : null}
        {atamali ? <YeniDanismanSecimi b={b} deger={yeniDanisman} onDegis={(v) => { setYeniDanisman(v); setHata(''); }} /> : null}
        <div className="alan">
          <label htmlFor="karar-not">Not {birim ? '' : '(onayda isteğe bağlı, iade ve retde zorunlu)'}</label>
          <textarea id="karar-not" className="metin-alani metin-alani--kisa" maxLength={1000} value={not} onChange={(e) => setNot(e.target.value)}
            aria-invalid={!!hata} placeholder="Ör. Mazeret belgesi uygun. / Raporun tarihi okunmuyor, net bir kopya yükle." />
          {hata ? <span className="alan__hata">{hata}</span> : null}
        </div>
        {birim ? (
          <div className="alan">
            <label htmlFor="karar-no">Karar sayısı / tarihi (isteğe bağlı)</label>
            <input id="karar-no" className="girdi" maxLength={60} value={kararNo} onChange={(e) => setKararNo(e.target.value)} placeholder="Ör. 2026/41" />
          </div>
        ) : null}
        <div className="karar-dugmeleri">
          <button type="submit" className="btn btn--mavi" disabled={karar.isPending}><Ikon ad="onay" /> Onayla</button>
          <button type="button" className="btn btn--cizgi" disabled={karar.isPending} onClick={ver('iade')}><Ikon ad="donus" /> Düzeltmeye iade et</button>
          <button type="button" className="btn btn--tehlike" disabled={karar.isPending} onClick={ver('reddet')}><Ikon ad="kapat" /> Reddet</button>
        </div>
      </div>
    </form>
  );
}

// Yeni danışman seçimi (yalnızca yöneticinin işlediği danışman değişikliği son onayı).
// Öğrencinin bölümündeki danışmanlar önce, şu anki danışman listede yok.
function YeniDanismanSecimi({ b, deger, onDegis }: { b: Basvuru; deger: string; onDegis: (v: string) => void }) {
  const hocalar = useHocalar();
  const ogrenciler = useYonetimOgrencileri();
  const birimler = useBirimler();
  if (!hocalar.data || !ogrenciler.data || !birimler.data) return <Iskelet satir={1} />;
  const mevcut = ogrenciler.data.find((o) => o.no === b.ogrenci.no)?.danismanId;
  const adaylar = hocalar.data
    .filter((h) => h.aktif && h.danismanlik && h.id !== mevcut)
    .map((h) => ({ h, bolum: bolumAdi(birimler.data, h.birimId, h.bolumId) }))
    .sort((x, y) => Number(y.bolum === b.ogrenci.bolum) - Number(x.bolum === b.ogrenci.bolum) || x.h.danisanSayisi - y.h.danisanSayisi);
  const mevcutHoca = hocalar.data.find((h) => h.id === mevcut);
  return (
    <div className="alan">
      <label htmlFor="yeni-danisman">Yeni danışman</label>
      <select id="yeni-danisman" className="secim" value={deger} onChange={(e) => onDegis(e.target.value)}>
        <option value="">Seç…</option>
        {adaylar.map(({ h, bolum }) => <option key={h.id} value={h.id}>{hocaTamAd(h)} · {bolum} ({h.danisanSayisi} danışan)</option>)}
      </select>
      <span className="alan__ipucu">
        Şu anki danışman: {mevcutHoca ? hocaTamAd(mevcutHoca) : '—'}. Onaylayınca atama hemen değişir; öğrenci ve iki danışman bilgilendirilir, gerekçe eski danışmana gösterilmez.
      </span>
    </div>
  );
}

function GeriCek({ b }: { b: Basvuru }) {
  const geriCek = useBasvuruGeriCek(b.no);
  const toast = useToast();
  const [emin, setEmin] = useState(false);
  if (!emin) return <button type="button" className="btn btn--hayalet btn--sm btn--blok" style={{ marginTop: 12 }} onClick={() => setEmin(true)}>Başvuruyu geri çek</button>;
  return (
    <div className="geri-cek-onay">
      <p>Başvuru geri çekilince onay süreci durur. Emin misin?</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn--tehlike btn--sm" disabled={geriCek.isPending}
          onClick={() => geriCek.mutate(undefined, { onSuccess: () => toast('Başvuru geri çekildi'), onError: (e) => toast(hataMesaji(e), 'hata') })}>Evet, geri çek</button>
        <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setEmin(false)}>Vazgeç</button>
      </div>
    </div>
  );
}

// Danışmanın iş kuyruğundaki yan panel: karar için gereken her şey tek yerde.
export function BasvuruCekmeceIcerigi({ b, form }: { b: Basvuru; form?: FormTanimi }) {
  const adim = aktifAdim(b);
  return (
    <>
      <div className="detay-ust__durum">
        <BasvuruDurumRozeti b={b} />
        {adim && b.durum === 'onayda' ? <span className="soluk-metin">{adim.ad} onayında</span> : null}
        {b.kanal !== 'sistem' ? <Rozet ton="notr" duz>{KANALLAR[b.kanal]}</Rozet> : null}
      </div>
      {acikBasvuruMu(b) ? <SureNotu sonTarih={b.sonTarih} /> : null}
      {b.kararYetkim !== false && b.durum === 'onayda' && adim ? <KararPaneli b={b} /> : null}
      <div className="kart">
        <div className="kart__bas"><h3>Başvuru bilgileri</h3></div>
        <div className="kart__govde">
          <table className="ozet-tablo"><tbody>
            <tr><th>Öğrenci</th><td>{b.ogrenci.ad} · {b.ogrenci.no} · GANO {ondalik(b.ogrenci.gano)}</td></tr>
            {(form?.alanlar ?? []).filter((a) => b.degerler[a.id] != null).map((a) => {
              const v = b.degerler[a.id]!;
              return <tr key={a.id}><th>{a.etiket}</th><td>{Array.isArray(v) ? <ul className="duz-liste">{v.map((x) => <li key={x}>{x}</li>)}</ul> : degerMetni(a, v)}</td></tr>;
            })}
          </tbody></table>
        </div>
      </div>
      <div className="kart">
        <div className="kart__bas"><h3>Ekler</h3></div>
        <div className="kart__govde"><EkListesi ekler={b.ekler} form={form} /></div>
      </div>
      <div className="kart">
        <div className="kart__bas"><h3>Onay zinciri</h3></div>
        <div className="kart__govde"><OnayZinciri adimlar={b.adimlar} /></div>
      </div>
      <Link className="btn btn--cizgi btn--sm" to={`/basvurular/${b.no}`} style={{ alignSelf: 'flex-start' }}>Tam sayfada aç <Ikon ad="ok" /></Link>
    </>
  );
}
