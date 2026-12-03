# Ebedi Kule 0.4 teslim raporu

| İstek | Durum | Doğrulama |
|---|---|---|
| Boss sonrası donma, yardımcılar, geçit | Yapıldı | Ortak 5. ve açık 45. kat bossları sonrası iki tarayıcı oturumunda yürüyüş, NPC etkileşimi ve geçit. 46. katta ölümden sonra sığınağa dönüş. |
| +30 demirci ve NPC tıklama | Yapıldı | Tarayıcıda Borin’in gövdesine tıklama ve satın alma. Otomatik testte +29 maliyeti, öz eksiği ve üst sınır. |
| Yerel test paneli | Yapıldı | Arayüz ve klavye kısayolu yerel tarayıcı adresleriyle sınırlı. |
| Kayıt aktarımı | Yapıldı | Sürüm 3 kaydı sürüm 4’e taşındı. Tarayıcıda JSON içe alındı ve tekrar indirildi. Yerine aktarma eski kaydın yedeğini koruyor. |
| Ping ve sunucu ölçümü | Kısmen | Yerel RTT ve savaş kareleri karşılaştırıldı. Sunucu 30 saniyede bir tick ve veri boyutu kaydediyor. Mevcut servisin bölgesi Oregon. Frankfurt için yeni servis ve Türkiye’den karşılaştırmalı ölçüm gerekiyor. |
| Statik dosya ve bağlantı | Yapıldı | Gzip, ETag ile yeniden doğrulama ve soğuk başlangıç mesajı. |
| İvme, zırh ve tılsım nitelikleri | Yapıldı | Otomatik testte üç eşya yuvası ve %40 sınırı. Zırh can, savunma ve yansıtma, tılsım mana ve düşme şansı sağlıyor. |
| 99 sonrası puanlar ve üç eşik rolü | Yapıldı | Eski deneyimin puana dönüşmesi ve otomatik dağıtım test edildi. Tarayıcıda Gök Atlasçısı seçildi ve kayıt dosyasına işlendi. |
| Kat sandığı | Yapıldı | Beş boş kattan sonra garanti. İki tarayıcı tek ortak sandıktan ayrı ödül aldı. Tekrar ödülü otomatik testte kontrol edildi. |
| Kat güçlendirmeleri ve boss kademesi | Yapıldı | Beş kat etkisi, beş boss kademesi, üçüncü faz, yeni uyarı desenleri ve kademe ödülleri. Otomatik testler eşikleri ve üçüncü fazı kontrol etti. |
| Üç kişilik parti | Yapıldı | İki yoldaş eskiden tek yoldaş olan kayda taşınıyor. Üç oyuncunun önceliği, dördüncü oyuncu reddi, koltuk boşaldığında yoldaş dönüşü ve can oranı otomatik testte kontrol edildi. |
| Hafıza Marketi, kutular, spiritler | Yapıldı | Tarayıcıda alım, kutu ve spirit seçimi. Vitrin devamlılığı, 30 açılış garantisi, beklenen değer ve spirit üst seviyesi otomatik testte kontrol edildi. |
| HUD ve piksel çizimler | Yapıldı | 650, 780 ve 900 px tarayıcı denemeleri. Kısayollar ve okunmamış sohbet kontrol edildi. Sekiz düşman silueti, boss ayrıntıları ve önbelleğe alınan animasyon kareleri Canvas’ta çiziliyor. |
| Unvan, üçlü kombo, parazit ve yarık | Yapıldı | Unvan/parazit etkileri, kombo zamanlaması ve kişisel yarık ödülü otomatik testte kontrol edildi. Yarık kat içinde sınırları çizili isteğe bağlı bir mücadele. |

## Yerel ölçüm

İki oyunculu 45. kat, savaş odasında 1.650 simülasyon adımı, 697 kararlı ağ karesi ve ayrı yerel WebSocket bağlantısında 33 ping. Ölçümler aynı makinede alındı.

| Ortalama | 0.3 | 0.4 |
|---|---:|---:|
| Yerel ping | 0,48 ms | 0,65 ms |
| Savaş tick süresi | 0,014 ms | 0,017 ms |
| Ağ karesi | 1.324 B | 1.324 B |

Savaş simülasyonunun tick bütçesi 33,3 ms. Statik dosya sıkıştırması ilk yüklemede kullanılıyor. Türkiye–Render bağlantı süresi için Frankfurt servisi üzerinden ayrı ölçüm gerekiyor.

## Başlangıç dengesi

- Kat sandığı %25 şansla çıkar. Beş boş kattan sonra sıradaki garanti. Tekrarda altın ödülü %28’e iner.
- İvme ekipman başına %6, %9 veya %12 sağlar. İvme, yetenek ve spirit kaynaklarıyla birleştiğinde toplam bekleme indirimi %40 ile sınırlıdır.
- İkinci parti üyesi normal düşmana %34 can, bossa %48 can ve ikisine %9 saldırı ekler. Üçüncü üye de aynı miktarı ekler.
- Kat etkileri 6, 20 ve 40. katlarda artar. T3–T5 bossları %25 canda üçüncü faza geçer.
- 99 sonrası puanın ilk eşiği 11.662 DP. Her puanda eşik %2 artar. Otomatik dağıtım en az puan verilen niteliği seçer.
- +12’den sonraki demirci işlemleri altın ve öz ister. +30 için son işlem 1.730 altın ve 36 öz.
- Tek aktif spirit 10. seviyede %12 bonus verir. Kutu ekonomisinde değerlendirme için bir öz dört altın eşdeğeri sayıldı. Üç kutunun ortalama geri dönüşü garanti dahil maliyetin %60’ının altında.
- Unvan %2 bonus sağlar. Parazit %9 saldırı veya düşme olasılığı karşılığında %12 azami can alır. Yarık 7. kattan itibaren uygun katlarda %17 şansla çıkabilir.

## Frankfurt’a geçiş

1. Mevcut Oregon adresinde 0.4 açıldığında her oyuncu ana menüde **Kaydı dışa aktar** düğmesiyle kendi JSON dosyasını indirir.
2. Render’da **New → Web Service** üzerinden bu deponun **main** dalını bağla. Yeni bir servis adı belirle, bölgeyi **Frankfurt** ve planı **Free** seç. Derleme komutu `echo "Bagimlilik yok - hazir"`, başlatma komutu `node server.mjs`. Repodaki `render.yaml` yeni dağıtım için Frankfurt belirtir.
3. Yeni adreste **Kaydı içe aktar** ile JSON’u yükle. **Devam Et** düğmesinde karakterini kontrol et. İki oyuncu yeni adreste aynı parti koduyla aynı kata girip HUD’daki ping değerini karşılaştırır.
4. Oregon servisini herkes kaydını taşıyana kadar açık tut. GitHub’da ek adım gerekmez.
