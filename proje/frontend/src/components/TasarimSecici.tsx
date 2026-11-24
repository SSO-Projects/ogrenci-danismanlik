// Sağ altta duran tasarım seçici. Sekiz tasarım arasında anında geçiş yapar; giriş ekranında
// da görünür. Karşılaştırma içindir, tercih tarayıcıda saklanır.

import { useEffect, useRef, useState } from 'react';
import { ESKI_SURUMLER, TASARIMLAR, tasarimSec, useTasarim, type Tasarim } from '@/core/tasarim';
import { Ikon } from './Ikon';

export function TasarimSecici() {
  const [acik, setAcik] = useState(false);
  const secili = useTasarim();
  const kok = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!acik) return;
    const tus = (e: KeyboardEvent) => e.key === 'Escape' && setAcik(false);
    const tik = (e: MouseEvent) => { if (!kok.current?.contains(e.target as Node)) setAcik(false); };
    document.addEventListener('keydown', tus);
    document.addEventListener('mousedown', tik);
    return () => { document.removeEventListener('keydown', tus); document.removeEventListener('mousedown', tik); };
  }, [acik]);

  const grup = (g: Tasarim['grup'], baslik: string) => (
    <div className="tasarim-secici__grup" role="group" aria-label={baslik}>
      <p>{baslik}</p>
      {TASARIMLAR.filter((t) => t.grup === g).map((t) => {
        const no = TASARIMLAR.indexOf(t) + 1;
        return (
          <button key={t.id} type="button" className="tasarim-secici__oge" aria-pressed={secili.id === t.id} onClick={() => tasarimSec(t.id)}>
            <span className="tasarim-secici__ornek" aria-hidden="true">
              {t.renkler.map((r) => <i key={r} style={{ background: r }} />)}
            </span>
            <span className="tasarim-secici__ad"><b>{no}. {t.ad}</b><small>{t.aciklama}</small></span>
            {secili.id === t.id ? <Ikon ad="tik" /> : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="tasarim-secici" ref={kok}>
      {acik ? (
        <div className="tasarim-secici__panel" role="dialog" aria-label="Tasarım seç">
          <div className="tasarim-secici__bas">
            <b>Tasarım</b>
            <button type="button" onClick={() => setAcik(false)} aria-label="Kapat"><Ikon ad="kapat" /></button>
          </div>
          <div className="tasarim-secici__grup" role="group" aria-label="İlk sürümler">
            <p>İlk sürümler (olduğu gibi)</p>
            {ESKI_SURUMLER.map((v) => (
              <a key={v.id} className="tasarim-secici__oge" href={v.adres}>
                <span className="tasarim-secici__ornek" aria-hidden="true">
                  {v.renkler.map((r) => <i key={r} style={{ background: r }} />)}
                </span>
                <span className="tasarim-secici__ad"><b>{v.ad}</b><small>{v.aciklama}</small></span>
                <Ikon ad="dis" />
              </a>
            ))}
          </div>
          {grup('onceki', 'Giriş sistemli tasarımlar')}
          {grup('yeni', 'Yeni alternatifler')}
          {grup('selcuk', 'Selçuk sistemlerinden')}
          {grup('dunya', 'Başka sitelerden')}
        </div>
      ) : null}
      <button type="button" className="tasarim-secici__tetik" aria-expanded={acik} onClick={() => setAcik((a) => !a)}>
        <Ikon ad="palet" /><span>Tasarım: {secili.ad}</span>
      </button>
    </div>
  );
}
