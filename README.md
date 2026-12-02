# CyberBlog

Siber güvenlik yazıları için statik blog. Kurulum, derleme ya da Node.js gerekmez —
yazıları `posts/` klasörüne **Markdown** olarak eklersin, site kalanını halleder.
Tüm kütüphaneler `assets/vendor/` içinde yerel olarak duruyor; site internetsiz de çalışır.

```
CyberBlog/
├── index.html          # Ana sayfa (giriş, Blog / Hakkımda blokları, son yazı, konular)
├── blog.html           # Tüm yazılar (arama, etiket filtresi, aya göre gruplu)
├── hakkimda.html       # Hakkımda sayfası (yolculuk, araçlar, CV)
├── post.html           # Tek yazı görüntüleyici
├── assets/
│   ├── css/style.css   # Tüm tasarım — renkler en üstteki değişkenlerde
│   ├── js/app.js       # Liste + Markdown render mantığı
│   ├── vendor/         # marked + highlight.js + DOMPurify (yerel kopya, dokunma)
│   ├── img/            # Yazılarda kullanacağın görseller (+ profil.jpg)
│   └── cv/             # Burak-Bozkir-CV.pdf (Hakkımda'daki "CV'yi indir" butonu)
├── posts/
│   ├── index.json      # YAZI LİSTESİ — her yeni yazıda buraya kayıt eklenir
│   ├── _sablon.md      # Yeni yazı şablonu (kopyala-yapıştır)
│   └── *.md            # Yazıların
└── .nojekyll           # GitHub Pages'in dosyaları olduğu gibi sunması için
```

Ana sayfa, blog sayfası ve yazı sayısı `posts/index.json`'dan otomatik dolar —
yeni yazı eklediğinde başka bir HTML dosyasına dokunman gerekmez.

---

## 1. Siteyi bilgisayarında açmak

⚠️ `index.html`'e **çift tıklama.** Site yazıları `fetch` ile okuduğu için `file://`
üzerinden çalışmaz. Küçük bir yerel sunucu gerekir.

Bu klasörde bir terminal (PowerShell) aç ve şunu çalıştır:

```powershell
python -m http.server 8000
```

Sonra tarayıcıda: **http://localhost:8000**

Durdurmak için terminalde `Ctrl + C`.

> Python kurulu değilse: https://www.python.org/downloads/ — kurulumda
> "Add python.exe to PATH" kutusunu işaretle.

---

## 2. Yeni yazı eklemek (3 adım)

**Adım 1 —** `posts/_sablon.md` dosyasını kopyala, adını yazının kısa adıyla değiştir.
Dosya adı kuralı: sadece küçük harf, rakam ve tire. Türkçe karakter ve boşluk kullanma.

```
posts/burp-suite-kurulumu.md
```

**Adım 2 —** Dosyanın içini yaz. Markdown biliyorsan zaten hazırsın; bilmiyorsan şablon
içindeki örnekler yeterli. Başlığı dosyanın içine yazmana gerek yok — o `index.json`'dan geliyor.

**Adım 3 —** `posts/index.json` dosyasının **en üstüne** yeni kaydı ekle:

```json
[
  {
    "slug": "burp-suite-kurulumu",
    "title": "Burp Suite Kurulumu ve İlk Ayarlar",
    "date": "2026-09-10",
    "summary": "Proxy'yi tarayıcıya bağlamak, sertifika kurmak ve ilk isteği yakalamak.",
    "tags": ["Burp Suite", "Araçlar", "Web Security"]
  },
  ...
]
```

Alanların anlamı:

| Alan | Açıklama |
|---|---|
| `slug` | Dosya adının `.md`'siz hali. **Birebir aynı olmalı.** |
| `title` | Sayfada görünen başlık |
| `date` | `YYYY-AA-GG` formatında. Liste tarihe göre yeniden eskiye sıralanır. |
| `summary` | Kartta görünen 1-2 cümlelik özet |
| `tags` | Etiketler. Ana sayfada otomatik filtre butonu olur. |

⚠️ JSON'da kayıtlar arasına **virgül** koymayı unutma, sonuncudan sonra virgül **olmayacak**.
Sayfa boş geliyorsa ilk şüphelenilecek yer burasıdır.

### Açık / koyu temaya uyumlu görseller (diyagramlar)

Bir görselin iki sürümünü hazırla ve aynı klasöre koy:

```
assets/img/yapay-zeka/miras-problemi-light.png   ← açık tema
assets/img/yapay-zeka/miras-problemi-dark.png    ← koyu tema
```

Yazıda **sadece `-light` sürümünü** çağır:

```markdown
![Açıklama](assets/img/yapay-zeka/miras-problemi-light.png)
```

Site koyu temadayken `-dark` sürümünü otomatik gösterir, tema düğmesine basınca anında
değiştirir. `-dark` dosyası yoksa `-light` sürümüne geri döner. Adı `-light` ile
bitmeyen görseller (ekran görüntüleri vb.) olduğu gibi kalır.

---

## 3. GitHub Pages'te yayınlamak

### İlk kurulum (bir kez)

1. https://github.com adresinde hesabına gir → sağ üstten **New repository**.
2. Repository adı: **`kullaniciadin.github.io`** (kendi kullanıcı adınla, birebir bu formatta).
3. **Public** seç, başka hiçbir kutuyu işaretleme → **Create repository**.
4. Bilgisayarında bu klasörde terminal aç:

