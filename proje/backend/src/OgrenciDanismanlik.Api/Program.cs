using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Api.Controllers;
using OgrenciDanismanlik.Application;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var s = builder.Services;

// Katmanlar
s.AddUygulama(builder.Configuration);
s.AddAltyapi(builder.Configuration);
s.Configure<DemoAyarlari>(builder.Configuration.GetSection(DemoAyarlari.Bolum));

// JSON: camelCase + enum'lar kebab-case metin ("yanit-bekleniyor"). Null alanlar yazılmaz;
// frontend'deki isteğe bağlı (?) alanlarla uyumlu. JSON sütunları ve tohum aynı ayarı kullanır.
// Null olamaz başvuru tipleri için örtük [Required] kapalı: eksik alanı servis Türkçe mesajla reddeder.
s.AddControllers(o => o.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true)
    .AddJsonOptions(o => JsonAyarlari.Uygula(o.JsonSerializerOptions));

// Hatalar: her yanıt RFC 9457 ProblemDetails
s.AddProblemDetails();
s.AddExceptionHandler<HataIsleyici>();

// Kimlik: HttpOnly çerez. API olduğu için giriş sayfasına yönlendirme yerine 401/403 döner.
s.AddHttpContextAccessor();
s.AddScoped<IAktifKullanici, HttpAktifKullanici>();
s.AddAuthentication(Kimlik.Sema).AddCookie(Kimlik.Sema, o =>
{
    o.Cookie.Name = "odm.oturum";
    o.Cookie.HttpOnly = true;
    o.Cookie.SameSite = SameSiteMode.Lax;          // başka sitelerden gelen POST'larda çerez gönderilmez
    o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest; // üretimde HTTPS arkasında Secure olur
    o.ExpireTimeSpan = TimeSpan.FromHours(8);
    o.SlidingExpiration = true;
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
});
s.AddAuthorization();

s.AddOpenApi();
s.AddHealthChecks();

var app = builder.Build();

var demo = builder.Configuration.GetValue<bool>("Demo:Etkin");
await app.Services.VeritabaniniHazirla(demo);

app.UseExceptionHandler();
app.UseStatusCodePages(); // gövdesiz 401/403/404'ler de ProblemDetails olsun
if (app.Environment.IsDevelopment()) app.MapOpenApi(); // /openapi/v1.json

// Frontend derlemesi (frontend/dist) wwwroot'a kopyalanırsa tek sunucudan yayınlanır.
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/saglik");

// Tanımsız /api adresleri SPA'ya düşmesin, JSON 404 dönsün
app.Map("/api/{**yol}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Bulunamadı", detail: "Böyle bir API adresi yok."));
// Diğer her adres React Router'a bırakılır (/taleplerim/DNS-… doğrudan açılabilsin)
app.MapFallbackToFile("index.html");

app.Run();

// WebApplicationFactory<Program> ile entegrasyon testleri için
public partial class Program;
