/**
 * Pratinjau form surat: kotak e-Meterai hanya relevan untuk surat tanda tangan Tilaka.
 * Surat standar hanya menampilkan QR (rata tengah); HTML yang disimpan tidak diubah,
 * backend menghapus kotak yang sama saat surat dirender.
 */
export function withEmeteraiSlotFor(html: string, useTilakaSign: boolean): string {
  if (useTilakaSign || !html.includes("emeterai-slot")) return html;
  return html.replace(/<div class="emeterai-slot"[^>]*>[\s\S]*?<\/div>/g, "");
}
