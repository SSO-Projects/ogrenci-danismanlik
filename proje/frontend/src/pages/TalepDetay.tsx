// Bir sorunun (talep) ayrıntısı: en üstte net cevap kartı, altında yazışma ve süreç.

import { useNavigate, useParams } from 'react-router';
import { talepOzeti } from '@/domain/durum';
import { useTalep } from '@/hooks/sorgular';
import { HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { CevapKarti } from '@/components/Isler';
import { RolKapisi } from '@/components/Sayfa';
import { TalepDetayi } from './Taleplerim';

export default function TalepDetay() {
  const { id = '' } = useParams();
  const t = useTalep(id);
  const navigate = useNavigate();
  return (
    <RolKapisi rol="ogrenci">
      <div className="kap sayfa-govde">
        <SayfaUst baslik={t.data?.baslik ?? 'Soru'} aciklama={t.data ? `${t.data.id} · danışmanına sorduğun konu` : undefined} geri={{ yol: '/islerim', ad: 'İşlerime dön' }} />
        {t.error ? <HataKutusu hata={t.error} /> : !t.data ? <Iskelet satir={6} /> : (
          <>
            <CevapKarti ozet={talepOzeti(t.data)} />
            <TalepDetayi id={id} onKapandi={() => navigate('/islerim')} />
          </>
        )}
      </div>
    </RolKapisi>
  );
}
