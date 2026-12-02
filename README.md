# Ebedi Kule

Eğik kamerayla oynanan fantastik kule tırmanışı. Kule Yankıları sürümü düşman ganimetini, karaktere bağlı Hafızaları, yetenek değişimlerini ve ortak karşılaşmaları ekler.

## Başlat

Node.js 22 veya üzeri ile proje klasöründe:

```sh
npm start
```

Tarayıcıda [localhost:3000](http://localhost:3000) adresini aç. Harici paket kurulumu gerekmez.

## İlk tırmanış

- **Sağ tık** ile yürü ve bir düşman seç. **QWER** yetenek, **1/2** iksir, **F** etkileşim, **I** Hafıza ve yetenek ekranı, **C** meslek ağacı.
- 1. katta ilk düşenden çıkan ışığın üzerinden geç ve **I → Kuşan** ile silahı tak. Topladığın Hatıra Özü ile bir yeteneği en fazla üçüncü kademeye getir veya davranışını bir İz ile değiştir. **Kor İzi**, Okçu ve Korucu’nun Q yeteneğini **Ateşli Ok** yapar. Mort’Vael yenildiğinde açılan **Çan Yankısı**, yeteneğin değdiği yerde gecikmeli alan hasarı oluşturur.
- Kat sonlarında 5. katta miniboss, 10. katta ana boss vardır. 5. kat sığınağında **Neris** taş satar ve ilk taşı hediye eder. Nitelik taşı seçtiğin silah Hafızasına işlenir. **Yolcuların Ocağı** bir Öncü, Nişancı veya Şifacıyı partiye alır.
- Yıldız bölgesinde Av katlarında işaretli Seçkinleri, Geçit Baskını katlarında muhafız ve alarma geçen düşmanları yen. Farklı katlarda sunak, sandık veya bir önceki tırmanıştan kalan yankıyla karşılaşabilirsin.
- Tarayıcıdaki eski kayıt yeni sürüme taşınır. Kayıt, oyuna girdiğin adres ve tarayıcı profiline bağlıdır.

## Arkadaşınla oyna

İkiniz aynı sunucu adresini açın ve ana menüye **aynı parti kodunu** girin. Yeni karakterlerle 1. kattan başlayabilir veya aynı açılmış katta buluşabilirsiniz. Oda kodu boşsa 1–40 solo oynanır, 40. kat sığınağı ve 41+ katlar açık odaları kullanır.

Özel partilerde ve açık savaş odalarında düşman canı, saldırı alanları, mermiler ve geçit sunucunun ortak oyun durumundan gelir. Ganimet karaktere aittir. Düşman seçmek, eşya kuşanmak ve yetenek geliştirmek için aynı kontrolleri kullan. Tüccarlar ve meslek değişimi için sığınağa uğra.

Aynı yerel ağdan oyuna girmek için sunucuyu çalıştıran bilgisayarın yerel adresi ve 3000 numaralı bağlantı noktasını kullan. Çevrimiçi barındırma için `Dockerfile` ve `render.yaml` mevcut.

```sh
npm test
```