```powershell
git init
git add .
git commit -m "İlk yayın"
git branch -M main
git remote add origin https://github.com/KULLANICIADIN/KULLANICIADIN.github.io.git
git push -u origin main
```

5. GitHub'da repo sayfasında **Settings → Pages** → Source: **Deploy from a branch**,
   Branch: **main / (root)** → **Save**.
6. 1-2 dakika sonra sitesi yayında: **https://kullaniciadin.github.io**

> Git kurulu değilse: https://git-scm.com/downloads

### Her yeni yazıdan sonra

```powershell
git add .
git commit -m "Yeni yazı: Burp Suite kurulumu"
git push
```

Push'tan ~1 dakika sonra site kendini günceller.

---

## 4. Kişiselleştirme

| Ne | Nerede |
|---|---|
| Ana sayfa sloganı ve tanıtım cümlesi | `index.html` → `<section class="hero">` |
| Hakkımda metni, "Şu an", yolculuk, araçlar | `hakkimda.html` |
| Sosyal linkler (GitHub, LinkedIn, TryHackMe, e-posta) | Her HTML dosyasının altındaki `id="iletisim"` bölümü (hepsinde aynı). TryHackMe linkinde `KULLANICI_ADIN` yerine kullanıcı adını yaz |
| Profil fotoğrafı | `assets/img/profil.jpg` koyman yeterli — dosya yoksa alan gizli kalır |
| CV | `assets/cv/Burak-Bozkir-CV.pdf` |
| Renkler (açık + koyu tema) | `assets/css/style.css` en üstteki `:root` ve `[data-theme="dark"]` blokları |
| Vurgu rengi | `--accent` değişkeni — iki temada ayrı ayrı |
| Varsayılan tema | Ziyaretçinin cihaz ayarı (açık/koyu); düğmeyle seçilen tema tarayıcıda hatırlanır |

---

## Yayın: Vercel + burakbozkir.com

Site artık **Vercel**'de yayında (`https://www.burakbozkir.com`). GitHub'a her push'ta Vercel siteyi kendiliğinden günceller.
Vercel her şeyi doğru gösterdikten sonra GitHub Pages'i kapat (repo → Settings → Pages → Unpublish),
yoksa site iki adreste birden yayında kalır.

---

## Sorun giderme

| Belirti | Sebep |
|---|---|
| "Yazılar yüklenemedi" | Siteyi yerel sunucu olmadan açtın (bkz. bölüm 1) veya `index.json` bozuk |
| Yazıya tıklayınca "yazı yüklenemedi" | `slug` ile `.md` dosya adı birebir aynı değil |
| Tarih yanlış görünüyor | `date` alanı `YYYY-AA-GG` formatında değil |
| GitHub Pages'te sayfa boş | Repo adı `kullaniciadin.github.io` değil ya da Pages ayarı kaydedilmemiş |

---

## 5. SEO ve arama motorları

Site temel SEO için hazır: `sitemap.xml`, `robots.txt`, Open Graph etiketleri ve her yazıya özel başlık/açıklama var.

### Yeni yazı eklerken sitemap'i güncelle

`sitemap.xml` dosyasını aç, mevcut bir `<url>` bloğunu kopyalayıp yeni yazının bilgileriyle doldur:

```xml
  <url>
    <loc>https://burak-bozkir.github.io/post.html?p=YENI-SLUG</loc>
    <lastmod>2026-09-10</lastmod>
    <priority>0.8</priority>
  </url>
```

`YENI-SLUG` = yazının `index.json`'daki slug'ı. (Zorunlu değil ama Google yeni yazıyı daha hızlı bulur.)

### Google Search Console'a ekleme (trafik + indeksleme takibi)

1. https://search.google.com/search-console adresine Google hesabınla gir
2. **URL prefix** seç → `https://burak-bozkir.github.io/` yaz
3. Doğrulama yöntemi: **HTML tag** seç → sana bir `<meta name="google-site-verification" ...>` satırı verir
4. O satırdaki `content` kodunu kopyala, HTML dosyalarındaki şu satıra yapıştır (şu an zaten ekli):

```html
<meta name="google-site-verification" content="BURAYA_KODUN">
```

5. Push at, sonra Search Console'da **Verify**'a bas
6. Doğrulandıktan sonra: **Sitemaps** menüsüne git → `sitemap.xml` yaz → Submit

Birkaç gün içinde hangi aramalarda çıktığını, kaç tıklama aldığını görürsün.

---

## 6. Ziyaretçi sayacı (GoatCounter — ücretsiz, gizlilik dostu)

Kaç kişi geldiğini, hangi sayfanın popüler olduğunu görmek için:

1. https://www.goatcounter.com/ → ücretsiz hesap aç, bir kod (site adı) belirle (örn. `cyberblog`)
2. Sana verdiği script satırını `index.html`, `blog.html`, `hakkimda.html` ve `post.html` dosyalarında `</body>`'den hemen önce ekle:

```html
<script data-goatcounter="https://SENIN-KODUN.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
```

3. Push at. Panelinden ziyaretleri canlı izlersin.

> Not: GoatCounter çerez kullanmaz, KVKK/GDPR uyumludur — çerez uyarısı eklemene gerek kalmaz. Google Analytics'e göre çok daha basit.
