Bu writeup, TryHackMe'nin **Deaddrop** odasını çözüyor. Oda güzel bir kurumsal senaryo sunuyor: dışarıdan erişilemeyen bir **DMZ** ağının arkasına, tek açık kapıdan (bir web sunucusu) girip **pivoting** ile iç domain'e sızıyor ve sonunda Domain Admin flag'ini okuyoruz. Web açıklarından APK tersine mühendisliğine, oradan SOCKS proxy ile AD'ye kadar birçok tekniği tek zincirde birleştiriyor.

> Not: Flag'i bilerek sansürledim. Teknikler yalnızca izinli ortamlarda (THM/HTB, kendi lab'ın) denenmelidir.

## Topoloji

Üç makine var; ama ikisi **DMZ içinde**, yani dışarıdan doğrudan erişilemiyor:

| Makine | IP | Erişim |
|---|---|---|
| WebServer | 192.168.11.200 | **Dışarıdan erişilebilir** (giriş noktamız) |
| DEADDROP-WRK | 192.168.11.51 | Sadece iç ağdan |
| DEADDROP-PC | 192.168.11.100 | Sadece iç ağdan (Domain Controller / hedef) |

İçeri açılan tek kapı **WebServer** olduğu için tüm zincir oradan başlıyor. İç makinelere ulaşmak içinse sonradan bir **tünel** kurmamız gerekecek.

## 1. Keşif: WebServer

```bash
nmap -sC -sV 192.168.11.200
```

22 (SSH) ve 80 (HTTP) açık. 80. portta bir **giriş paneli** karşıladı bizi.

## 2. SQL Injection ile Auth Bypass

Panelde biraz keşif yaptıktan sonra giriş formunun **SQL Injection**'a açık olduğunu gördüm. Klasik auth bypass payload'ıyla giriş yaptım:

```sql
' OR '1'='1'--
```

Sorgu `WHERE username='...' AND password='...'` mantığıyla kurulduğu için, bu payload koşulu her zaman doğru yapıp parola kontrolünü yoruma alıyor ve bizi içeri sokuyor.

## 3. Dosya yükleme → Reverse Shell (RCE)

Giriş sonrası bir **dosya yükleme** paneli çıktı. İzin verilen uzantılara bakınca **`.js`** dosyalarının kabul edildiğini gördüm. Backend Node.js olduğu ve yüklenen JavaScript'i çalıştırdığı için, ilk akla gelen şey bir **`.js` uzantılı reverse shell** yüklemek oldu. Dinleyiciyi açıp dosyayı yükleyince kabuk düştü:

```bash
# saldırgan tarafı
nc -lvnp 4444
```

**Neden çalışıyor?** Uygulama, yüklenen dosyayı sadece saklamakla kalmayıp çalıştırıyor. Yükleme kontrolü uzantıya bakıyor ama `.js`'e izin vermek, Node.js arka ucunda doğrudan kod çalıştırma demek. İzin verilen uzantı listesi, çalıştırılabilir bir dili içeriyorsa yükleme açığı RCE'ye döner.

## 4. shadow.bak → offline crack → SSH

WebServer üzerinde biraz dolaşınca bir `backup/` klasöründe **`shadow.bak`** dosyası buldum. Bu, Linux parola hash'lerini içeren `/etc/shadow`'un bir yedeği. Dosyayı kendi makineme indirip çevrimdışı kırdım:

```bash
john --wordlist=/usr/share/wordlists/rockyou.txt shadow.bak
```

Kırılan parolayla `svc-drop` kullanıcısı olarak SSH'ye bağlandım:

```bash
ssh svc-drop@192.168.11.200
```

> Ders: Yedek dosyaları (`.bak`, `.old`, `.zip`) sık sık asıl dosyadan daha az korunur ama aynı hassas veriyi taşır. Bir sisteme düştüğünde `backup`, `bak`, `old` gibi isimleri aramak klasik ama verimli bir alışkanlıktır.

## 5. APK tersine mühendisliği

Sunucuda keşfe devam ederken bir **`.apk`** dosyası (Android uygulaması) buldum. Bunu kendi makineme indirip **jadx-gui** ile açtım — APK'lar temelde paketlenmiş kod olduğu için decompile edilip içindeki sabit değerler okunabilir. İçeride altın değerinde bilgiler vardı:

```java
public static final String API_ENDPOINT = "http://internal.tryhackme.loc/api/v1";
public static final String DEFAULT_PASSWORD = "DropsOfJupiter2026!";
public static final String DEFAULT_USERNAME = "j.harris";
public static final String ENVIRONMENT = "production";
```

Bir kullanıcı adı/parola çifti (`j.harris`) **ve** iç domain'e işaret eden bir endpoint (`internal.tryhackme.loc`). Ama bu domain'e **sadece iç ağdan** erişilebiliyor — işte pivoting ihtiyacı burada doğuyor.

> Ders: Mobil uygulamalara gömülü sabit kimlik bilgileri (hardcoded credentials) gerçek dünyada da çok yaygın bir hatadır. APK dosyası elindeyse jadx ile içindeki string'lere, API adreslerine ve anahtarlara bakmak ilk işlerden olmalı.

