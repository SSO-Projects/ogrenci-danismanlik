// Erişilebilirlik menüsü — selcuk.edu.tr'deki menünün karşılığı (aynı seçenekler, aynı sıra):
//  Okuma Yardımcıları · Görsel Ayarlar (kontrast) · Yazı Tipi Ayarları (boyut, satır, harf, kelime).
// Sol kenardaki sabit düğmeyle açılır. Tercihler <html> üzerine sınıf ve CSS değişkeni olarak
// uygulanır (styles/erisilebilirlik.css), tarayıcıda saklanır; sayfa yenilense de korunur.
// Metni sesli okuma tarayıcının yerleşik konuşma sentezini (Web Speech API, tr-TR) kullanır.

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Ikon } from './Ikon';

type Kontrast = 'normal' | 'mono' | 'parlak' | 'koyu';
type YaziAyari = 'yazi' | 'satir' | 'harf' | 'kelime';

export interface Tercihler {
  buyutec: boolean;
  disleksi: boolean;
  gorselTanim: boolean;
  linkler: boolean;
  basliklar: boolean;
  dugmeler: boolean;
  buyukDugme: boolean;
  okunabilir: boolean;
  buyukImlec: boolean;
  sessiz: boolean;
  kontrast: Kontrast;
  yazi: number;   // % (80–200)
  satir: number;  // % (100–200)
  harf: number;   // % (100–200)
  kelime: number; // % (100–200)
}

const VARSAYILAN: Tercihler = {
  buyutec: false, disleksi: false, gorselTanim: false, linkler: false, basliklar: false, dugmeler: false,
  buyukDugme: false, okunabilir: false, buyukImlec: false, sessiz: false, kontrast: 'normal',
  yazi: 100, satir: 100, harf: 100, kelime: 100,
};

const ANAHTAR = 'odm:erisilebilirlik';
const SINIRLAR: Record<YaziAyari, { min: number; max: number; ad: string }> = {
  yazi: { min: 80, max: 200, ad: 'Yazı tipi boyutu' },
  satir: { min: 100, max: 200, ad: 'Satır aralığı' },
  harf: { min: 100, max: 200, ad: 'Harf boşluğu' },
  kelime: { min: 100, max: 200, ad: 'Kelime aralığı' },
};
const ADIM = 10;

// Aç/kapa seçenekleri: tercih anahtarı → <html> sınıfı
const SINIFLAR: Partial<Record<keyof Tercihler, string>> = {
  disleksi: 'a11y-disleksi', linkler: 'a11y-linkler', basliklar: 'a11y-basliklar', dugmeler: 'a11y-dugmeler',
  buyukDugme: 'a11y-buyuk-dugme', okunabilir: 'a11y-okunabilir', buyukImlec: 'a11y-buyuk-imlec',
};

