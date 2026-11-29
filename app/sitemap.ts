import type { MetadataRoute } from "next";

const BASE = "https://fornalha.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const paginas = ["", "/cardapio", "/sobre", "/locais", "/contato"];
  return paginas.map((p) => ({
    url: `${BASE}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "/cardapio" ? "weekly" : "monthly",
    priority: p === "" ? 1 : 0.8,
  }));
}
