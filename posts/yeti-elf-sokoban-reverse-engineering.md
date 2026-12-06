Bu yazı, **Advent of Cyber 2026** etkinliğinin ikinci yan görevi (**Side Quest 2**) olan **Box Office** için bir writeup. Görevin açıklaması tek cümleden ibaret: Bandit Yeti bir video mesajı göndermiş ve bizden ondan *"içine derin bakmamızı"* istiyor.

Elime tek bir `.mp4` dosyası verildi. Video gibi görünen bu dosyanın içinden bir ELF binary'si, onun içinden de bir **Sokoban** (kutu itme) oyunu çıktı. İşin ilginç yanı şu: Bu CTF aslında oyunu oynayarak çözülebiliyordu. Ben ise oyunda takılınca işi tersine mühendisliğe döktüm ve flag'e **zor yoldan**, Ghidra ve bir Python çözücüyle ulaştım. Bu yazıda hem ne yaptığımı hem de her adımı **neden** attığımı anlatıyorum.

> Not: Flag formatı bu challenge'da alışılmış `XXX{...}` değil, `ABC-DEFGH` şeklinde (3 harf, tire, 5 harf). Sonda neden böyle olduğu da netleşecek.

## 1. Giriş: Dosyanın içindeki bilmece

Her şeyden önce ilk işim dosyanın adını `yeti.mp4` olarak değiştirmek oldu. Analiz boyunca komutlarda hep bu kısa ismi kullanacağım.

Bilinmeyen bir dosyayla karşılaştığımda ilk refleksim içindeki okunabilir metinlere bakmak:

```bash
strings yeti.mp4
```

![strings çıktısında bilmece ve hex dizisi](assets/img/yeti/string.png)

Çıktının içinde dört satırlık bir bilmece ve hemen altında uzun bir hex dizisi duruyordu. Bilmecenin anahtar kısımları şunlardı:

- **"the first bytes you bend"** → dosyanın ilk baytlarını değiştir.
- **"sixty-four runes overwrite"** → 64 baytın üzerine yaz.
- **"the elf beneath wakes"** → altta uyuyan bir **ELF** (Linux çalıştırılabilir formatı) uyanacak.

Bilmecenin altındaki hex dizisi `7f454c46` ile başlıyor. Bu dört bayt `\x7fELF` demek, yani her ELF dosyasının başındaki **magic byte**'lar. Bu dizi, dosyanın başına yazılacak 64 baytlık bir ELF header'ı. 64 sayısı da tesadüf değil, çünkü 64-bit bir ELF dosyasının header'ı tam olarak **64 bayttır**.

Kısacası mesaj netti: Dosyanın ilk 64 baytında video (MP4) header'ı var. Onu bu hex diziyle değiştirirsem, altında saklanan program çalışabilir hale gelecek.

## 2. MP4'ü ELF'e çevirmek

Header'ı değiştirmek için bir hex editör kullandım:

```bash
hexeditor yeti.mp4
```

`strings` çıktısındaki hex diziyi dosyanın en başına, `0x00`–`0x3F` aralığına (ilk 64 bayt) yazdım ve kaydettim:

![Hex editörde ilk 64 bayt ELF header ile değiştirilmiş hali](assets/img/yeti/hexeditor.png)

Görselde dikkat edilecek iki şey var:

- İlk dört satır artık `7F 45 4C 46` (`.ELF`) ile başlayan bir ELF header'ı.
- `0x40`'tan sonrası hâlâ MP4 dünyasına ait: `trak`, `tkhd`, `edts`, `mdia` gibi kutu (box) isimleri olduğu gibi duruyor.

**Neden işe yarıyor?** İşletim sistemi bir dosyayı çalıştırırken uzantıya bakmaz, ilk baytlara bakar. Challenge yazarı sadece başlığı MP4'e çevirip programın geri kalanını yerinde bırakmış. Başlığı geri koyunca çekirdek dosyayı yeniden bir program olarak tanıyor.

Sonra dosyayı çalıştırılabilir yapıp başlattım:

```bash
chmod +x yeti.mp4
./yeti.mp4
```

## 3. Oyun: Sokoban

Karşıma renkli bir başlık ve küçük bir kutu itme oyunu çıktı:

![Terminalde açılan Sokoban oyunu](assets/img/yeti/oyun.png)

Kurallar ekranın altında yazıyordu:

