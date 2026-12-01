# Ebedi Kule

MOBA bakış açılı fantastik kule tırmanışı RPG prototipi. Harici paket bağımlılığı yoktur — yalnızca yerleşik Node.js (`http` + RFC 6455 WebSocket) ile çalışır.

## Kendi Bilgisayarında Çalıştırma

```bash
node server.mjs
```

Ardından tarayıcıda `http://localhost:3000` adresini aç.

## Arkadaşınla Oynama Yöntemleri

### 1. Hızlı Geçici Link (Ücretsiz, Hesapsız — Cloudflare Tunnel)
Kendi bilgisayarında `node server.mjs` çalışırken ikinci bir terminalde:

```bash
npx cloudflared tunnel --url http://localhost:3000
```

Çıkan `https://....trycloudflare.com` adresini arkadaşına gönder. İkiniz de aynı linke girdiğinizde **40. Kat Açık Lobisi** (`⚙️ Test → 🌐 40 Açık Lobi`) ve **41+ katlarda** birbirinizi canlı görür ve sohbet edebilirsiniz.

### 2. 7/24 Kalıcı Ücretsiz Sunucu (Render / Railway)
Projede `render.yaml` ve `Dockerfile` hazırdır:
1. Bu klasörü bir GitHub deposuna yükle.
2. Render.com → **New + → Blueprint** (veya **Web Service**) seçip depoyu bağla (`Start Command: node server.mjs`).
3. Verilen `https://ebedi-kule.onrender.com` linkini arkadaşına gönder.
