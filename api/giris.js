const MISAFIR = { kullanici: "misafir", parola: "kasa2026" };

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ hata: "Sadece POST." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const kullanici = String(body.kullanici || "").trim().slice(0, 64);
  const parola = String(body.parola || "").slice(0, 128);

  if (kullanici !== MISAFIR.kullanici || parola !== MISAFIR.parola) {
    return res.status(401).json({ hata: "Erişim reddedildi." });
  }

  res.setHeader(
    "Set-Cookie",
    "rol=misafir; Path=/; Max-Age=86400; SameSite=Lax; Secure"
  );
  return res.status(200).json({ tamam: true });
};
