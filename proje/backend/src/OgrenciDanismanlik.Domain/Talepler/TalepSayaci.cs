namespace OgrenciDanismanlik.Domain.Talepler;

// Yıllık talep numarası sayacı (DNS-2026-00046). Tek satır/yıl; eşzamanlı iki talep
// aynı numarayı almasın diye SonSira iyimser eşzamanlılık belirteci olarak işaretlenir.
public sealed class TalepSayaci
{
    public int Yil { get; set; }
    public int SonSira { get; set; }
}
