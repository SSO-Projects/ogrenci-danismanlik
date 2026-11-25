using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OgrenciDanismanlik.Infrastructure.Veritabani.Gocler
{
    /// <inheritdoc />
    public partial class Pilot : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AtamaKayitlari",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciAd = table.Column<string>(type: "TEXT", nullable: false),
                    EskiDanismanId = table.Column<string>(type: "TEXT", nullable: true),
                    EskiDanismanAd = table.Column<string>(type: "TEXT", nullable: true),
                    YeniDanismanId = table.Column<string>(type: "TEXT", nullable: false),
                    YeniDanismanAd = table.Column<string>(type: "TEXT", nullable: false),
                    Neden = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    Aciklama = table.Column<string>(type: "TEXT", nullable: false),
                    Yapan = table.Column<string>(type: "TEXT", nullable: false),
                    BasvuruNo = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AtamaKayitlari", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Basvurular",
                columns: table => new
                {
                    No = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    FormId = table.Column<string>(type: "TEXT", nullable: false),
                    FormAd = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    Ogrenci = table.Column<string>(type: "TEXT", nullable: false),
                    Degerler = table.Column<string>(type: "TEXT", nullable: false),
                    Ekler = table.Column<string>(type: "TEXT", nullable: false),
                    Adimlar = table.Column<string>(type: "TEXT", nullable: false),
                    Durum = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Kanal = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Gizli = table.Column<bool>(type: "INTEGER", nullable: false),
                    SonTarih = table.Column<DateOnly>(type: "TEXT", nullable: true),
                    DogrulamaKodu = table.Column<string>(type: "TEXT", nullable: false),
                    Olusturma = table.Column<long>(type: "INTEGER", nullable: false),
                    Guncelleme = table.Column<long>(type: "INTEGER", nullable: false),
                    Gecmis = table.Column<string>(type: "TEXT", nullable: false),
                    DanismanId = table.Column<string>(type: "TEXT", nullable: true),
                    Program = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Basvurular", x => x.No);
                });

            migrationBuilder.CreateTable(
                name: "Bildirimler",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Alici = table.Column<string>(type: "TEXT", nullable: false),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false),
                    Baslik = table.Column<string>(type: "TEXT", nullable: false),
                    Metin = table.Column<string>(type: "TEXT", nullable: false),
                    Baglanti = table.Column<string>(type: "TEXT", nullable: true),
                    Okundu = table.Column<bool>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Bildirimler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DanismanNotlari",
                columns: table => new
                {
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    Metin = table.Column<string>(type: "TEXT", nullable: false),
                    Guncelleme = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DanismanNotlari", x => x.OgrenciNo);
                });

            migrationBuilder.CreateTable(
                name: "DosyaIcerikleri",
                columns: table => new
                {
                    DosyaId = table.Column<string>(type: "TEXT", nullable: false),
                    Icerik = table.Column<byte[]>(type: "BLOB", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DosyaIcerikleri", x => x.DosyaId);
                });

            migrationBuilder.CreateTable(
                name: "Dosyalar",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Boyut = table.Column<long>(type: "INTEGER", nullable: false),
                    Tur = table.Column<string>(type: "TEXT", nullable: false),
                    Sha256 = table.Column<string>(type: "TEXT", nullable: false),
                    Yukleme = table.Column<long>(type: "INTEGER", nullable: false),
                    Yukleyen = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Dosyalar", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Duyurular",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Tur = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Tarih = table.Column<long>(type: "INTEGER", nullable: false),
                    Baslik = table.Column<string>(type: "TEXT", nullable: false),
                    Ozet = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Duyurular", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Gorusmeler",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciAd = table.Column<string>(type: "TEXT", nullable: false),
                    Tarih = table.Column<long>(type: "INTEGER", nullable: false),
                    Kanal = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    KategoriId = table.Column<string>(type: "TEXT", nullable: false),
                    Not = table.Column<string>(type: "TEXT", nullable: false),
                    Kararlar = table.Column<string>(type: "TEXT", nullable: false),
                    TakipTarihi = table.Column<string>(type: "TEXT", nullable: true),
                    TakipTamam = table.Column<bool>(type: "INTEGER", nullable: true),
                    Yonlendirme = table.Column<string>(type: "TEXT", nullable: true),
                    RandevuId = table.Column<string>(type: "TEXT", nullable: true),
                    Yazan = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Gorusmeler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Hocalar",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Unvan = table.Column<string>(type: "TEXT", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Soyad = table.Column<string>(type: "TEXT", nullable: false),
                    Eposta = table.Column<string>(type: "TEXT", nullable: false),
                    Telefon = table.Column<string>(type: "TEXT", nullable: true),
                    BirimId = table.Column<string>(type: "TEXT", nullable: false),
                    BolumId = table.Column<string>(type: "TEXT", nullable: false),
                    Ofis = table.Column<string>(type: "TEXT", nullable: false),
                    OfisSaatleri = table.Column<string>(type: "TEXT", nullable: false),
                    Danismanlik = table.Column<bool>(type: "INTEGER", nullable: false),
                    BolumBaskani = table.Column<bool>(type: "INTEGER", nullable: false),
                    Aktif = table.Column<bool>(type: "INTEGER", nullable: false),
                    Vekalet = table.Column<string>(type: "TEXT", nullable: true),
                    Olusturma = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Hocalar", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Kategoriler",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", maxLength: 64, nullable: false),
                    Sira = table.Column<int>(type: "INTEGER", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    Ikon = table.Column<string>(type: "TEXT", nullable: false),
                    Birim = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    SlaGun = table.Column<int>(type: "INTEGER", nullable: false),
                    Ozet = table.Column<string>(type: "TEXT", nullable: false),
                    Anahtar = table.Column<string>(type: "TEXT", nullable: false),
                    Adimlar = table.Column<string>(type: "TEXT", nullable: false),
                    Belgeler = table.Column<string>(type: "TEXT", nullable: false),
                    Gizli = table.Column<bool>(type: "INTEGER", nullable: false),
                    SelfServis = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Kategoriler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Ogrenciler",
                columns: table => new
                {
                    No = table.Column<string>(type: "TEXT", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Bolum = table.Column<string>(type: "TEXT", nullable: false),
                    Sinif = table.Column<int>(type: "INTEGER", nullable: false),
                    Gano = table.Column<decimal>(type: "TEXT", precision: 3, scale: 2, nullable: false),
                    Akts = table.Column<int>(type: "INTEGER", nullable: false),
                    BasarisizDers = table.Column<int>(type: "INTEGER", nullable: false),
                    DevamsizlikUyari = table.Column<int>(type: "INTEGER", nullable: false),
                    SonGorusmeGun = table.Column<int>(type: "INTEGER", nullable: false),
                    DanismanId = table.Column<string>(type: "TEXT", nullable: false),
                    Eposta = table.Column<string>(type: "TEXT", nullable: false),
                    Statu = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    EkDanismanlar = table.Column<string>(type: "TEXT", nullable: false),
                    DersKaydi = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    KayitliAkts = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Ogrenciler", x => x.No);
                });

            migrationBuilder.CreateTable(
                name: "Randevular",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    DanismanId = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciAd = table.Column<string>(type: "TEXT", nullable: false),
                    Bas = table.Column<long>(type: "INTEGER", nullable: false),
                    SureDk = table.Column<int>(type: "INTEGER", nullable: false),
                    KategoriId = table.Column<string>(type: "TEXT", nullable: false),
                    Not = table.Column<string>(type: "TEXT", nullable: false),
                    Tur = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Durum = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Olusturma = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Randevular", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Sayaclar",
                columns: table => new
                {
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    SonSira = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Sayaclar", x => x.Ad);
                });

            migrationBuilder.CreateTable(
                name: "Sss",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Sira = table.Column<int>(type: "INTEGER", nullable: false),
                    KategoriId = table.Column<string>(type: "TEXT", nullable: false),
                    Soru = table.Column<string>(type: "TEXT", nullable: false),
                    Cevap = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Sss", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Talepler",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciAd = table.Column<string>(type: "TEXT", nullable: false),
                    KategoriId = table.Column<string>(type: "TEXT", nullable: false),
                    Baslik = table.Column<string>(type: "TEXT", maxLength: 120, nullable: false),
                    Aciklama = table.Column<string>(type: "TEXT", maxLength: 3000, nullable: false),
                    Oncelik = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Durum = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                    Gizli = table.Column<bool>(type: "INTEGER", nullable: false),
                    Iletisim = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    AtananBirim = table.Column<string>(type: "TEXT", nullable: false),
                    Olusturma = table.Column<long>(type: "INTEGER", nullable: false),
                    Guncelleme = table.Column<long>(type: "INTEGER", nullable: false),
                    SlaBitis = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Talepler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "TalepSayaclari",
                columns: table => new
                {
                    Yil = table.Column<int>(type: "INTEGER", nullable: false),
                    SonSira = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TalepSayaclari", x => x.Yil);
                });

            migrationBuilder.CreateTable(
                name: "Yoneticiler",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Gorev = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Yoneticiler", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "KategoriBaglantilari",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Sira = table.Column<int>(type: "INTEGER", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    Url = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                    KategoriId = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KategoriBaglantilari", x => x.Id);
                    table.ForeignKey(
                        name: "FK_KategoriBaglantilari_Kategoriler_KategoriId",
                        column: x => x.KategoriId,
                        principalTable: "Kategoriler",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TalepEkleri",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Boyut = table.Column<long>(type: "INTEGER", nullable: false),
                    Tur = table.Column<string>(type: "TEXT", nullable: true),
                    TalepId = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TalepEkleri", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TalepEkleri_Talepler_TalepId",
                        column: x => x.TalepId,
                        principalTable: "Talepler",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TalepGecmisi",
                columns: table => new
                {
                    Sira = table.Column<int>(type: "INTEGER", nullable: false),
                    TalepId = table.Column<string>(type: "TEXT", nullable: false),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false),
                    Tur = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Durum = table.Column<string>(type: "TEXT", maxLength: 32, nullable: true),
                    Metin = table.Column<string>(type: "TEXT", maxLength: 1000, nullable: false),
                    Yazar = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TalepGecmisi", x => new { x.TalepId, x.Sira });
                    table.ForeignKey(
                        name: "FK_TalepGecmisi_Talepler_TalepId",
                        column: x => x.TalepId,
                        principalTable: "Talepler",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TalepMesajlari",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    TalepId = table.Column<string>(type: "TEXT", nullable: false),
                    Sira = table.Column<int>(type: "INTEGER", nullable: false),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false),
                    Yazar = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    YazarAd = table.Column<string>(type: "TEXT", nullable: false),
                    Metin = table.Column<string>(type: "TEXT", maxLength: 3000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TalepMesajlari", x => new { x.TalepId, x.Id });
                    table.ForeignKey(
                        name: "FK_TalepMesajlari_Talepler_TalepId",
                        column: x => x.TalepId,
                        principalTable: "Talepler",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AtamaKayitlari_OgrenciNo",
                table: "AtamaKayitlari",
                column: "OgrenciNo");

            migrationBuilder.CreateIndex(
                name: "IX_Basvurular_DanismanId",
                table: "Basvurular",
                column: "DanismanId");

            migrationBuilder.CreateIndex(
                name: "IX_Basvurular_Durum",
                table: "Basvurular",
                column: "Durum");

            migrationBuilder.CreateIndex(
                name: "IX_Basvurular_OgrenciNo",
                table: "Basvurular",
                column: "OgrenciNo");

            migrationBuilder.CreateIndex(
                name: "IX_Bildirimler_Alici",
                table: "Bildirimler",
                column: "Alici");

            migrationBuilder.CreateIndex(
                name: "IX_Gorusmeler_OgrenciNo",
                table: "Gorusmeler",
                column: "OgrenciNo");

            migrationBuilder.CreateIndex(
                name: "IX_Hocalar_Eposta",
                table: "Hocalar",
                column: "Eposta",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_KategoriBaglantilari_KategoriId",
                table: "KategoriBaglantilari",
                column: "KategoriId");

            migrationBuilder.CreateIndex(
                name: "IX_Ogrenciler_DanismanId",
                table: "Ogrenciler",
                column: "DanismanId");

            migrationBuilder.CreateIndex(
                name: "IX_Randevular_DanismanId_Bas",
                table: "Randevular",
                columns: new[] { "DanismanId", "Bas" },
                unique: true,
                filter: "\"Durum\" = 'Onaylandi'");

            migrationBuilder.CreateIndex(
                name: "IX_Randevular_OgrenciNo",
                table: "Randevular",
                column: "OgrenciNo");

            migrationBuilder.CreateIndex(
                name: "IX_TalepEkleri_TalepId",
                table: "TalepEkleri",
                column: "TalepId");

            migrationBuilder.CreateIndex(
                name: "IX_Talepler_Durum_SlaBitis",
                table: "Talepler",
                columns: new[] { "Durum", "SlaBitis" });

            migrationBuilder.CreateIndex(
                name: "IX_Talepler_OgrenciNo",
                table: "Talepler",
                column: "OgrenciNo");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AtamaKayitlari");

            migrationBuilder.DropTable(
                name: "Basvurular");

            migrationBuilder.DropTable(
                name: "Bildirimler");

            migrationBuilder.DropTable(
                name: "DanismanNotlari");

            migrationBuilder.DropTable(
                name: "DosyaIcerikleri");

            migrationBuilder.DropTable(
                name: "Dosyalar");

            migrationBuilder.DropTable(
                name: "Duyurular");

            migrationBuilder.DropTable(
                name: "Gorusmeler");

            migrationBuilder.DropTable(
                name: "Hocalar");

            migrationBuilder.DropTable(
                name: "KategoriBaglantilari");

            migrationBuilder.DropTable(
                name: "Ogrenciler");

            migrationBuilder.DropTable(
                name: "Randevular");

            migrationBuilder.DropTable(
                name: "Sayaclar");

            migrationBuilder.DropTable(
                name: "Sss");

            migrationBuilder.DropTable(
                name: "TalepEkleri");

            migrationBuilder.DropTable(
                name: "TalepGecmisi");

            migrationBuilder.DropTable(
                name: "TalepMesajlari");

            migrationBuilder.DropTable(
                name: "TalepSayaclari");

            migrationBuilder.DropTable(
                name: "Yoneticiler");

            migrationBuilder.DropTable(
                name: "Kategoriler");

            migrationBuilder.DropTable(
                name: "Talepler");
        }
    }
}
