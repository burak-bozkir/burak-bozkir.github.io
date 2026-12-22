# CyberBlog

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

💡 İsteğe bağlı: `sitemap.xml`'deki bir `<url>` bloğunu kopyalayıp yeni yazının slug'ı ve tarihiyle ekle; Google yazıyı daha hızlı bulur.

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