- `@` oyuncu, turuncu harfler kutular (`a`, `b`, `c`, `d`).
- Üstteki `B C D` ve `F G H I J` harfleri hedef karolar.
- Kutuları karolara itmek gerekiyor ve son konumları soldan sağa **artan** sırada olmalı (`a < b < c < d`).
- Flag, kutular yerleşince karo satırının okunuşu. Üzerinde kutu olan karo o kutunun harfini, boş karo kendi harfini gösteriyor. Ekranda örnek bile verilmiş: `ACB FCHDJ`.
- Kontroller: `w/a/s/d` hareket, `u/z` geri al, `r` sıfırla, `q` çıkış.

Kâğıt üzerinde basit görünüyor. Pratikte ise bir süre oynadıktan sonra çözümü göremedim. Kutular dar koridorlarda birbirini kilitliyor ve yanlış bir itme bütün denemeyi çöpe atıyor. Bu noktada oyunla uğraşmayı bırakıp programın kendisine bakmaya karar verdim.

## 4. Ghidra: Oyunun kodunu açmak

Bir yapay zekâ ile fikir alışverişi yaptım. Ortak sonuç şuydu: Oyunun haritası ve kuralları binary'nin içinde bir yerde duruyor. Onları dışarı çıkarabilirsem, çözümü bir bilgisayara aratabilirim.

Dosyayı Ghidra'ya attım:

