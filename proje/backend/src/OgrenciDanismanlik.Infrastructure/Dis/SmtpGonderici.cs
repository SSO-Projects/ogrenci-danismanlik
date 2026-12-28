using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;

namespace OgrenciDanismanlik.Infrastructure.Dis;

// Kurumun SMTP sunucusu (587, STARTTLS). Düz metin gönderilir.
public sealed class SmtpGonderici(IOptions<EpostaAyarlari> ayar) : IEpostaGonderici
{
    public async Task Gonder(EpostaIletisi i, CancellationToken ct)
    {
        var a = ayar.Value;
        using var ileti = new MailMessage(new MailAddress(a.Gonderen, a.GonderenAd, Encoding.UTF8), new MailAddress(i.Alici))
        {
            Subject = i.Konu.ReplaceLineEndings(" "), SubjectEncoding = Encoding.UTF8, Body = i.Metin, BodyEncoding = Encoding.UTF8,
        };
        ileti.Headers.Add("Auto-Submitted", "auto-generated"); // izin yanıtları geri dönmesin
        using var istemci = new SmtpClient(a.Sunucu, a.Port) { EnableSsl = a.Tls, Timeout = 20_000 };
        if (!string.IsNullOrEmpty(a.Kullanici)) istemci.Credentials = new NetworkCredential(a.Kullanici, a.Sifre);
        await istemci.SendMailAsync(ileti, ct);
    }
}
