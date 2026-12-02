(function konsolIpucu() {
  try {
    var logo = [
      " _     _     ",
      "| |__ | |__  ",
      "| '_ \\| '_ \\ ",
      "| |_) | |_) |",
      "|_.__/|_.__/ "
    ].join("\n");
    console.log("%c" + logo, "font-family:monospace;color:#FF5A47;font-weight:700");
    console.log(
      "%cMerak ettin, değil mi?%c\nBu sitede kilitli bir kasa var.\nBotların girmemesi istenen yerlere bir göz at.",
      "font-family:monospace;font-size:14px;font-weight:700",
      "font-family:monospace;font-size:12px;line-height:1.6"
    );
  } catch (e) {}
})();

// Temaya duyarlı görseller: "ad-light.png" ile biten görseller koyu temada
// otomatik olarak "ad-dark.png" sürümüne geçer (png/svg/webp/jpg).
var THEMED_IMG = /-(light|dark)(\.(?:png|svg|webp|jpe?g))$/i;
function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }
function themedSrc(src, dark) { return src.replace(THEMED_IMG, (dark ? "-dark" : "-light") + "$2"); }
function syncThemedImages(root) {
  var dark = isDark();
  (root || document).querySelectorAll("img").forEach(function (img) {
    var src = img.getAttribute("src") || "";
    if (!THEMED_IMG.test(src)) return;
    var want = themedSrc(src, dark);
    if (want === src) return;
    img.onerror = function () { this.onerror = null; this.src = themedSrc(want, false); };
    img.setAttribute("src", want);
  });
}

(function initTheme() {
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    function label() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.setAttribute("aria-label", dark ? "Açık temaya geç" : "Koyu temaya geç");
    }
    label();
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("cb-theme", next); } catch (e) {}
      label();
      syncThemedImages();
    });
  });
})();

var AYLAR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function parseDate(iso) { var d = new Date(iso + "T00:00:00"); return isNaN(d) ? null : d; }
function trDate(iso) {
  var d = parseDate(iso);
  return d ? d.getDate() + " " + AYLAR[d.getMonth()] + " " + d.getFullYear() : iso;
}
function dotDate(iso) {
  var d = parseDate(iso);
  if (!d) return iso;
  return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function lower(s) { return String(s || "").toLocaleLowerCase("tr"); }
function postUrl(p) { return "post.html?p=" + encodeURIComponent(p.slug); }
function fail(el, msg) { if (el) el.innerHTML = '<p class="empty">' + esc(msg) + "</p>"; }

var LOAD_ERR = "Yazılar yüklenemedi. Siteyi dosyaya çift tıklayarak değil, bir yerel sunucu üzerinden açtığından emin ol (README'ye bak).";

var _postsPromise = null;
function loadPosts() {
  if (!_postsPromise) {
    _postsPromise = fetch("posts/index.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        return data.slice().sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
      });
  }
  return _postsPromise;
}

function tagCounts(posts) {
  var all = {};
  posts.forEach(function (p) { (p.tags || []).forEach(function (t) { all[t] = (all[t] || 0) + 1; }); });
  return Object.keys(all)
    .map(function (t) { return { name: t, n: all[t] }; })
    .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, "tr"); });
}

document.addEventListener("DOMContentLoaded", function () {
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  var counters = document.querySelectorAll("[data-post-count]");
  if (counters.length) {
    loadPosts().then(function (posts) {
      counters.forEach(function (el) { el.textContent = posts.length; });
    }).catch(function () {});
  }

  if (document.getElementById("featured")) initHome();
  if (document.getElementById("postList")) initBlog();
  if (document.getElementById("postBody")) initPost();
});

