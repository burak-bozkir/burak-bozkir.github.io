function hex(s) {
  return Buffer.from(s, "utf8").toString("hex");
}

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  const ADMIN = process.env.KASA_ADMIN_ROL;
  const FLAG = process.env.CTF_FLAG;
  if (!ADMIN || !FLAG) {
    return res.status(503).json({ hata: "Kasa henüz yapılandırılmadı." });
  }

  const rol = String((req.cookies && req.cookies.rol) || "").slice(0, 64);

  if (!rol) {
    return res.status(200).json({ durum: "giris-yok" });
  }

  if (rol === ADMIN) {
    const arsiv = [
      "== KASA ARŞİVİ :: yalnızca yönetici ==",
      "",
      "[2026-11-04] yedek anahtar soğuk depoya taşındı.",
      "[2026-11-19] misafir hesabı test için açık bırakıldı. (kapatılacak)",
      "[2026-12-02] anahtar artık düz metin olarak tutulmuyor:",
      "",
      "    " + hex(FLAG),
      "",
      "not: her karakter iki haneye sığıyor. 16'lık düşün.",
    ].join("\n");
    return res.status(200).json({ durum: "admin", rol: rol, arsiv: arsiv });
  }

  return res.status(200).json({ durum: "misafir", rol: rol });
};
