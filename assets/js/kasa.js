(function () {
  var $ = function (id) { return document.getElementById(id); };
  var durum = $("kasaDurum");
  var panels = ["girisForm", "misafirPanel", "adminPanel", "tebrik"];

  function goster(id) {
    panels.forEach(function (p) { $(p).hidden = p !== id; });
  }

  function yaz(metin) { durum.textContent = metin; }

  function cikis() {
    document.cookie = "rol=; Max-Age=0; Path=/; SameSite=Lax";
    yukle();
  }

  function yukle() {
    yaz("$ bağlantı kuruluyor…");
    fetch("/api/kasa", { cache: "no-store", credentials: "same-origin" })
      .then(function (r) {
        if (r.status === 404) throw new Error("api-yok");
        return r.json().then(function (j) { return { status: r.status, j: j }; });
      })
      .then(function (res) {
        var j = res.j;
        if (res.status !== 200) { yaz("$ hata: " + (j.hata || "bilinmeyen")); goster(null); return; }

        if (j.durum === "giris-yok") {
          yaz("$ kimlik doğrulama gerekli.");
          goster("girisForm");
        } else if (j.durum === "misafir") {
          yaz("$ hoş geldin.");
          $("rolAdi").textContent = j.rol;
          goster("misafirPanel");
        } else if (j.durum === "admin") {
          yaz("$ hoş geldin, yönetici.");
          $("arsiv").textContent = j.arsiv;
          goster("adminPanel");
        }
      })
      .catch(function (e) {
        yaz(e.message === "api-yok"
          ? "$ kasa sunucusuna ulaşılamadı. (Bu sayfa yalnızca yayındaki sitede ya da 'vercel dev' ile çalışır.)"
          : "$ bağlantı hatası. Biraz sonra tekrar dene.");
        goster(null);
      });
  }

  $("girisForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    var hata = $("girisHata");
    hata.hidden = true;
    fetch("/api/giris", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kullanici: f.kullanici.value, parola: f.parola.value })
    })
      .then(function (r) {
        if (r.ok) { f.reset(); yukle(); return; }
        hata.textContent = "erişim reddedildi.";
        hata.hidden = false;
      })
      .catch(function () {
        hata.textContent = "bağlantı hatası.";
        hata.hidden = false;
      });
  });

  $("flagForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var deger = e.target.flag.value.trim();
    var sonuc = $("flagSonuc");
    fetch("/api/flag", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag: deger })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.dogru) {
          var konu = encodeURIComponent("Kasa çözüldü");
          var govde = encodeURIComponent(
            "Merhaba Burak,\n\nFlag: " + deger +
            "\n\nHall of Fame'de görünmesini istediğim ad:\nLink (isteğe bağlı):\n"
          );
          $("hofMail").href = "mailto:bozkirburak@outlook.com?subject=" + konu + "&body=" + govde;
          yaz("$ flag doğrulandı.");
          goster("tebrik");
        } else {
          sonuc.textContent = "yanlış flag. arşive bir daha bak.";
          sonuc.className = "kasa-line kasa-err";
          sonuc.hidden = false;
        }
      })
      .catch(function () {
        sonuc.textContent = "bağlantı hatası.";
        sonuc.className = "kasa-line kasa-err";
        sonuc.hidden = false;
      });
  });

  $("cikis1").addEventListener("click", cikis);
  $("cikis2").addEventListener("click", cikis);
  yukle();
})();
