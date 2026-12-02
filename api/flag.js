const crypto = require("crypto");

function esit(a, b) {

  const ha = crypto.createHash("sha256").update(a, "utf8").digest();
  const hb = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ hata: "Sadece POST." });
  }

  const FLAG = process.env.CTF_FLAG;
  if (!FLAG) {
    return res.status(503).json({ hata: "Kasa henüz yapılandırılmadı." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const deneme = String(body.flag || "").trim().slice(0, 200);

  if (deneme && esit(deneme, FLAG.trim())) {
    return res.status(200).json({ dogru: true });
  }
  return res.status(200).json({ dogru: false });
};
