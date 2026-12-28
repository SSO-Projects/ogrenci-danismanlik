# Tek imaj: arayüz derlenir, API'nin wwwroot'una konur; API ikisini birden sunar.
# docker build -t ogrenci-danismanlik proje/
FROM node:24-alpine AS arayuz
WORKDIR /is/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npx tsc --noEmit && npx vite build --outDir /cikti --emptyOutDir

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS sunucu
WORKDIR /is
COPY backend/ ./
COPY --from=arayuz /cikti src/OgrenciDanismanlik.Api/wwwroot
RUN dotnet publish src/OgrenciDanismanlik.Api -c Release -o /cikti

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /uygulama
COPY --from=sunucu /cikti ./
# Veritabanı ve oturum anahtarları kalıcı birimde; imaj yenilenince kaybolmaz.
RUN mkdir /veri && chown $APP_UID /veri
VOLUME /veri
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ConnectionStrings__Veritabani="Data Source=/veri/odm.db" \
    Isletim__AnahtarKlasoru=/veri/anahtarlar
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "OgrenciDanismanlik.Api.dll"]
