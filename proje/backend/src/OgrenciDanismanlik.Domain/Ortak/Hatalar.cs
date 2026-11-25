namespace OgrenciDanismanlik.Domain.Ortak;

// Alan (domain) hataları HTTP bilmez; API katmanı bunları ProblemDetails'e çevirir:
// IsKuraliHatasi → 400, KimlikHatasi → 401, YetkiHatasi → 403, BulunamadiHatasi → 404, CakismaHatasi → 409.

public class IsKuraliHatasi(string mesaj) : Exception(mesaj);

public sealed class BulunamadiHatasi(string mesaj) : Exception(mesaj);

public sealed class CakismaHatasi(string mesaj) : Exception(mesaj);

public sealed class YetkiHatasi(string mesaj = "Bu işlem için yetkin yok.") : Exception(mesaj);

// Giriş başarısız ya da oturumdaki hesap artık geçerli değil (pasif hoca, silinmiş kayıt).
public sealed class KimlikHatasi(string mesaj) : Exception(mesaj);
