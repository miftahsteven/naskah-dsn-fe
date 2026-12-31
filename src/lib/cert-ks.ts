import { getAssetUrl } from "@/lib/utils";

/**
 * Aturan khusus Sertifikat Kesesuaian Syariah (SERTIFIKAT-KS-RS).
 * Sengaja terpisah supaya template surat lain tidak ikut berubah.
 */

/** Masa berlaku bawaan: 4 tahun kurang sehari sejak tanggal terbit, mis. "28 Desember 2030". */
export function certMasaBerlaku(isoDate: string): string {
  const date = new Date(`${(isoDate || "").slice(0, 10)}T00:00:00Z`);
  if (isNaN(date.getTime())) return "";
  date.setUTCFullYear(date.getUTCFullYear() + 4);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Alamat blanko dibuat absolut agar termuat di pratinjau (iframe srcDoc) dan jendela cetak. */
export function resolveCertBlanko(html: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return html.replace(
    /src=["'][^"']*cert-ks-blanko-v2\.jpg["']/gi,
    `src="${origin}${getAssetUrl("/images/cert-ks-blanko-v2.jpg")}"`
  );
}
