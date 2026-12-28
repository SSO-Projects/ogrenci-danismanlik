// İç sayfa başlığı ve role özel sayfa kapısı.

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useOturum } from '@/hooks/sorgular';
import { SayfaUst } from './UygulamaKabugu';
import type { Rol } from '@/domain/tipler';
import { Bos } from './GeriBildirim';

// Uygulama kabuğunun içinde sade sayfa başlığı. (kirinti parametresi eski sayfalarla uyum için kalır.)
export function SayfaBasligi({ baslik, aciklama, geri }: { baslik: string; aciklama?: string; kirinti?: string; geri?: { yol: string; ad: string } }) {
  return <div className="kap sayfa-ust-kap"><SayfaUst baslik={baslik} aciklama={aciklama} geri={geri} /></div>;
}

// Sayfa yalnızca bir role açıksa diğer role açıklama gösterir (menüde zaten görünmez; doğrudan
// adresle gelinirse). Asıl yetki kontrolü .NET tarafında ([Authorize(Roles = ...)]) yapılır.
export function RolKapisi({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { data } = useOturum();
  if (data?.rol === rol) return <>{children}</>;
  const ad = rol === 'danisman' ? 'danışman' : rol === 'yonetici' ? 'yönetici' : 'öğrenci';
  return (
    <div className="kap sayfa-govde">
      <div className="kart">
        <Bos ikon="kilit" baslik={`Bu sayfa ${ad} hesabına özel`} metin={`Görmek için ${ad} hesabıyla giriş yapmalısın.`}>
          <Link className="btn btn--mavi" to="/">Ana sayfaya dön</Link>
        </Bos>
      </div>
    </div>
  );
}
