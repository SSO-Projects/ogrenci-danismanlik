namespace OgrenciDanismanlik.Domain.Ortak;

// Alan (domain) hataları HTTP bilmez; API katmanı bunları ProblemDetails'e çevirir:
// IsKuraliHatasi → 400, BulunamadiHatasi → 404, CakismaHatasi → 409, YetkiHatasi → 403.

public class IsKuraliHatasi(string mesaj) : Exception(mesaj);

public sealed class BulunamadiHatasi(string mesaj) : Exception(mesaj);

public sealed class CakismaHatasi(string mesaj) : Exception(mesaj);

public sealed class YetkiHatasi(string mesaj = "Bu işlem için yetkin yok.") : Exception(mesaj);