![Ghidra'da fonksiyon listesi ve decompile edilmiş kod](assets/img/yeti/ghidra.png)

Sol taraftaki Symbol Tree ilk ipucu: Sadece `entry` ve sekiz adet `FUN_` fonksiyonu var, `main` yok. Bu da programın standart kütüphane kullanmadan elle yazılmış küçük bir kod parçası olduğunu gösteriyor. Fonksiyon sayısı az olduğu için hepsini tek tek okumak mümkündü.

Sağdaki decompile penceresinde `FUN_00d6400b` görünüyor. Burada şu ifade dikkat çekiyor:

```c
(char)lVar4 * 'm' + 0x5a ^ *(byte *)(param_4 + lVar4)
```

`'m'` aslında `0x6d`. Yani her bayt, sırasına bağlı bir anahtarla (`i * 0x6d + 0x5a`) **XOR**'lanıyor. Oyunun metinleri ve haritası `strings` çıktısında bu yüzden görünmüyor: Diskte şifreli duruyorlar ve ancak çalışma anında çözülüyorlar.

Decompile edilmiş kodu yapay zekâ ile paylaştım ve birlikte analiz ettik. Harita da aynı mantıkla saklanmıştı. `0xd65176` adresindeki bir tablo, her hücrenin koordinatına bağlı bir anahtarla çözülüyordu:

```text
decode_cell(x, y) = (11*x + 29*y + 0x37) XOR table[76*y + x]

x = sütun (0..75)
y = satır (0..27)
her satır 76 bayt
```

Anahtar karmaşık görünse de tamamen **deterministik**: sadece `x` ve `y`'ye bağlı. Formülü bilen herkes tabloyu oyunu çalıştırmadan çözebilir. Bir sonraki adımda bu formül doğrudan çözücünün içine giriyor.

## 5. Python çözücü

Bu analizin sonunda yapay zekâ, binary'den haritayı ve kuralları okuyup bulmacayı çözen bir Python script'i yazdı. Kullandığım `solver.py` dosyası şu:

```python
#!/usr/bin/env python3
import sys, collections

BASE      = 0x400000
TABLE_VA  = 0xd65176      # obfuscate string tablosunun sanal adresi
STRIDE    = 76            # her satir 76 byte
ROWS      = 28

def load_table(path):
    data = open(path, "rb").read()
    return data[TABLE_VA - BASE:]

def decode_cell(table, x, y):
    # Binary'deki FUN_00d63e6d ile birebir ayni (32-bit tasma dahil)
    eax = (11 * x) & 0xffffffff
    edx = eax
    eax = ((eax & 0xffffff00) | 0x1d)   # al = 0x1d
    eax = (eax * y) & 0xffffffff
    return ((edx + eax + 0x37) & 0xff) ^ table[STRIDE * y + x]

def build_grid(table):
    return ["".join(chr(decode_cell(table, x, y)) for x in range(STRIDE))
            for y in range(ROWS)]

def parse(grid):
    walls, tiles, crates, player = set(), {}, {}, None
    for y, row in enumerate(grid):
        for x, c in enumerate(row):
            if   c == '#':             walls.add((x, y))
            elif c == '@':             player = (x, y)
            elif 'a' <= c <= 'z':      crates[(x, y)] = c      # kutular
            elif 'A' <= c <= 'Z':      tiles[(x, y)]  = c      # hedef karolar
    return walls, tiles, crates, player

def solve(walls, tiles, crates, player):
    tilecells = set(tiles)
    start_cr  = tuple(sorted((x, y, l) for (x, y), l in crates.items()))

    def goal(cr):
        if any((x, y) not in tilecells for (x, y, l) in cr):
            return False
        labels = [t[2] for t in sorted(cr, key=lambda t: t[0])]
        return labels == ['a', 'b', 'c', 'd']   # soldan saga artan

    def neighbors(state):
        (px, py), cr = state
        cset = {(x, y): l for (x, y, l) in cr}
        for dx, dy, mv in [(0,-1,'w'), (0,1,'s'), (-1,0,'a'), (1,0,'d')]:
            nx, ny = px + dx, py + dy
            if (nx, ny) in walls:
                continue
            if (nx, ny) in cset:                      # kutu it
                bx, by = nx + dx, ny + dy
                if (bx, by) in walls or (bx, by) in cset:
                    continue
                l = cset[(nx, ny)]
                ncr = tuple(sorted([t for t in cr if not (t[0]==nx and t[1]==ny)]
                                   + [(bx, by, l)]))
                yield ((nx, ny), ncr), mv
            else:
                yield ((nx, ny), cr), mv

    start = (player, start_cr)
    seen  = {start: None}
    dq    = collections.deque([start])
    while dq:
        st = dq.popleft()
        if goal(st[1]):
            path = []
            s = st
            while seen[s] is not None:
                prev, mv = seen[s]; path.append(mv); s = prev
            return st, "".join(reversed(path))
        for ns, mv in neighbors(st):
            if ns not in seen:
                seen[ns] = (st, mv); dq.append(ns)
    return None, None

def flag_from(state, tiles):
    (_, cr) = state
    cset = {(x, y): l for (x, y, l) in cr}
    xs   = sorted(x for (x, y) in tiles if y == 6)   # karolar 6. satirda
    row  = "".join(cset[(x, 6)].upper() if (x, 6) in cset else tiles[(x, 6)]
                   for x in xs)
    # sol grup (B,C,D karolari) + '-' + sag grup (F,G,H,I,J)
    return row[:3] + "-" + row[3:]

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "yeti.mp4"
    table = load_table(path)
    grid  = build_grid(table)

    print("=== cozulmus board (maze) ===")
    for y, row in enumerate(grid):
        if any(c not in ' #' for c in row) or 4 <= y <= 11:
            print(f"{y:2d} {row[30:46]}")

    walls, tiles, crates, player = parse(grid)
    print("\nplayer:", player)
    print("crates:", crates)
    print("tiles :", tiles)

    state, moves = solve(walls, tiles, crates, player)
    if state is None:
        print("\n[!] cozum bulunamadi")
        return
    print(f"\nkazanan hamleler ({len(moves)}): {moves}")
    print("\n>>> FLAG:", flag_from(state, tiles))

if __name__ == "__main__":
    main()
```

Script beş parçadan oluşuyor:

- **`load_table`:** Program belleğe `0x400000` taban adresinden yükleniyor. Bu yüzden tablonun dosyadaki yeri, sanal adresten taban adresi çıkarılarak bulunuyor (`0xd65176 - 0x400000`).
- **`decode_cell`:** Ghidra'daki fonksiyonu register register taklit ediyor. Koddaki `al = 0x1d` satırı aslında `29 * y` çarpımının yarısı (`0x1d = 29`). Üst baytlardan gelen kısım her zaman 256'nın katı olduğu için sondaki `& 0xff` ile düşüyor. Sonuç, yukarıdaki `11*x + 29*y + 0x37` formülüyle birebir aynı çıkıyor.
- **`parse`:** Çözülmüş haritayı okuyup `#` karakterlerini duvar, `@`'i oyuncu, küçük harfleri kutu, büyük harfleri karo olarak ayırıyor.
- **`solve`:** Asıl işi yapan **BFS** (genişlik öncelikli arama). Oyuncunun konumu ve kutuların `(x, y, harf)` listesi birlikte bir "durum" sayılıyor ve her hamle yeni bir duruma götürüyor. BFS durumları katman katman tarıyor. Bir durumu kazanmış saymak için iki şart arıyor: bütün kutular karolarda olmalı ve soldan sağa sıralandıklarında `a, b, c, d` okunmalı. `seen` sözlüğü hem aynı durumu iki kez taramayı engelliyor hem de sonunda hamle dizisini geriye doğru kurmaya yarıyor.
- **`flag_from`:** 6. satırdaki karoları soldan sağa okuyor. Üzerinde kutu olan karo için kutunun büyük harfini, boş karo için kendi harfini yazıyor, araya da tire koyuyor.

Script'i çalıştırdım:

```bash
python3 solver.py ./yeti.mp4
```

![solver.py çıktısı: decode edilmiş harita, kazanan hamleler ve flag](assets/img/yeti/solver.png)

Çıktının başında, XOR'dan çözülmüş (decode edilmiş) haritanın **başlangıç hali** var. Yani oyun açıldığında ekranda gördüğümüz düzen bu:

```text
 5   ############
 6   ##BCD#FGHIJ#
 7   #  #      ##
 8   # b c#d##a #
 9   # #        #
10   #   #@ #####
11   ############
```

Haritayı görünce oyunda neden takıldığım da anlaşıldı. Kutuların başlangıç sırası soldan sağa `b, c, d, a`. Hepsini olduğu yerden yukarı itmek en doğal hamle gibi duruyor. Ama o zaman sıra `b, c, d, a` olarak kalıyor ve kural bozuluyor. Geçerli çözümde:

- En sağda başlayan **`a` kutusu**, öteki kutuların arasından geçip sol gruptaki **`D`** karosuna kadar gitmek zorunda.
- En solda başlayan **`b` kutusu** ise sağ gruba, **`F`** karosuna taşınıyor.
- `c` **`I`**'ya, `d` **`J`**'ye yerleşiyor.

Yani kutuların dar koridorlarda yer değiştirmesi gerekiyor. Elle oynarken gözden kaçırdığım şey buydu. Çözücü yaklaşık **8,6 milyon durum** taradıktan sonra **tek geçerli dizilimi** buldu. Bu dizilime giden yol 127 hamle sürüyor.

127 hamle oynandıktan sonra harita şu hale geliyor:

```text
 5   ############
 6   ##BCa#bGHcd#
 7   #  #     @##
 8   #    # ##  #
 9   # #        #
10   #   #  #####
11   ############
```

Dört kutunun hepsi artık 6. satırdaki karoların üzerinde: `a` sol gruptaki `D`'de, `b` `F`'de, `c` `I`'da, `d` `J`'de. Soldan sağa okununca sıra `a, b, c, d`, yani kural sağlanmış durumda.

## Sonuç: Flag

Kazanan dizilimde karo satırı şöyle okunuyor:

```text
 [B] [C] [D]   [F] [G] [H] [I] [J]
  ·   ·   a     b   ·   ·   c   d
 ─────────────────────────────────
  B   C   A  -  B   G   H   C   D
```

```text
BCA-BGHCD
```

Formatın nedeni de ortaya çıkmış oldu: İlk 3 harf sol grubun (`B C D`), son 5 harf sağ grubun (`F G H I J`) okunuşu.

## Çıkarılan dersler

- **Bazen kestirme yol en zor yoldur.** Bu CTF oyunu oynayarak çözülebiliyordu. Ben tersine mühendisliğe girerek işi uzattım, ama karşılığında Ghidra'da gerçek bir binary okumayı, XOR ile gizlenmiş veriyi çözmeyi ve bir BFS çözücünün nasıl çalıştığını öğrendim. "Zor yol" bu yüzden boşa gitmedi.
- **Uzantıya ve başlığa güvenme.** `.mp4` uzantısı ve video header'ı yalnızca bir kılıktı. Bir dosyanın ne olduğunu ilk baytları ve içeriği söyler.
- **Client'a / binary'ye güvenme.** Kullanıcının elindeki her şey okunabilir. Flag'i ya da bir sırrı istemci tarafına koyup "oyunu bitirmeden göremez" demek, saldırganı sadece biraz yavaşlatır.
- **Obfuscation ≠ güvenlik.** Konuma bağlı XOR anahtarı ilk bakışta karmaşık görünüyor. Formül bir kez okunduğunda ise tüm tablo saniyeler içinde çözülüyor. Gizleme maliyeti artırır, koruma sağlamaz.
- **Yapay zekâ iyi bir düşünme ortağı.** Decompile edilmiş kodu bir yapay zekâ ile birlikte okumak, tek başıma saatler sürecek analizi hızlandırdı. Ama doğru soruyu sormak ve çıkan sonucu doğrulamak yine bana kalıyordu.

Kullandığım araçlar: `strings`, `hexeditor`, Ghidra, Python ve bir yapay zekâ asistanı.
