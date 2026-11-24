using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OgrenciDanismanlik.Infrastructure.Veritabani.Gocler
{
    /// <inheritdoc />
    public partial class IlkSema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Danismanlar",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Ad = table.Column<string>(type: "TEXT", nullable: false),
                    Bolum = table.Column<string>(type: "TEXT", nullable: false),
                    Ofis = table.Column<string>(type: "TEXT", nullable: false),
                    Eposta = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Danismanlar", x => x.Id);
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
                    Eposta = table.Column<string>(type: "TEXT", nullable: false)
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
                name: "OfisSaatleri",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Gun = table.Column<int>(type: "INTEGER", nullable: false),
                    Bas = table.Column<TimeOnly>(type: "TEXT", nullable: false),
                    Bit = table.Column<TimeOnly>(type: "TEXT", nullable: false),
                    DanismanId = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OfisSaatleri", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OfisSaatleri_Danismanlar_DanismanId",
                        column: x => x.DanismanId,
                        principalTable: "Danismanlar",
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
                name: "IX_OfisSaatleri_DanismanId",
                table: "OfisSaatleri",
                column: "DanismanId");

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
                name: "Duyurular");

            migrationBuilder.DropTable(
                name: "Kategoriler");

            migrationBuilder.DropTable(
                name: "OfisSaatleri");

            migrationBuilder.DropTable(
                name: "Ogrenciler");

            migrationBuilder.DropTable(
                name: "Randevular");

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
                name: "Danismanlar");

            migrationBuilder.DropTable(
                name: "Talepler");
        }
    }
}
