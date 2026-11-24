// Modal ve yandan açılan çekmece — tarayıcının yerleşik <dialog> öğesiyle.
// showModal() bize bedavaya verir: odak tuzağı, Esc ile kapanma, arka planın
// etkileşime kapanması (inert), üst katman (z-index savaşı yok) ve kapanınca
// odağın açan düğmeye dönmesi. Elle odak yönetimi kodu yazmaya gerek kalmaz.

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Ikon } from './Ikon';

interface KatmanOzellik {
  acik: boolean;
  onKapat: () => void;
  baslik: ReactNode;
  ust?: ReactNode;
  children: ReactNode;
}

function Katman({ tur, acik, onKapat, baslik, ust, children }: KatmanOzellik & { tur: 'modal' | 'cekmece' }) {
  const ref = useRef<HTMLDialogElement>(null);
  const baslikId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    if (!acik && d.open) d.close();
  }, [acik]);

  useEffect(() => {
    document.body.style.overflow = acik ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [acik]);

  return (
    <dialog
      ref={ref}
      className={tur}
      aria-labelledby={baslikId}
      onClose={onKapat}
      // Perdeye (dialog'un kendisine) tıklanınca kapat; içeriğe tıklama kapatmaz.
      onClick={(e) => { if (e.target === e.currentTarget) onKapat(); }}
    >
      {acik ? (
        tur === 'cekmece' ? (
          <>
            <div className="cekmece__bas">
              <div>{ust}<h2 id={baslikId}>{baslik}</h2></div>
              <button type="button" className="kapat" onClick={onKapat} aria-label="Kapat"><Ikon ad="kapat" /></button>
            </div>
            <div className="cekmece__govde">{children}</div>
          </>
        ) : (
          <>
            <div className="modal__bas">
              <h2 id={baslikId}>{baslik}</h2>
              <button type="button" className="kapat" onClick={onKapat} aria-label="Kapat" style={{ marginLeft: 'auto' }}><Ikon ad="kapat" /></button>
            </div>
            <div className="modal__govde">{children}</div>
          </>
        )
      ) : null}
    </dialog>
  );
}

export const Modal = (p: KatmanOzellik) => <Katman tur="modal" {...p} />;
export const Cekmece = (p: KatmanOzellik) => <Katman tur="cekmece" {...p} />;