function oku(): Tercihler {
  try { return { ...VARSAYILAN, ...(JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}') as Partial<Tercihler>) }; }
  catch { return VARSAYILAN; }
}

// Tercihleri sayfaya uygular. Ayrı fonksiyon: ilk boyamadan önce de çağrılır (titreme olmasın).
export function tercihleriUygula(t: Tercihler, kok: HTMLElement = document.documentElement) {
  for (const [anahtar, sinif] of Object.entries(SINIFLAR)) kok.classList.toggle(sinif!, !!t[anahtar as keyof Tercihler]);
  kok.dataset.a11yKontrast = t.kontrast;
  if (t.kontrast === 'normal') delete kok.dataset.a11yKontrast;
  kok.style.fontSize = t.yazi === 100 ? '' : `${t.yazi}%`;
  kok.classList.toggle('a11y-satir', t.satir !== 100);
  kok.classList.toggle('a11y-harf', t.harf !== 100);
  kok.classList.toggle('a11y-kelime', t.kelime !== 100);
  kok.style.setProperty('--a11y-satir', String(t.satir / 100));
  kok.style.setProperty('--a11y-harf', String(t.harf / 100));
  kok.style.setProperty('--a11y-kelime', String(t.kelime / 100));
}

if (typeof document !== 'undefined') tercihleriUygula(oku());

// Menü başka bir yerden (uygulama kabuğundaki düğme) bu olayla açılır.
export const erisilebilirlikAc = () => window.dispatchEvent(new CustomEvent('odm:erisilebilirlik-ac'));

export function ErisilebilirlikMenusu({ tetikGizli = false }: { tetikGizli?: boolean }) {
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    const ac = () => setAcik(true);
    window.addEventListener('odm:erisilebilirlik-ac', ac);
    return () => window.removeEventListener('odm:erisilebilirlik-ac', ac);
  }, []);
  const [t, setT] = useState<Tercihler>(oku);
  const [okunuyor, setOkunuyor] = useState(false);
  const [yaziAyari, setYaziAyari] = useState<YaziAyari>('yazi');
  const panel = useRef<HTMLDialogElement>(null);
  const baslikId = useId();

  useEffect(() => {
    tercihleriUygula(t);
    try { localStorage.setItem(ANAHTAR, JSON.stringify(t)); } catch { /* gizli pencere: yalnızca bu oturum */ }
  }, [t]);

  useEffect(() => {
    const d = panel.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    if (!acik && d.open) d.close();
  }, [acik]);

  useBuyutec(t.buyutec, t.gorselTanim);
  useMedyaSessiz(t.sessiz);

  const degistir = <K extends keyof Tercihler>(k: K, v: Tercihler[K]) => setT((x) => ({ ...x, [k]: v }));
  const sesliOku = useSesliOkuma(setOkunuyor);
  const konusmaVar = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const yaziDegeri = t[yaziAyari];
  const sinir = SINIRLAR[yaziAyari];
  const sifirla = () => { setT(VARSAYILAN); sesliOku.durdur(); };

  return (
    <>
      <button type="button" className={`a11y-tetik${tetikGizli ? ' a11y-tetik--gizli' : ''}`} onClick={() => setAcik(true)} aria-haspopup="dialog" aria-expanded={acik}
        aria-label="Erişilebilirlik menüsünü aç" title="Erişilebilirlik menüsü">
        <Ikon ad="erisim" />
      </button>
      <dialog ref={panel} className="a11y-panel" aria-labelledby={baslikId} onClose={() => setAcik(false)}
        onClick={(e) => { if (e.target === e.currentTarget) setAcik(false); }}>
        {acik ? (
          <>
            <div className="a11y-panel__bas">
              <span className="a11y-panel__simge"><Ikon ad="erisim" /></span>
              <div>
                <h2 id={baslikId}>Erişilebilirlik Menüsü</h2>
                <p>Görünüm ve okuma tercihlerinizi özelleştirin</p>
              </div>
              <button type="button" className="a11y-panel__kapat" onClick={() => setAcik(false)} aria-label="Menüyü kapat"><Ikon ad="kapat" /></button>
            </div>

            <div className="a11y-panel__govde">
              <section className="a11y-bolum" aria-labelledby="a11y-okuma">
                <h3 id="a11y-okuma"><span><Ikon ad="kitap" /></span>Okuma Yardımcıları</h3>
                <div className="a11y-bolum__icerik">
                  {okunuyor ? (
                    <button type="button" className="a11y-genis" onClick={sesliOku.durdur}><Ikon ad="durdur" /> Okumayı Durdur</button>
                  ) : (
                    <button type="button" className="a11y-genis" onClick={sesliOku.baslat} disabled={!konusmaVar}
                      title={konusmaVar ? 'Seçili metni, seçim yoksa sayfanın içeriğini okur' : 'Tarayıcın sesli okumayı desteklemiyor'}>
                      <Ikon ad="ses" /> Metni Sesli Oku
                    </button>
                  )}
                  <Anahtar ikon="buyutec" ad="Metin Büyüteci" aciklama="İmleç veya dokunuşla kelime ve cümleleri büyütür (masaüstü)" acik={t.buyutec} onDegis={(v) => degistir('buyutec', v)} />
                  <Anahtar ikon="harf" ad="Disleksi Dostu" acik={t.disleksi} onDegis={(v) => degistir('disleksi', v)} />
                  <Anahtar ikon="resim" ad="Görüntü Tanımları" aciklama="Görselin üzerine gelince açıklamasını gösterir" acik={t.gorselTanim} onDegis={(v) => degistir('gorselTanim', v)} />
                  <Anahtar ikon="link" ad="Linkleri Vurgula" acik={t.linkler} onDegis={(v) => degistir('linkler', v)} />
                  <Anahtar ikon="baslik" ad="Başlıkları Vurgula" acik={t.basliklar} onDegis={(v) => degistir('basliklar', v)} />
                  <Anahtar ikon="kare" ad="Düğmeleri Vurgula" acik={t.dugmeler} onDegis={(v) => degistir('dugmeler', v)} />
                  <Anahtar ikon="genislet" ad="Büyütme Düğmeleri" aciklama="Sayfadaki düğmeleri büyütür" acik={t.buyukDugme} onDegis={(v) => degistir('buyukDugme', v)} />
                  <button type="button" className="a11y-genis" aria-pressed={t.okunabilir} onClick={() => degistir('okunabilir', !t.okunabilir)}>
                    <Ikon ad="okunabilir" /> Okunabilir Mod{t.okunabilir ? ' · açık' : ''}
                  </button>
                  <Anahtar ikon="imlec" ad="Büyük İmleç" acik={t.buyukImlec} onDegis={(v) => degistir('buyukImlec', v)} />
                  <Anahtar ikon="sessiz" ad="Medyayı Sessize Al" acik={t.sessiz} onDegis={(v) => degistir('sessiz', v)} />
                </div>
              </section>

              <section className="a11y-bolum" aria-labelledby="a11y-gorsel">
                <h3 id="a11y-gorsel"><span><Ikon ad="kontrast" /></span>Görsel Ayarlar</h3>
                <div className="a11y-bolum__icerik a11y-kontrastlar" role="radiogroup" aria-labelledby="a11y-gorsel">
                  {([['normal', 'Normal'], ['mono', 'Monokrom'], ['parlak', 'Parlak Yüksek Kontrast'], ['koyu', 'Koyu Yüksek Kontrast']] as const).map(([k, ad]) => (
                    <button key={k} type="button" role="radio" aria-checked={t.kontrast === k} className={`a11y-kontrast a11y-kontrast--${k}`}
                      onClick={() => degistir('kontrast', k)}>
                      <span aria-hidden="true">Aa</span>{ad}
                    </button>
                  ))}
                </div>
              </section>

              <section className="a11y-bolum" aria-labelledby="a11y-yazi">
                <h3 id="a11y-yazi"><span><Ikon ad="harf" /></span>Yazı Tipi Ayarları</h3>
                <div className="a11y-bolum__icerik">
                  <div className="a11y-sekmeler" role="tablist" aria-label="Ayar">
                    {(Object.keys(SINIRLAR) as YaziAyari[]).map((k) => (
                      <button key={k} type="button" role="tab" aria-selected={yaziAyari === k} onClick={() => setYaziAyari(k)}>{SINIRLAR[k].ad}</button>
                    ))}
                  </div>
                  <div className="a11y-ayar" role="group" aria-label={sinir.ad}>
                    <button type="button" onClick={() => degistir(yaziAyari, Math.max(sinir.min, yaziDegeri - ADIM))} disabled={yaziDegeri <= sinir.min}
                      aria-label={`${sinir.ad}: azalt`}><Ikon ad="eksi" /></button>
                    <output aria-live="polite">{yaziDegeri === 100 ? 'Normal' : `%${yaziDegeri}`}</output>
                    <button type="button" onClick={() => degistir(yaziAyari, Math.min(sinir.max, yaziDegeri + ADIM))} disabled={yaziDegeri >= sinir.max}
                      aria-label={`${sinir.ad}: artır`}><Ikon ad="arti" /></button>
                  </div>
                  <button type="button" className="a11y-normal" onClick={() => degistir(yaziAyari, 100)} disabled={yaziDegeri === 100}>Normal</button>
                </div>
              </section>
            </div>

            <div className="a11y-panel__alt">
              <button type="button" className="a11y-sifirla" onClick={sifirla}><Ikon ad="yenile" /> Sıfırla</button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}

function Anahtar({ ikon, ad, aciklama, acik, onDegis }: { ikon: string; ad: string; aciklama?: string; acik: boolean; onDegis: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={acik} className="a11y-anahtar" onClick={() => onDegis(!acik)}>
      <span className="a11y-anahtar__simge"><Ikon ad={ikon} /></span>
      <span className="a11y-anahtar__metin"><b>{ad}</b>{aciklama ? <small>{aciklama}</small> : null}</span>
      <span className="a11y-anahtar__dugme" aria-hidden="true" />
    </button>
  );
}

// ---------- Sesli okuma ----------
// Seçili metin varsa onu, yoksa sayfanın ana içeriğini (#icerik) okur. Uzun metin cümle
// parçalarına bölünür: tarayıcılar tek seferde çok uzun metni yarıda kesebiliyor.
function useSesliOkuma(setOkunuyor: (v: boolean) => void) {
  const durdur = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setOkunuyor(false);
  }, [setOkunuyor]);

  const baslat = useCallback(() => {
    if (!('speechSynthesis' in window)) return;
    const secim = window.getSelection()?.toString().trim();
    const metin = secim || document.getElementById('icerik')?.innerText || document.body.innerText;
    const parcalar = metin.replace(/\s+/g, ' ').match(/[^.!?…]{1,220}[.!?…]?/g) ?? [];
    const ses = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('tr'));
    window.speechSynthesis.cancel();
    parcalar.forEach((p, i) => {
      const s = new SpeechSynthesisUtterance(p.trim());
      s.lang = 'tr-TR';
      if (ses) s.voice = ses;
      if (i === parcalar.length - 1) s.onend = () => setOkunuyor(false);
      window.speechSynthesis.speak(s);
    });
    setOkunuyor(parcalar.length > 0);
  }, [setOkunuyor]);

  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  return { baslat, durdur };
}