## 6. Pivoting: SOCKS proxy ile iç ağa geçmek

`j.harris` bilgilerini doğrulamak ve iç domain'e erişmek için bir **tünel** gerekiyor. `svc-drop` SSH erişimimizi bir **dinamik port yönlendirme (SOCKS proxy)** kurmak için kullanıyoruz:

```bash
ssh -N -D 1080 svc-drop@192.168.11.200
```

- `-D 1080` → yerel 1080 portunda bir SOCKS proxy açar; bu proxy'ye giden tüm trafik WebServer üzerinden, yani iç ağ içinden çıkar
- `-N` → komut çalıştırma, sadece tüneli kur

Sonra `proxychains`'i bu proxy'yi kullanacak şekilde ayarlayınca (`/etc/proxychains4.conf` → `socks5 127.0.0.1 1080`), araçlarımız artık iç ağa erişebiliyor:

```bash
# önce domain'i /etc/hosts'a ekle (internal.tryhackme.loc → DC IP)
proxychains nxc smb 192.168.11.100 -u j.harris -p 'DropsOfJupiter2026!'
```

**Neden işe yarıyor?** WebServer hem dışarıya hem iç ağa bağlı. SSH dinamik tüneli, bizim trafiğimizi onun üzerinden iç ağa taşıyarak DMZ sınırını aşıyor — DEADDROP-PC'ye sanki içerideymişiz gibi ulaşıyoruz.

## 7. LDAP keşfi ve yetki doğrulama

`nxc smb` kimlik bilgilerini doğruladıktan sonra, `j.harris`'in domain'deki yetkisini anlamak için LDAP sorgusu çekiyoruz:

```bash
proxychains ldapsearch -x -H ldap://192.168.11.100 \
  -D 'j.harris@tryhackme.loc' -w 'DropsOfJupiter2026!' \
  -b 'DC=tryhackme,DC=loc' '(sAMAccountName=j.harris)' memberOf
```

Çıktı, `j.harris`'in **Domain Admins** grubuna üye olduğunu gösteriyor — yani flag'i okuyabilecek yetkiye sahibiz.

## 8. Flag'i okumak

Domain admin yetkisiyle, WinRM üzerinden tek komutla flag'i okuyoruz (hepsi proxy üzerinden):

```bash
proxychains nxc winrm 192.168.11.100 -u j.harris -p 'DropsOfJupiter2026!' \
  -x 'type C:\Users\Administrator\Desktop\flag.txt'
```

```
THM{r3d4ct3d}
```

Oda tamamlandı.

## Çıkarımlar

- **DMZ, pivoting'i zorunlu kılar.** İki makine dışarıdan kapalıydı; tek açık kapı (WebServer) üzerinden SSH SOCKS tüneliyle içeri geçtik. "Erişemiyorum" değil, "nereden erişebilirim" diye düşünmek gerekiyor.
- **Dosya yükleme + çalıştırılabilir uzantı = RCE.** `.js`'e izin vermek, Node.js arka ucunda doğrudan kod çalıştırma demekti.
- **APK'lar sır deposudur.** jadx ile decompile edip hardcoded kimlik bilgilerini okumak zinciri iç domain'e bağladı.
- **Zincirleme düşün.** Tek başına hiçbir adım "domain compromise" değildi; SQLi → RCE → hash crack → APK → pivot → AD şeklinde birikerek sonuca ulaştı.

## Savunma tarafı

- **SQLi:** Parametreli sorgu (prepared statement) kullan; girdiyi sorguya string olarak gömme.
- **Dosya yükleme:** Yüklenen dosyaları **asla çalıştırma**; web kökü dışında, çalıştırma izni olmayan bir dizinde sakla; uzantı beyaz listesi yalnızca zararsız türleri içersin.
- **Yedek hijyeni:** `shadow.bak` gibi hassas yedekleri web sunucusundan erişilebilir yerlerde bırakma; yedekler şifreli ve erişimi kısıtlı olmalı.
- **Mobil uygulama güvenliği:** Kimlik bilgilerini, API anahtarlarını APK içine **gömme**; sunucu tarafı kimlik doğrulama kullan, sırları istemciye verme.
- **Ağ segmentasyonu:** DMZ fikri doğruydu ama WebServer'ın iç ağa SSH ile köprü olması zinciri kurdu — DMZ sunucularından iç ağa giden trafiği sıkı kısıtla.
- **En az yetki:** `j.harris` gibi bir hesabın Domain Admins'te olması felaket; ayrıcalıklı grupları düzenli denetle.

Bu oda, gerçek bir kurumsal saldırının minyatürü: bir web açığından başlayıp, pivoting ile segmentasyonu aşıp, AD'de en yüksek yetkiye ulaşmak. [AD serisindeki](post.html?p=tryhackme-active-directory-basics) kavramların — domain, kimlik doğrulama, Domain Admins — gerçek bir zincirde nasıl birleştiğini güzel gösteriyor.