function initHome() {
  var featEl = document.getElementById("featured");
  var topicsEl = document.getElementById("topics");
  var moreEl = document.getElementById("moreList");

  loadPosts().then(function (posts) {
    if (!posts.length) { fail(featEl, "Henüz yazı yok."); return; }
    var p = posts[0];

    featEl.innerHTML =
      '<p class="label accent">Son yazı · ' + esc(dotDate(p.date)) + "</p>" +
      '<a class="feature-title" href="' + postUrl(p) + '">' + esc(p.title) + "</a>" +
      '<p class="feature-sum">' + esc(p.summary || "") + "</p>" +
      '<div class="tags">' + (p.tags || []).slice(0, 4).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>";

    topicsEl.innerHTML = tagCounts(posts).slice(0, 6).map(function (t) {
      return '<a class="topic" href="blog.html?etiket=' + encodeURIComponent(t.name) + '"><span>' + esc(t.name) +
        '</span><span class="n">' + String(t.n).padStart(2, "0") + "</span></a>";
    }).join("");

    moreEl.innerHTML = posts.slice(1, 5).map(function (p) {
      return '<a class="prow" href="' + postUrl(p) + '">' +
        '<span class="d">' + esc(dotDate(p.date)) + "</span>" +
        '<span class="t">' + esc(p.title) + "</span>" +
        '<span class="g">' + esc((p.tags || [])[0] || "") + "</span></a>";
    }).join("");
  }).catch(function () { fail(featEl, LOAD_ERR); });
}

function initBlog() {
  var listEl = document.getElementById("postList");
  var searchEl = document.getElementById("search");
  var tagBarEl = document.getElementById("tagBar");
  var posts = [];
  var params = new URLSearchParams(location.search);
  var activeTag = params.get("etiket");
  searchEl.value = params.get("ara") || "";

  loadPosts().then(function (data) {
    posts = data;
    var tags = tagCounts(posts);
    if (activeTag && !tags.some(function (t) { return t.name === activeTag; })) activeTag = null;
    buildTags(tags);
    render();
  }).catch(function () { fail(listEl, LOAD_ERR); });

  function buildTags(tags) {
    var all = [{ name: null, label: "Tümü", n: posts.length }].concat(
      tags.slice(0, 8).map(function (t) { return { name: t.name, label: t.name, n: t.n }; })
    );

    if (activeTag && !all.some(function (t) { return t.name === activeTag; })) {
      var extra = tags.filter(function (t) { return t.name === activeTag; })[0];
      all.push({ name: extra.name, label: extra.name, n: extra.n });
    }
    tagBarEl.innerHTML = all.map(function (t) {
      return '<button class="chip" type="button" data-tag="' + esc(t.name || "") + '" aria-pressed="false">' +
        esc(t.label) + '<span class="n">' + t.n + "</span></button>";
    }).join("");
    syncChips();

    tagBarEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".chip");
      if (!btn) return;
      activeTag = btn.dataset.tag || null;
      syncChips();
      render();
      updateUrl();
    });
  }

  function syncChips() {
    Array.prototype.forEach.call(tagBarEl.children, function (c) {
      c.setAttribute("aria-pressed", String((c.dataset.tag || null) === activeTag));
    });
  }

  function updateUrl() {
    var q = new URLSearchParams();
    if (activeTag) q.set("etiket", activeTag);
    if (searchEl.value.trim()) q.set("ara", searchEl.value.trim());
    var s = q.toString();
    history.replaceState(null, "", s ? "?" + s : location.pathname);
  }

  searchEl.addEventListener("input", function () { render(); updateUrl(); });

  function render() {
    var q = lower(searchEl.value.trim());
    var shown = posts.filter(function (p) {
      var okTag = !activeTag || (p.tags || []).indexOf(activeTag) !== -1;
      var hay = lower(p.title + " " + (p.summary || "") + " " + (p.tags || []).join(" "));
      return okTag && (!q || hay.indexOf(q) !== -1);
    });

    if (!shown.length) { fail(listEl, "Bu filtreye uyan yazı yok. Başka bir etiket ya da kelime dene."); return; }

    var groups = [], last = null;
    shown.forEach(function (p) {
      var d = parseDate(p.date);
      var key = d ? AYLAR[d.getMonth()] + " " + d.getFullYear() : "Tarihsiz";
      if (!last || last.key !== key) { last = { key: key, items: [] }; groups.push(last); }
      last.items.push(p);
    });

    listEl.innerHTML = groups.map(function (g) {
      return '<div class="month">' +
        '<div class="month-head"><h2>' + esc(g.key) + '</h2><span class="label">' + g.items.length + " yazı</span></div>" +
        g.items.map(function (p) {
          var d = parseDate(p.date);
          return '<a class="entry" href="' + postUrl(p) + '">' +
            '<span class="d">' + (d ? String(d.getDate()).padStart(2, "0") : "") + "</span>" +
            '<span class="body"><span class="t">' + esc(p.title) + '</span><span class="s">' + esc(p.summary || "") + "</span></span>" +
            '<span class="g">' + (p.tags || []).slice(0, 3).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</span>" +
            "</a>";
        }).join("") +
        "</div>";
    }).join("");
  }
}