// ---------- Metin büyüteci ve görüntü tanımları ----------
// İmlecin altındaki metni (ya da görselin açıklamasını) büyük puntoyla imlecin yanında gösterir.
const METIN_SECICI = 'p, li, a, button, label, h1, h2, h3, h4, td, th, dd, dt, summary, small, b, span, input, textarea, select, output';
const GORSEL_SECICI = 'img, [role="img"]';

function useBuyutec(buyutec: boolean, gorselTanim: boolean) {
  useEffect(() => {
    if (!buyutec && !gorselTanim) return;
    const kutu = document.createElement('div');
    kutu.className = 'a11y-buyutec';
    kutu.setAttribute('aria-hidden', 'true');
    document.body.append(kutu);

    const goster = (x: number, y: number, metin: string, gorsel: boolean) => {
      kutu.textContent = metin.length > 240 ? `${metin.slice(0, 240)}…` : metin;
      kutu.classList.toggle('a11y-buyutec--gorsel', gorsel);
      kutu.style.display = 'block';
      const g = kutu.offsetWidth, h = kutu.offsetHeight;
      kutu.style.left = `${Math.min(x + 16, window.innerWidth - g - 8)}px`;
      kutu.style.top = `${y + 24 + h > window.innerHeight ? y - h - 16 : y + 24}px`;
    };
    const gizle = () => { kutu.style.display = 'none'; };

    const hareket = (e: PointerEvent) => {
      const hedef = e.target as Element | null;
      if (!hedef || hedef.closest('.a11y-panel, .a11y-tetik')) return gizle();
      if (gorselTanim) {
        const g = hedef.closest(GORSEL_SECICI);
        const tanim = g?.getAttribute('alt') || g?.getAttribute('aria-label') || g?.getAttribute('title');
        if (g && tanim) return goster(e.clientX, e.clientY, `Görsel: ${tanim}`, true);
      }
      if (buyutec) {
        const m = hedef.closest(METIN_SECICI) as HTMLElement | null;
        const metin = m ? (m instanceof HTMLInputElement || m instanceof HTMLTextAreaElement ? m.value || m.placeholder : m.innerText).trim() : '';
        if (metin) return goster(e.clientX, e.clientY, metin, false);
      }
      gizle();
    };
    document.addEventListener('pointermove', hareket);
    document.addEventListener('scroll', gizle, true);
    return () => {
      document.removeEventListener('pointermove', hareket);
      document.removeEventListener('scroll', gizle, true);
      kutu.remove();
    };
  }, [buyutec, gorselTanim]);
}

// ---------- Medyayı sessize al ----------
function useMedyaSessiz(sessiz: boolean) {
  useEffect(() => {
    const uygula = () => document.querySelectorAll<HTMLMediaElement>('audio, video').forEach((m) => { m.muted = sessiz; });
    uygula();
    if (!sessiz) return;
    const gozcu = new MutationObserver(uygula);
    gozcu.observe(document.body, { childList: true, subtree: true });
    return () => gozcu.disconnect();
  }, [sessiz]);
}
