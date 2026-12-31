/**
 * Tanggal Hijriah untuk semua template surat (kalender Umm al-Qura).
 * Hari, bulan, dan tahun dihitung dari tanggal Masehi; hanya EJAAN nama bulan yang bebas diubah Admin.
 */

const HIJRI_MONTHS = [
  "Muharram", "Safar", "Rabi'ul Awwal", "Rabi'ul Akhir",
  "Jumadil Awwal", "Jumadil Akhir", "Rajab", "Sya'ban",
  "Ramadhan", "Syawwal", "Dzulqa'dah", "Dzulhijjah",
];

/** Pola ragam ejaan tiap bulan (huruf kecil, tanpa spasi/apostrof), urut sesuai HIJRI_MONTHS. */
const MONTH_PATTERNS = [
  /^muh/, /^(sa|sha|so|sho)f/, /^rab(?!.*(akh|sani|thani)).*(aw|ula)/, /^rab.*(akh|tsani|thani|sani)/,
  /^jum(?!.*(akh|sani|thani)).*(aw|ula)/, /^jum.*(akh|tsani|thani|sani)/, /^r[ao]d?j/, /^(sy|sh|s)a+ban/,
  /^(ram|rom)/, /^(sy|sh|s)a+w/, /^(dz|dh|z|d)ul.*[qk]/, /^(dz|dh|z|d)ul.*h[ie]j/,
];

interface HijriParts { day: number; month: number; year: number }

function computeHijri(isoDate: string): HijriParts | null {
  const date = new Date(`${(isoDate || "").slice(0, 10)}T00:00:00Z`);
  if (isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(date);
  const num = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || "", 10);
  const result = { day: num("day"), month: num("month"), year: num("year") };
  return result.day && result.year && HIJRI_MONTHS[result.month - 1] ? result : null;
}

function parseHijri(text: string): { day: number; monthName: string; year: number } | null {
  const m = (text || "").trim().match(/^(\d{1,2})\s+(.*\S)\s+(\d{4})\s*H?\.?$/i);
  return m ? { day: Number(m[1]), monthName: m[2], year: Number(m[3]) } : null;
}

/** Nomor bulan (1-12) dari ejaan apa pun; 0 bila tidak dikenali. */
function recognizeMonth(name: string): number {
  const clean = name.toLowerCase().replace(/[^a-z]/g, "");
  return MONTH_PATTERNS.findIndex((p) => p.test(clean)) + 1;
}

/**
 * Tanggal "YYYY-MM-DD" ke Hijriah, mis. "20 Rajab 1448 H". Bila `previousText` memuat bulan yang
 * sama dengan ejaan lain (mis. "Shafar"), ejaan itu dipertahankan.
 */
export function toHijriah(isoDate: string, previousText = ""): string {
  const h = computeHijri(isoDate);
  if (!h) return "";
  const prev = parseHijri(previousText);
  const monthName = prev && recognizeMonth(prev.monthName) === h.month ? prev.monthName : HIJRI_MONTHS[h.month - 1];
  return `${h.day} ${monthName} ${h.year} H`;
}

/**
 * true bila hari, bulan, atau tahun tidak sesuai kalender. Beda ejaan saja bukan kesalahan;
 * nama bulan yang tidak dikenali dianggap ejaan khusus Admin.
 */
export function isHijriahMismatch(text: string, isoDate: string): boolean {
  const h = computeHijri(isoDate);
  if (!h || !text.trim()) return false;
  const p = parseHijri(text);
  if (!p) return true;
  const month = recognizeMonth(p.monthName);
  return p.day !== h.day || p.year !== h.year || (month !== 0 && month !== h.month);
}

/** Rumus lama selalu menghasilkan "0 Muharram ..."; nilai itu di draf lama diganti tanggal yang benar. */
export function repairHijriah(text: string, isoDate: string): string {
  return /^\s*0\s/.test(text) ? toHijriah(isoDate) || text : text;
}
