# Ebedi Kule

Tepeden bakışlı, piksel sanatlı fantastik kule tırmanışı. Kule Yankıları sürümü düşman ganimetini, karaktere bağlı Hafızaları, yetenek değişimlerini ve ortak karşılaşmaları ekler.

## Başlat

Node.js 22 veya üzeri ile proje klasöründe:

```sh
npm start
```

Tarayıcıda [localhost:3000](http://localhost:3000) adresini aç. Harici paket kurulumu gerekmez.

## İlk tırmanış

- **WASD** ya da ok tuşlarıyla yürü, **sol tık** ile imlece doğru saldır (basılı tutabilirsin). Fare yoksa **Boşluk** baktığın yöndeki düşmana vurur.
- **1-4** yetenek, **Q/E** can ve mana iksiri, **F** ya da **sağ tık** etkileşim, **I** Hafıza ve yetenek ekranı, **C** meslek ağacı.
- Ara vermeden yapılan üçüncü savuruş daha geniş ve ağırdır. İsabetler düşmanı iter ve saldırı hazırlığını böler; seçkinler daha az etkilenir, bosslar yerinden oynamaz. Takla sırasında hasar almazsın.
- Ses düzeyi **Arayüz** panelindedir.
- 1. katta ilk düşenden çıkan ışığın üzerinden geç ve **I → Kuşan** ile silahı tak. **I → Yetenekler** bölümünde her 1-4 yuvası için iki seçenekten birini tak veya yuvayı boşalt. Hatıra Özü ve karakter seviyesiyle yetenekleri 10. kademeye kadar geliştir. Bir İz yeteneğin davranışını değiştirir. **Kor İzi**, Okçu ve Korucu’nun 1. yeteneğini **Ateşli Ok** yapar. Mort’Vael yenildiğinde açılan **Çan Yankısı**, yeteneğin değdiği yerde gecikmeli alan hasarı oluşturur.
- Kat sonlarında 5. katta miniboss, 10. katta ana boss vardır. 10. kat sığınağından itibaren **Neris** taş satar ve ilk taşı hediye eder. Nitelik taşı silah, zırh ve tılsım Hafızalarına işlenir. 5. kat sığınağındaki **Ocak Bekçisi** Öncü, Nişancı ve Şifacı arasından iki yoldaşı partiye alır.
- 15. kat sığınağından itibaren Neris’in **Hafıza Ocağı**, aynı kademeden beş seçili Hafızayı rastgele bir üst kademe Hafızaya dönüştürür. Neris’in atölyesinde bir niteliği 3. kademeye çıkar, eşleşen nitelikleri bir araya getir veya taşı geri sök.
- Sığınakta 5. katta üç kişi bulunur, diğerleri yükseldikçe gelir: 10. katta Neris, Usta Valen ve Geçit Muhafızı, 20. katta **Gezgin Oru** (ruhlar; 25. katta kutular, 30. katta sözleşmeler). Neris 20. katta Hafıza Vitrini’ni de açar. Başının üstünde **!** olan kişinin sana göstereceği yeni bir iş veya seçebileceğin bir meslek vardır.
- Karakter **40. seviyeye** ulaştığında sığınakta Usta Valen’le konuş veya **C** menüsünü aç. Yol Ustası, Siper Muhafızı ve Yıldız Dokuyucu dahil açılmış bir mesleğe geçebilirsin.
- Yıldız bölgesinde Av katlarında işaretli Seçkinleri, Geçit Baskını katlarında muhafız ve alarma geçen düşmanları yen. Farklı katlarda sunak, sandık veya bir önceki tırmanıştan kalan yankıyla karşılaşabilirsin.
- **99. seviyede** **I → Unvan ve Ustalık** ekranından birikmiş deneyiminle dört niteliğe puan ver. Yeni eşik rolleri için bir sığınakta **C** tuşuna bas.
- **M** harita, **T** sohbet, **J** görev, **P** parti, **B** alt çubuk ve **H** bütün HUD panellerini açar veya kapatır. Arayüz düğmesi ölçeği ve her panelin boyutunu değiştirir.
- Tarayıcıdaki eski kayıt yeni sürüme taşınır. Başka bir tarayıcı veya oyun adresi için ana menüdeki **Kaydı dışa aktar** ve **Kaydı içe aktar** seçeneklerini kullan.
- [0.4 teslim raporu ve Frankfurt geçişi](RELEASE-0.4.md)

## Arkadaşınla oyna

İkiniz aynı sunucu adresini açın ve ana menüye **aynı parti kodunu** girin. Yeni karakterlerle 1. kattan başlayabilir veya aynı açılmış katta buluşabilirsiniz. Oda kodu boşsa 1–40 solo oynanır, 40. kat sığınağı ve 41+ katlar açık odaları kullanır.

Özel partilerde ve açık savaş odalarında düşman canı, saldırı alanları, mermiler ve geçit sunucunun ortak oyun durumundan gelir. Üst çubukta ping milisaniye cinsinden görünür. Ganimet ve kat sandığı ödülleri karaktere aittir. Ortak savaşta toplam üç yer vardır ve gerçek oyuncular önce yerleşir. Düşman seçmek, eşya kuşanmak ve yetenek geliştirmek için aynı kontrolleri kullan. Tüccarlar ve meslek değişimi için sığınağa uğra.

Aynı yerel ağdan oyuna girmek için sunucuyu çalıştıran bilgisayarın yerel adresi ve 3000 numaralı bağlantı noktasını kullan. Çevrimiçi barındırma için `Dockerfile` ve `render.yaml` mevcut.

```sh
npm test
```

## Görünüm

Bütün grafikler kodla üretilir, görsel dosyası gerekmez. Dünya 16 piksel = 1 birim ölçeğinde küçük bir tuvale çizilir ve tam kat büyütülür; tekerlek yakınlaştırmayı değiştirir.

- `src/art/tiles.js`: bölge renkleri, zemin ve duvarlar
- `src/art/props.js`: ağaç, kaya, tezgâh, kapı ve sandık gibi eşyalar
- `src/entities/PixelActors.js`, `PixelEnemies.js`: karakterler ve yaratıklar
- `src/entities/Models.js`: her mesleğin, NPC'nin ve düşmanın renk ve kıyafetleri
- Yazı tipi: Jersey 15 (SIL Open Font License, `assets/fonts/OFL.txt`)
