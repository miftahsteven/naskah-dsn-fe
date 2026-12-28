import api, { getBaseUrl } from "./api";

/**
 * Mengunduh PDF resmi Tilaka (bertanda tangan / bermeterai) bila tersedia.
 * Hasil false berarti belum ada PDF resmi untuk berkas ini, sehingga pemanggil memakai mode cetak.
 * Kesalahan server atau berkas resmi yang hilang dilempar, agar pengguna tidak menerima salinan
 * cetak tanpa sertifikat digital sebagai pengganti PDF resmi.
 */
export async function downloadOfficialPdf(
  docId: string,
  fileName: string,
  opened: { versionId?: string; fileUrl?: string } = {}
): Promise<boolean> {
  const res = await api.get(`${getBaseUrl()}/api/documents/${docId}/official-pdf`, {
    params: opened,
    responseType: "blob",
    validateStatus: (s) => s !== 401 && s !== 409 && s < 500,
  });
  if (res.status !== 200 || !String(res.headers["content-type"] || "").includes("application/pdf")) return false;

  const url = window.URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName.replace(/\.(html?|pdf)$/i, "").replace(/[/\\?%*:|"<>]/g, "_") || "surat"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 10000);
  return true;
}

export const OFFICIAL_PDF_ERROR = "Gagal mengunduh PDF resmi. Silakan coba lagi atau hubungi admin.";