function initPost() {
  var bodyEl = document.getElementById("postBody");
  var slug = new URLSearchParams(location.search).get("p");
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
    document.getElementById("postTitle").textContent = "Yazı bulunamadı";
    fail(bodyEl, "Geçerli bir yazı adresi verilmedi.");
    return;
  }

  Promise.all([
    loadPosts(),
    fetch("posts/" + slug + ".md", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("md yok");
      return r.text();
    })
  ])
    .then(function (res) {
      var meta = (res[0] || []).filter(function (p) { return p.slug === slug; })[0] || {};
      var md = res[1];

      var fullTitle = (meta.title || slug) + " — Burak Bozkır";
      var desc = meta.summary || "Burak Bozkır siber güvenlik yazısı.";
      var pageUrl = "https://www.burakbozkir.com/post.html?p=" + encodeURIComponent(slug);

      document.title = fullTitle;

      function setMeta(id, attr, val) {
        var el = document.getElementById(id);
        if (el) el.setAttribute(attr, val);
      }
      setMeta("metaDesc", "content", desc);
      setMeta("ogTitle", "content", fullTitle);
      setMeta("twTitle", "content", fullTitle);
      setMeta("ogDesc", "content", desc);
      setMeta("twDesc", "content", desc);
      setMeta("ogUrl", "content", pageUrl);
      setMeta("ogCanonical", "href", pageUrl);

      document.getElementById("postTitle").textContent = meta.title || slug;
      var dateEl = document.getElementById("postDate");
      dateEl.textContent = meta.date ? trDate(meta.date) : "";
      if (meta.date) dateEl.setAttribute("datetime", meta.date);
      var words = md.split(/\s+/).length;
      document.getElementById("postRead").textContent = Math.max(1, Math.round(words / 200)) + " dk okuma";
      document.getElementById("postTags").innerHTML = (meta.tags || [])
        .map(function (t) {
          return '<a href="blog.html?etiket=' + encodeURIComponent(t) + '"><span>' + esc(t) + "</span></a>";
        }).join("");

      marked.setOptions({ breaks: false, gfm: true });
      var html = DOMPurify.sanitize(marked.parse(md));
      if (isDark()) {
        // Koyu temada görseller ilk yüklemede doğru sürümle gelsin (çift indirme olmasın)
        html = html.replace(/(src="[^"]*?)-light(\.(?:png|svg|webp|jpe?g)")/gi, "$1-dark$2");
      }
      bodyEl.innerHTML = html;

      if (window.hljs) {
        bodyEl.querySelectorAll("pre code").forEach(function (block) {
          try { hljs.highlightElement(block); } catch (e) {}
        });
      }

      enableLightbox(bodyEl);
    })
    .catch(function () {
      document.getElementById("postTitle").textContent = "Yazı yüklenemedi";
      fail(bodyEl, "posts/" + slug + ".md bulunamadı ya da site yerel sunucu olmadan açıldı.");
    });
}

function enableLightbox(container) {
  var overlay = document.getElementById("lightbox");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "lightbox";
    overlay.className = "lightbox";
    overlay.innerHTML =
      '<button class="lightbox-close" aria-label="Kapat">&times;</button>' +
      '<img class="lightbox-img" alt="">';
    document.body.appendChild(overlay);

    function close() {
      overlay.classList.remove("open");
      var img = overlay.querySelector(".lightbox-img");
      if (img) img.src = "";
    }
    overlay.addEventListener("click", function (e) {

      if (e.target === overlay || e.target.classList.contains("lightbox-close")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  container.querySelectorAll("img").forEach(function (img) {
    img.style.cursor = "zoom-in";
    img.addEventListener("click", function () {
      var big = overlay.querySelector(".lightbox-img");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || "";
      overlay.classList.add("open");
    });
  });
}
