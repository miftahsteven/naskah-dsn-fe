"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FilePlus,
  Upload,
  X,
  Check,
  Loader2,
  AlertCircle,
  FileText,
  ChevronLeft,
  ChevronDown,
  Info,
  MapPin,
  Calendar,
  Layers,
  Plus,
  Trash2,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  FileCheck,
  UserCheck,
  Hash,
  RefreshCw,
  Building2,
  Printer
} from "lucide-react";
import { withEmeteraiSlotFor } from "@/lib/emeterai-preview";
import api from "@/lib/api";
import { cn, getAssetUrl, cleanJobTitle, formatSignerTitle, buildSignaturesHtml, DocumentSignerItem } from "@/lib/utils";
import SimpleRichEditor from "@/components/SimpleRichEditor";
import UniversalLetterEditorToolbar, { cleanPastedHtmlAndText } from "@/components/documents/UniversalLetterEditorToolbar";
import UniversalSignaturesBlock from "@/components/documents/UniversalSignaturesBlock";
import {
  isUniversalTemplate,
  keepParagraphIndentAfterList,
  UNIVERSAL_LIST_CLASS,
  UNIVERSAL_LIST_CSS,
} from "@/lib/universal-letter";
import ClassificationManagerModal from "@/components/documents/ClassificationManagerModal";
import TilakaSignToggle from "@/components/documents/TilakaSignToggle";
import {
  renderPdfToImageUrls,
  generateAttachmentPagesHtml,
  openPrintWindow,
  ATTACHMENT_CSS,
  AttachmentImage,
  normalizeTeamListToOrderedList,
} from "@/lib/pdf-preview";

// List of available templates
const templatesList = [
  { id: "SK-UNIVERSAL", name: "Surat Keluar Universal (Kustom Bebas)" },
  { id: "rutin", name: "Surat Rutin Internal" },
  { id: "pengantar", name: "Surat Pengantar Internal" },
  { id: "keputusan", name: "Surat Keputusan" },
  { id: "mandat", name: "Surat Mandat" },
  { id: "tugas", name: "Surat Tugas" },
  { id: "informasi", name: "Surat Informasi" },
];

const CATEGORY_SUBCATEGORIES: Record<string, string[]> = {
  "Rekomendasi DPS": [
    "Rekomendasi DPS (Baru)",
    "Rekomendasi DPS (PAW)",
    "Rekomendasi DPS (Perpanjangan)"
  ],
  "Sertifikat Kesesuaian Syariah": [
    "Penjualan Langsung Berjenjang",
    "Teknologi Informasi",
    "Bank Kustodian",
    "Wisata",
    "Rumah Sakit",
    "Inovasi Keuangan Digital",
    "Klinik dan Lab"
  ],
  "Pernyataan Kesesuaian Syariah": [
    "Bank Indonesia",
    "Kementerian Keuangan",
    "Ikatan Akuntan Indonesia",
    "LKS, LBS dan LPS",
    "Lainnya"
  ],
  "Rekomendasi TAS": [
    "Sukuk Mudharabah",
    "Sukuk Ijarah",
    "TAS SCF",
    "Lainnya"
  ],
  "Silaturahim Stakeholders": [
    "Otoritas",
    "Asosiasi",
    "Industri LKS - Perbankan",
    "Industri LKS - Pasar Modal",
    "Industri LKS - IKNB",
    "Industri LBS",
    "Industri LPS",
    "Lainnya"
  ],
  "Surat Lainnya": [
    "Tidak Berkategori",
    "Surat Perintah Kerja",
    "Penjelasan atas Pengaduan",
    "Konsolidasi MUI dan KBL",
    "Undangan SW Calon DPS",
    "Ucapan Terima Kasih"
  ],
  "Bagian Keuangan DSN-MUI": [
    "Tagihan LKS-LBS-LPS",
    "Tagihan Kontribusi DPS",
    "Tagihan Invoice",
    "Kwitansi Pembayaran",
    "Surat Lainnya"
  ]
};

export const DEFAULT_ISI_PERMOHONAN_PKL = `<ol style="margin-top: 4px; margin-bottom: 6px; padding-left: 24px; line-height: 1.35; text-align: justify;">
  <li style="margin-bottom: 6px; text-align: justify;">Sebagai persyaratan kelulusan, setiap peserta diminta melakukan Praktik Kerja Lapangan (PKL) ke Lembaga Keuangan Syariah/Rumah Sakit Syariah 2026.</li>
  <li style="margin-bottom: 6px; text-align: justify;">Dalam kegiatan PKL, peserta akan diminta membuat review terhadap beberapa dokumen pengawasan asli yang menjadi tugas Dewan Pengawas Syariah (DPS) diantaranya : (1) Kontrak Akad, (2) SOP, (3) Laporan Keuangan, (4) Opini DPS dan (5) Dokumen Pemasaran.</li>
</ol>
<p style="text-align: justify; margin-top: 6px; margin-bottom: 6px; text-indent: 0; line-height: 1.35;">
  Sehubungan dengan kegiatan diatas, kami mohon dengan hormat kiranya Bapak/Ibu berkenan memberikan berkas-berkas yang diperlukan untuk peserta berikut melakukan PKL di Lembaga yang Bapak/Ibu pimpin. Adapun identitas peserta adalah:
</p>
<table style="margin-left: 20px; border-collapse: collapse; margin-top: 4px; margin-bottom: 6px; font-size: 10.5pt; line-height: 1.35;">
  <tr>
    <td style="width: 80px; vertical-align: top; padding: 2px 0;">Nama</td>
    <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
    <td style="font-weight: bold; padding: 2px 0;">Nama Peserta</td>
  </tr>
  <tr>
    <td style="vertical-align: top; padding: 2px 0;">Alamat</td>
    <td style="vertical-align: top; padding: 2px 0;">:</td>
    <td style="padding: 2px 0;">Alamat Peserta<br>Alamat Peserta</td>
  </tr>
  <tr>
    <td style="vertical-align: top; padding: 2px 0;">No. Telp</td>
    <td style="vertical-align: top; padding: 2px 0;">:</td>
    <td style="padding: 2px 0;">08xx........</td>
  </tr>
  <tr>
    <td style="vertical-align: top; padding: 2px 0;">E-Mail</td>
    <td style="vertical-align: top; padding: 2px 0;">:</td>
    <td style="padding: 2px 0;">fulan@.....</td>
  </tr>
</table>
<p style="text-align: justify; margin-top: 6px; margin-bottom: 6px; text-indent: 0; line-height: 1.35;">
  Seluruh dokumen yang diberikan ke peserta hanya akan digunakan untuk kepentingan pelatihan dan tidak akan berpengaruh terhadap laporan pengawasan DPS kepada DSN-MUI.
</p>`;

export const DEFAULT_ISI_INFORMASI_PELATIHAN = `<p style="text-align: justify; margin-top: 6px; margin-bottom: 6px; text-indent: 0; line-height: 1.35;">
  Berdasarkan Pelatihan Dasar Muamalah Maliyah dan Fatwa DSN-MUI (PDMMF) Privat yang sudah diikuti oleh Bpk Abdullah Syamsul Arifin, Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) mengadakan Pelatihan Dasar Pengawas Syariah (PDPS) di Lembaga Keuangan Syariah (LKS). Sertifikat pelatihan ini dapat digunakan sebagai syarat mengajukan permohonan Surat Rekomendasi DPS dari DSN-MUI dan/atau mengikuti sertifikasi profesi DPS di Lembaga Sertifikasi Profesi (LSP-MUI). Berikut ini adalah teknis penyelenggaraanya:
</p>
<ol style="margin-top: 4px; margin-bottom: 6px; padding-left: 24px; line-height: 1.35; text-align: justify;">
  <li style="margin-bottom: 6px; text-align: justify;">Pelatihan Privat dilaksanakan dengan minimal 1 orang dan maksimal 5 orang peserta yang mengikuti pelatihan;</li>
  <li style="margin-bottom: 6px; text-align: justify;">Pelatihan dilaksanakan secara daring dengan menggunakan media Google ClassRoom dan Zoom Cloud Meeting (agenda terlampir);</li>
  <li style="margin-bottom: 6px; text-align: justify;">Biaya kontribusi pelatihan adalah Rp. 7.500.000 (Tujuh Juta Lima Ratus Ribu Rupiah/orang/pelatihan;</li>
  <li style="margin-bottom: 6px; text-align: justify;">Jadwal Pelatihan akan diberikan jika peserta sudah mengkonfirmasi keikutsertaan dengan membayar biaya pelatihan;</li>
  <li style="margin-bottom: 6px; text-align: justify;">Dalam pelatihan ini terdapat post-test dan ujian wawancara dimana hanya yang lulus post-test dan wawancara yang mendapatkan sertifikat pelatihan dari DSN-MUI.</li>
  <li style="margin-bottom: 6px; text-align: justify;">Pendaftaran dapat dilakukan dengan menghubungi Sdri. Heny di 0813-1564-5752, Hotline DSN-MUI (HP: 0822 6000 4146)</li>
</ol>`;

export const DEFAULT_LAMPIRAN_INFORMASI_PELATIHAN = `<div style="text-align: center; font-weight: bold; font-size: 11pt; margin-bottom: 12px; letter-spacing: 0.5px;">
  RUNDOWN PDPS
</div>
<table style="width: 100%; border-collapse: collapse; font-size: 9pt; line-height: 1.25; font-family: Arial, sans-serif;">
  <thead>
    <tr style="background-color: #000000; color: #ffffff; text-align: center; font-weight: bold;">
      <th style="border: 1px solid #333; padding: 6px 4px; width: 15%;">Hari, Tanggal</th>
      <th style="border: 1px solid #333; padding: 6px 4px; width: 15%;">Pukul</th>
      <th style="border: 1px solid #333; padding: 6px 4px; width: 12%;">Durasi</th>
      <th style="border: 1px solid #333; padding: 6px 4px; width: 38%;">Materi</th>
      <th style="border: 1px solid #333; padding: 6px 4px; width: 20%;">Media</th>
    </tr>
  </thead>
  <tbody>
    <!-- HARI 1 -->
    <tr>
      <td rowspan="3" style="border: 1px solid #333; padding: 6px; text-align: center; font-weight: bold; background-color: #ffff00; vertical-align: middle;">Hari-1</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #ffff00;">09.00 - 10.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #ffff00;"></td>
      <td style="border: 1px solid #333; padding: 4px 6px; font-weight: bold; text-align: center; background-color: #ffff00;">ORIENTASI PELATIHAN</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; font-weight: bold; background-color: #ffff00;">ZOOM CLOUD MEETING</td>
    </tr>
    <tr>
      <td colspan="2" style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3; font-style: italic;">Akses Kelas Online Materi Pengantar &amp; Regulasi Perbankan Syariah</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #cfe2f3;">Pengantar &amp; Regulasi Perbankan Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3;">Google Classroom</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">19.00 - 21.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">90 menit</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Kuis Materi Pengantar dan Regulasi Perbankan Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
    </tr>

    <!-- HARI 2 -->
    <tr>
      <td rowspan="2" style="border: 1px solid #333; padding: 6px; text-align: center; font-weight: bold; vertical-align: middle;">Hari-2</td>
      <td colspan="2" style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3; font-style: italic;">Akses Kelas Online Materi Akuntansi Syariah</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #cfe2f3;">Materi Akuntansi Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3;">Google Classroom</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">09.00 - 24.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Simulasi Materi Akuntansi Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
    </tr>

    <!-- HARI 3 -->
    <tr>
      <td rowspan="2" style="border: 1px solid #333; padding: 6px; text-align: center; font-weight: bold; vertical-align: middle;">Hari-3</td>
      <td colspan="2" style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3; font-style: italic;">Akses Kelas Online Materi Akta Perjanjian &amp; Opini Syariah</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #cfe2f3;">Materi Akta Perjanjian &amp; Opini Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3;">Google Classroom</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">09.00 - 24.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Simulasi Materi Akta Perjanjian dan Opini Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
    </tr>

    <!-- HARI 4 -->
    <tr>
      <td rowspan="3" style="border: 1px solid #333; padding: 6px; text-align: center; font-weight: bold; vertical-align: middle;">Hari-4</td>
      <td colspan="2" style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3; font-style: italic;">Akses Kelas Online SOP &amp; Pemasaran Syariah</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #cfe2f3;">Materi SOP &amp; Pemasaran Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3;">Google Classroom</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">09.00 - 24.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Simulasi Materi SOP &amp; Pemasaran Syariah</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Google Classroom</td>
    </tr>
    <tr>
      <td colspan="2" style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3; font-style: italic;">Akses Kelas Online Simulasi Produk Baru dan Evaluasi Uji Petik</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #cfe2f3;">Simulasi Produk Baru &amp; Evaluasi Uji Petik</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #cfe2f3;">Google Classroom</td>
    </tr>

    <!-- HARI 5 -->
    <tr>
      <td style="border: 1px solid #333; padding: 6px; text-align: center; font-weight: bold;">Hari-5</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">09.00 - 12.00</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">120 menit</td>
      <td style="border: 1px solid #333; padding: 4px 6px; font-weight: bold;">Live Tanya Jawab Materi</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Zoom Cloud Meeting</td>
    </tr>

    <!-- UJIAN -->
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Sesuai kesepakatan</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">20.00 - 20.45</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">45 menit</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #d9d2e9;">Ujian Post test</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Zoom Cloud Meeting &amp; G-Form</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Sesuai kesepakatan</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">20.00 - 20.45</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">45 menit</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #d9d2e9;">Ujian Online HER 1**</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Zoom Cloud Meeting &amp; G-Form</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Sesuai kesepakatan</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">20.00 - 20.45</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">45 menit</td>
      <td style="border: 1px solid #333; padding: 4px 6px; background-color: #d9d2e9;">Ujian Online HER 2**</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center; background-color: #d9d2e9;">Zoom Cloud Meeting &amp; G-Form</td>
    </tr>

    <!-- PKL SECTION -->
    <tr style="background-color: #ffff00; font-weight: bold; text-align: center;">
      <td colspan="5" style="border: 1px solid #333; padding: 5px;">PKL</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Ujian Wawancara</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Zoom Cloud Meeting</td>
    </tr>
    <tr>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">***</td>
      <td style="border: 1px solid #333; padding: 4px 6px;">Ujian HER Wawancara</td>
      <td style="border: 1px solid #333; padding: 4px; text-align: center;">Zoom Cloud Meeting</td>
    </tr>
  </tbody>
</table>`;

export const DEFAULT_ISI_KETERANGAN_WAWANCARA = `<p style="text-align: justify; margin-top: 0; margin-bottom: 6px; line-height: 1.4;">Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) dengan ini menerangkan bahwa pada tanggal 29 April 2026 telah dilakukan wawancara melalui <em>video conference</em> atas nama:</p><table style="margin-left: 20px; border-collapse: collapse; margin-top: 4px; margin-bottom: 10px; font-size: 10.5pt; line-height: 1.35;"><tr><td style="width: 130px; vertical-align: top; padding: 2px 0;">Nama</td><td style="width: 20px; vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Ahmad Munif</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Nomor Pokok</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">24090290001</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Program Studi</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Studi Islam (Konsentrasi Hukum Islam)</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">University</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">UIN Walisongo Semarang</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Keperluan</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0; text-align: justify;">Penyusunan penelitian Disertasi dengan judul <em>Ijtihad Dalam Fatwa Dewan Syariah Nasional Majelis Ulama Indonesia (DSN-MUI) tentang Transaksi Ekonomi Berbasis Teknologi Digital Perspektif Metodologis</em></td></tr></table><p style="text-align: justify; margin-top: 8px; margin-bottom: 10px; line-height: 1.4;">Demikian Surat Keterangan ini dibuat untuk digunakan sebagaimana mestinya.</p>`;

export const DEFAULT_ISI_KETERANGAN_PELATIHAN = `<p style="text-align: justify; margin-top: 0; margin-bottom: 6px; line-height: 1.4;">Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) dengan ini menerangkan bahwa pada tanggal 10-25 April 2026, telah mengikuti Pelatihan Dasar Muamalah Maliyah dan Fatwa (PDMMF) dan Pelatihan Dasar Pengawas Syariah (PDPS) untuk Lembaga Keuangan Syariah bidang Perbankan peserta atas nama :</p><table style="margin-left: 20px; border-collapse: collapse; margin-top: 4px; margin-bottom: 10px; font-size: 10.5pt; line-height: 1.35;"><tr><td style="width: 110px; vertical-align: top; padding: 2px 0;">Nama</td><td style="width: 20px; vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Purmansyah Ariadi</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Lembaga</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">PT. BPR Syariah Al Falah Banyuasin</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Alamat</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0; text-align: justify;">LR.Pasma Putra II NO.43 RT.023 RW.005 Kelurahan 3 Ilir Kecamatan Ilir Timur II Palembang</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">No. HP</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">08163295721</td></tr><tr><td style="vertical-align: top; padding: 2px 0;">Tempat</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Google Classroom dan Kantor DSN-MUI, Jl. Dempo No. 19 Jakarta</td></tr></table><p style="text-align: justify; margin-top: 8px; margin-bottom: 8px; line-height: 1.4;">Dan berdasarkan ujian pada tahap PDMMF yang telah dilaksanakan pada tanggal 23 April 2026, peserta di atas dinyatakan <strong>TIDAK LULUS</strong> sehingga tidak dapat melanjutkan ujian pada tahap PDPS.</p><p style="text-align: justify; margin-top: 8px; margin-bottom: 10px; line-height: 1.4;">Demikian Surat Keterangan ini diberikan kepada yang bersangkutan untuk dipergunakan sebagaimana mestinya.</p>`;

export const DEFAULT_DAFTAR_UNDANGAN_BPH = `<div style="font-size: 10.5pt; line-height: 1.35;">
  <div style="font-weight: bold; margin-bottom: 4px;">1. Unsur Pimpinan:</div>
  <table style="margin-left: 16px; border-collapse: collapse; font-size: 10.5pt; line-height: 1.35; margin-bottom: 12px;">
    <tr><td style="width: 140px; vertical-align: top; padding: 2px 0;">Ketua</td><td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">K.H. M. Cholil Nafis, Lc., Ph.D.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Prof. Dr. K.H. Hasanudin, M.Ag.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">K.H. Sholahudin Al Aiyub, M.Si.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Prof. Dr. K.H. M. Asrorun Ni’am Sholeh, S.H., M.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Ir. H. Adiwarman A. Karim, S.E., M.B.A., M.A.E.P.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. H. Amirsyah Tambunan, M.A</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. K.H. Moch. Bukhori Muslim, Lc., M.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Kanny Hidaya, S.E., M.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. Asrori S. Karni, S.Ag., M.H.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Drs. H. Muhammad Ziyad, M.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Bendahara</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Hj. Trisna Ningsih Yulati Djuwaeli, S.E., M.M.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Bendahara</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">M. Gunawan Yasni, S.E., Ak., M.M., C.I.F.A., F.I.I.S., C.R.P., C.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Bendahara</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. M. Dawud Arif Khan, S.E., Ak., M.Si., C.P.A. QIA, QGIA.</td></tr>
  </table>
  <div style="font-weight: bold; margin-bottom: 2px;">2. Koordinator Bidang Fatwa</div>
  <div style="margin-left: 16px; margin-bottom: 12px;">Prof. Dr. H. Jaih Mubarok, S.E., M.H., M.Ag.</div>
  <div style="font-weight: bold; margin-bottom: 2px;">3. Koordinator Bidang Layanan, Literasi, Relasi Industri dan Regulasi</div>
  <div style="margin-left: 16px;">Dr. H. Asep Supyadillah, M.Ag.</div>
</div>`;

export const DEFAULT_AGENDA_DETAIL_BPH = `<div style="font-size: 10.5pt; line-height: 1.35; text-align: justify;">
  <div style="font-weight: bold; margin-bottom: 6px;">Pukul 13.00 - 15.00 WIB:</div>
  <ol style="margin-top: 0; margin-bottom: 10px; padding-left: 20px;">
    <li style="margin-bottom: 6px; padding-left: 6px;">Laporan Hasil Pertemuan Silaturahmi DSN-MUI dengan PT. Bank Syariah Indonesia Tbk terkait Permohonan Fatwa DSN-MUI terkait Pengenaan Mu'nah pada Gadai Tabungan Emas BSI oleh PT. Bank Syariah Indonesia dilaporkan oleh Kyai Bukhori Muslim.</li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Laporan Menerima Kunjungan Komisi III DPRD Provinsi Nusa Tenggara Barat dilaporkan oleh Kyai Sholahudin Al Aiyub.</li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Laporan hasil menerima Silaturahim Direksi PT BPD Kalimantan Selatan (Bank Kalsel) pada Jumat, 31 Juli 2026 terkait Permohonan Rekomendasi DPS dilaporkan oleh Ust Adiwarman Karim.</li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Laporan terkait tindaklanjut Permohonan Rekomendasi DPS, TAS, dan Sertifikasi Syariah dan surat masuk (oleh Ust Asep):
      <ol type="a" style="margin-top: 4px; margin-bottom: 4px; padding-left: 18px;">
        <li style="margin-bottom: 4px; padding-left: 4px;">Permohonan Rekomendasi Tim Ahli Syariah Penerbitan Sukuk Mudharabah Berkelanjutan V Tahap III Tahun 2026 dari PT Indah Kiat Pulp & Paper Tbk.</li>
        <li style="margin-bottom: 4px; padding-left: 4px;">Permohonan Rekomendasi Tim Ahli Syariah untuk Penerbitan Sukuk Wakalah bi al-Istitsmar Jangka Menengah I PT Mitra Tekno Madani Tahun 2026 dari PT PNM Investment Management.</li>
        <li style="margin-bottom: 4px; padding-left: 4px;">Invitation to the 7th Centralized Shari’ah Authorities Forum (CSAF) & Islamic Finance Events dari Central Bank of The U.A.E.</li>
        <li style="margin-bottom: 4px; padding-left: 4px;">Laporan Hasil Pelatihan Dasar Muamalah Maliyah dan Fatwa (PDMMF) tanggal 30-31 Juli 2026 di MUI Pusat.</li>
      </ol>
    </li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Dan lain-lain.</li>
  </ol>
  <div style="font-weight: bold; margin-top: 10px; margin-bottom: 4px;">Pukul 15.00 – 15.30 WIB:</div>
  <div style="font-style: italic; margin-left: 20px; margin-bottom: 10px;">Break Sholat Ashar</div>
  <div style="font-weight: bold; margin-top: 10px; margin-bottom: 6px;">Pukul 15.30 – 16.30 WIB:</div>
  <ol start="6" style="margin-top: 0; margin-bottom: 10px; padding-left: 20px;">
    <li style="margin-bottom: 6px; padding-left: 6px;">Silaturahim dan Diskusi Permohonan Pernyataan Kesesuaian Syariah SBSN CWLS Seri SWR007 Tahun 2026 dengan DJPPR Kementerian Keuangan RI.</li>
  </ol>
</div>`;

const DEFAULT_DAFTAR_UNDANGAN_KESEKRETARISAN = `<table style="border-collapse: collapse; font-size: 10.5pt; line-height: 1.35;">
  <tr><td style="width: 140px; vertical-align: top; padding: 2px 0;">Sekretaris</td><td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. H. Amirsyah Tambunan, M.A</td></tr>
  <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. K.H. Moch. Bukhori Muslim, Lc., M.A.</td></tr>
  <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Kanny Hidaya, S.E., M.A.</td></tr>
  <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. Asrori S. Karni, S.Ag., M.H.</td></tr>
  <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Drs. H. Muhammad Ziyad, M.A.</td></tr>
</table>`;

const DEFAULT_AGENDA_DETAIL_KESEKRETARISAN = `<ol style="margin-top: 0; margin-bottom: 10px; padding-left: 20px; font-size: 10.5pt; line-height: 1.35;">
  <li style="margin-bottom: 6px; padding-left: 6px;">Tindak Lanjut Keputusan Rapat Pimpinan.</li>
  <li style="margin-bottom: 6px; padding-left: 6px;">Pembahasan surat-surat Masuk</li>
  <li style="margin-bottom: 6px; padding-left: 6px;">Dan lain-lain.</li>
</ol>`;

export const DEFAULT_DAFTAR_UNDANGAN_LAYANAN = `<div style="font-size: 10.5pt; line-height: 1.35;">
  <div style="font-weight: bold; margin-bottom: 4px;">1. Unsur Pimpinan:</div>
  <table style="margin-left: 16px; border-collapse: collapse; font-size: 10.5pt; line-height: 1.35; margin-bottom: 12px;">
    <tr><td style="width: 140px; vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">K.H. Sholahudin Al Aiyub, M.Si.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Ketua</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Ir. H. Adiwarman A. Karim, S.E., M.B.A., M.A.E.P.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Kanny Hidaya, S.E., M.A.</td></tr>
    <tr><td style="vertical-align: top; padding: 2px 0;">Wakil Sekretaris</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">Dr. Asrori S. Karni, S.Ag., M.H.</td></tr>
  </table>
  <div style="font-weight: bold; margin-bottom: 4px;">2. Koordinator Bidang Layanan, Literasi, Relasi Industri, dan Regulasi:</div>
  <div style="margin-left: 16px; margin-bottom: 12px;">Dr. H. Asep Supyadillah, M.Ag.</div>
  <div style="font-weight: bold; margin-bottom: 4px;">3. Anggota Bidang Layanan, Literasi, Relasi Industri, dan Regulasi:</div>
  <ol style="margin-top: 0; margin-bottom: 10px; padding-left: 32px;">
    <li style="margin-bottom: 4px;">Ah. Azharuddin Latif, M.Ag., M.H.</li>
    <li style="margin-bottom: 4px;">Dr. Yuke Rahmawati, M.A.</li>
  </ol>
</div>`;

export const DEFAULT_AGENDA_DETAIL_LAYANAN = `<div style="font-size: 10.5pt; line-height: 1.35; text-align: justify;">
  <ol style="margin-top: 0; margin-bottom: 10px; padding-left: 20px;">
    <li style="margin-bottom: 6px; padding-left: 6px;">Tindak Lanjut atas Rapat Kesekretarisan DSN-MUI:
      <ol type="a" style="margin-top: 4px; margin-bottom: 4px; padding-left: 18px;">
        <li style="margin-bottom: 4px; padding-left: 4px;">Permohonan Izin Penelitian Skripsi dari Velisa Universitas Darussalam.</li>
        <li style="margin-bottom: 4px; padding-left: 4px;">Permohonan Surat Rekomendasi Dewan Pengawas Syariah dari PT LKM Artha Kerta Raharja (Perseroda).</li>
      </ol>
    </li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Pembahasan Program Kerja Bidang Layanan, Literasi, Relasi Industri, dan Regulasi.</li>
    <li style="margin-bottom: 6px; padding-left: 6px;">Dan lain-lain.</li>
  </ol>
</div>`;

const DEFAULT_ISI_KONTRIBUSI_DPS = `<ol style="margin-top: 0; margin-bottom: 8px; padding-left: 24px; text-align: justify; line-height: 1.35;">
  <li style="margin-bottom: 8px; padding-left: 6px;">
    Rapat Pimpinan DSN-MUI Tanggal 4 Februari 2026 telah menetapkan bahwa setiap DPS memberikan iuran bulanan kepada DSN-MUI, paling sedikit 5% dari penerimaan honor/gaji sebagai DPS. Untuk mendukung pelaksanaan kegiatan dan program DSN-MUI.
  </li>
  <li style="margin-bottom: 8px; padding-left: 6px;">
    Nomor rekening untuk kontribusi DPS dapat menggunakan Virtual Account di PT Bank Syariah Indonesia Tbk. <strong>8316480000000007</strong> atas nama <strong>KH SHOLAHUDIN AL AIYUB MSI</strong>. Jika Virtual Account tersebut bermasalah maka kontribusi dapat transfer ke No. Rek. <strong>1983863270</strong> atas nama <strong>Dewan Syariah Nasional MUI</strong> di Bank Syariah Indonesia dengan memberikan keterangan nama DPS yang bersangkutan.
  </li>
  <li style="margin-bottom: 8px; padding-left: 6px;">
    Untuk memudahkan pencatatan kami di bagian keuangan mohon kiranya, Bapak/Ibu menyampaikan bukti transfernya. Yaitu melalui email <strong>keuangan@dsnmui.or.id</strong> dan <strong>datakeuangandsnmui@gmail.com</strong> atau bisa menghubungi Whastapp Hotline Bagian Keuangan DSN-MUI di <strong>+62 811-9000-3456</strong>.
  </li>
</ol>`;

const DEFAULT_NAMA_TIM_SURAT_TUGAS = `<div style="line-height: 1.25;">
  <div style="font-weight: bold; margin-bottom: 1px;">1. Penanggung Jawab:</div>
  <ol style="margin-top: 1px; margin-bottom: 3px; padding-left: 20px; list-style-type: decimal;">
    <li>K.H. M. Cholil Nafis, Lc., Ph.D.</li>
    <li>Dr. H. Amisyah Tambunan, M.A.</li>
    <li>Hj. Trisna Ningsih Yuliati Djuwaeli, S.E., M.M.</li>
  </ol>
  <div style="font-weight: bold; margin-bottom: 1px;">2. Pengarah:</div>
  <ol style="margin-top: 1px; margin-bottom: 3px; padding-left: 20px; list-style-type: decimal;">
    <li>Prof. Dr. K.H. Hasanudin, M.Ag.</li>
    <li>Prof. Dr. K.H. M. Asrorun Niam Sholeh, S.H., M.A.</li>
    <li>Drs. H. Muhammad Ziyad, M.A.</li>
    <li>Prof. Dr. H. Jaih Mubarok, S.E., M.H., M.Ag.</li>
  </ol>
  <div style="font-weight: bold; margin-bottom: 1px;">3. Pelaksana:</div>
  <ol style="margin-top: 1px; margin-bottom: 2px; padding-left: 20px; list-style-type: decimal;">
    <li>Dr. K.H. Moch. Bukhori Muslim, Lc., M.A.</li>
    <li>Dr. Yulizar Djamaluddin Sanrego, M.Ec.</li>
    <li>K.H. Mahbub Ma’afi Ramdlan, S.H.I., M.Hum.</li>
    <li>K.H. Muhammad Faishol, Lc., M.A.</li>
    <li>Ibnu Wazi</li>
    <li>Dr. Asep Supyadillah, M.Ag.</li>
  </ol>
</div>`;

const DEFAULT_KEPERLUAN_SURAT_TUGAS_TIM = `<p style="margin: 0; line-height: 1.25; text-align: justify;">
  Tim DSN-MUI untuk melakukan kajian permohonan Fatwa terkait Pengenaan Mu’nah Gadai Tabungan Emas BSI dari PT Bank Syariah Indonesia Tbk.
</p>`;

const DEFAULT_KETERANGAN_SURAT_TUGAS_TIM = `<div style="line-height: 1.25;">
  <div>Narahubung</div>
  <div style="font-weight: bold; margin-bottom: 1px;">❖ Sekretariat DSN-MUI</div>
  <table style="border-collapse: collapse; font-size: 9.5pt; line-height: 1.25;">
    <tr>
      <td style="width: 44px; vertical-align: top; padding: 1px 0;">Telp</td>
      <td style="width: 14px; vertical-align: top; padding: 1px 0;">:</td>
      <td style="padding: 1px 0;">0818 404 852 (Kepala Sekretariat, Abdul Wasik, M.Si)</td>
    </tr>
    <tr>
      <td style="vertical-align: top; padding: 1px 0;">WA</td>
      <td style="vertical-align: top; padding: 1px 0;">:</td>
      <td style="padding: 1px 0;">0822 6000 4146 (Hotline DSN-MUI)</td>
    </tr>
    <tr>
      <td style="vertical-align: top; padding: 1px 0;">Email</td>
      <td style="vertical-align: top; padding: 1px 0;">:</td>
      <td style="padding: 1px 0;">sekretariat@dsnmui.or.id dan dsnmui@gmail.com</td>
    </tr>
  </table>
</div>`;

const DEFAULT_PEMBUKA_SURAT_TUGAS = `<p style="text-align: justify; margin-top: 0; margin-bottom: 0; text-indent: 30px; line-height: 1.25;">Menunjuk surat dari Lembaga Penggerak Ekonomi Umat (LPEU) Majelis Ulama Indonesia No. A-120/LPEU MUI/VII/2026 tertanggal 28 Juli 2026, dan berdasarkan keputusan Rapat Kesekretarisan Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) tanggal 6 Agustus 2026, DSN-MUI dengan ini <strong>menugaskan</strong> kepada:</p>`;

const DEFAULT_PEMBUKA_SURAT_TUGAS_TIM = `<p style="text-align: justify; margin-top: 0; margin-bottom: 0; line-height: 1.3;">Menunjuk keputusan Rapat Pimpinan Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) tanggal 5 Agustus 2026, DSN-MUI dengan ini <strong>menugaskan kepada</strong>:</p>`;

const DEFAULT_ISI_SURAT_INVOICE = `<p style="text-align: justify; margin-top: 0; margin-bottom: 8px; line-height: 1.35;">
  Puji syukur ke hadirat Allah Subhanahu wa Ta'ala, teriring doa semoga Saudara dalam keadaan sehat wal'afiat dan mendapat lindungan dari Allah SWT dalam menjalankan tugas sehari-hari.
</p>
<p style="text-align: justify; margin-top: 0; margin-bottom: 8px; line-height: 1.35;">
  Merujuk pada (i) Perjanjian Kerja Sama antara Pemerintah Republik Indonesia dengan Majelis Ulama Indonesia Nomor: PRJ-73/PR/2026, Nomor B-0119/DSN-MUI/II/2026 tanggal 11 Februari 2026 tentang Penerbitan dan Pengembangan Surat Berharga Syariah Negara, dan (ii) Pernyataan Kesesuaian Syariah Nomor B-0649/DSN-MUI/VIII/2026, bersama ini kami sampaikan bahwa kami telah menyelesaikan kegiatan penyusunan dan penerbitan Pernyataan Kesesuaian Syariah SBSN Cash Waqf Linked Sukuk (CWLS) Seri SWR007 Tahun 2026.
</p>
<p style="text-align: justify; margin-top: 0; margin-bottom: 8px; line-height: 1.35;">
  Sehubungan dengan hal tersebut di atas, maka bersama ini kami lampirkan invoice No: 024/DSN-MUI/X/2026 sebesar Rp175.000.000 (<em>seratus tujuh puluh lima juta rupiah</em>), termasuk Pajak Pertambahan Nilai (PPN), dan setelah pembebanan PPN menjadi sebesar Rp 157.657.658 (<em>Seratus lima puluh tujuh juta enam ratus lima puluh tujuh ribu enam ratus lima puluh delapan rupiah</em>).
</p>
<p style="text-align: justify; margin-top: 0; margin-bottom: 8px; line-height: 1.35;">
  Demikian kami sampaikan. Atas perhatian dan kerja sama Saudara, kami ucapkan terima kasih, <em>jazakumullah khairan</em>.
</p>`;

const DEFAULT_RINCIAN_PEMBAYARAN_INVOICE = `Pembayaran kontribusi pembiayaan atas kegiatan penyusunan dan penerbitan Pernyataan Kesesuaian Syariah SBSN Cash Waqf Linked Sukuk (CWLS) Seri SWR007 Tahun 2026`;

const DEFAULT_INFORMASI_REKENING_INVOICE = `Ke Rekening:<br>
No: <strong>7001316747</strong> atas nama <strong>Dewan Syariah Nasional MUI</strong><br>
di <strong>Bank Syariah Indonesia</strong><br>
Kantor Cabang Thamrin<br>
Jl. M.H. Thamrin No.5 – Jakarta Pusat`;

// Gregorian to Hijriah date approximation
function getEstimatedHijriah(gregorianDateString: string): string {
  if (!gregorianDateString) return "";
  const date = new Date(gregorianDateString);
  if (isNaN(date.getTime())) return "";

  let m = date.getMonth() + 1;
  let d = date.getDate();
  let y = date.getFullYear();
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  let a = Math.floor(y / 100);
  let b = Math.floor(a / 4);
  let c = 2 - a + b;
  let e = Math.floor(365.25 * (y + 4716));
  let f = Math.floor(30.6001 * (m + 1));
  let jd = c + d + e + f - 1524.5;

  let epoch = 1948439.5;
  let diff = jd - epoch;
  let cyc = Math.floor(diff / 10631);
  diff = diff % 10631;
  let yoffset = Math.floor((diff * 30 + 11) / 10631);
  let hy = cyc * 30 + yoffset + 1;
  let dayoffset = Math.floor(diff - Math.floor((yoffset * 10631 + 14) / 30) + 354);

  let months = [
    "Muharram", "Safar", "Rabi'ul Awwal", "Rabi'ul Akhir",
    "Jumadil Awwal", "Jumadil Akhir", "Rajab", "Sya'ban",
    "Ramadhan", "Syawwal", "Dzulqa'dah", "Dzulhijjah"
  ];
  let hm = 0;
  let hd = 0;
  let sum = 0;

  for (let i = 0; i < 12; i++) {
    let isLeap = ((hy * 11 + 14) % 30) < 11;
    let length = (i % 2 === 0) ? 30 : 29;
    if (i === 11 && isLeap) length = 30;

    if (dayoffset < sum + length) {
      hm = i;
      hd = Math.floor(dayoffset - sum + 1);
      break;
    }
    sum += length;
  }

  return `${hd} ${months[hm]} ${hy} H`;
}

const getDefaultTemplateBody = (id: string): string => {
  switch (id) {
    case "universal":
    case "SK-UNIVERSAL":
      return `
        <p style="text-align: justify; margin-bottom: 6px; line-height: 1.35;"><em>Assalamu’alaikum Warahmatullah Wabarakatuh,</em></p>
        <p style="text-align: justify; text-indent: 30px; margin-bottom: 8px; line-height: 1.35;">
          Dengan hormat, sehubungan dengan hal tersebut di atas, bersama ini kami sampaikan bahwa:
        </p>
        <p style="text-align: justify; text-indent: 30px; margin-bottom: 8px; line-height: 1.35;">
          Demikian surat ini kami sampaikan untuk dapat dipergunakan sebagaimana mestinya. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.
        </p>
        <p style="text-align: justify; margin-top: 8px; line-height: 1.35;"><em>Wassalamu’alaikum Warahmatullah Wabarakatuh.</em></p>
      `;
    case "rutin":
      return `
        <p>Dengan hormat,</p>
        <p>Sehubungan dengan kelancaran koordinasi program kerja antar unit, kami mengharapkan kehadiran seluruh Kepala Bidang dan staff terkait pada pertemuan koordinasi rutin yang akan diselenggarakan pada:</p>
        <table style="width: 100%; margin: 12px 0; border-collapse: collapse;">
          <tbody>
            <tr><td style="width: 25%; padding: 4px 0; font-weight: bold;">Hari, Tanggal</td><td>: Senin, 8 Juni 2026</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Waktu</td><td>: 09.00 WIB - Selesai</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Tempat</td><td>: Ruang Rapat Utama Lt. 2</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Agenda</td><td>: Koordinasi Kerja & Evaluasi Bulanan</td></tr>
          </tbody>
        </table>
        <p>Demikian undangan ini kami sampaikan. Mengingat pentingnya agenda tersebut, kehadiran dan partisipasi aktif Bapak/Ibu sangat diharapkan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.</p>
      `;
    case "pengantar":
      return `
        <p>Dengan hormat,</p>
        <p>Bersama ini kami kirimkan dokumen-dokumen internal organisasi berikut untuk dapat dipergunakan sebagaimana mestinya:</p>
        <table style="width: 100%; margin: 12px 0; border: 1px solid #cbd5e1; border-collapse: collapse;">
          <thead>
            <tr style="background-color: #f8fafc;">
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; width: 8%;">No</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: left;">Nama Dokumen</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; width: 15%;">Jumlah</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: left;">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center;">1</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px;">Laporan Keuangan Kuartal I</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center;">1 Rangkap</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px;">Mohon ditandatangani</td>
            </tr>
            <tr>
              <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center;">2</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px;">Proposal Program Pelatihan</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center;">2 Bundel</td>
              <td style="border: 1px solid #cbd5e1; padding: 8px;">Arsip Unit Kerja</td>
            </tr>
          </tbody>
        </table>
        <p>Demikian pengantar ini disampaikan, mohon penerimaan dokumen dapat dikonfirmasi kembali kepada sekretariat kami. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.</p>
      `;
    case "keputusan":
      return `
        <p style="text-align: center; font-weight: bold; margin-bottom: 16px;">TENTANG<br>PENGANGKATAN PENGURUS UNIT KERJA DIGITALISASI</p>
        <p style="font-weight: bold; text-decoration: underline; margin-top: 12px;">Menimbang:</p>
        <ol style="margin-left: 20px; list-style-type: lower-alpha; padding-left: 0;">
          <li>Bahwa demi kelancaran administrasi persuratan digital, dipandang perlu untuk membentuk unit kerja khusus;</li>
          <li>Bahwa nama yang tercantum di bawah ini dinilai cakap untuk melaksanakan tugas pengurus unit kerja digitalisasi.</li>
        </ol>
        <p style="font-weight: bold; text-decoration: underline; margin-top: 12px;">Mengingat:</p>
        <ol style="margin-left: 20px; list-style-type: decimal; padding-left: 0;">
          <li>Anggaran Dasar dan Anggaran Rumah Tangga organisasi;</li>
          <li>Peraturan Organisasi tentang Tata Kelola Surat Digital Tahun 2026.</li>
        </ol>
        <p style="text-align: center; font-weight: bold; margin-top: 20px; text-transform: uppercase;">MEMUTUSKAN</p>
        <p style="font-weight: bold; text-decoration: underline; margin-top: 12px;">Menetapkan:</p>
        <ol style="margin-left: 20px; list-style-type: decimal; padding-left: 0;">
          <li>Mengangkat saudara yang namanya tertera pada lampiran keputusan ini sebagai Pengurus Unit Kerja Digitalisasi;</li>
          <li>Keputusan ini berlaku sejak tanggal ditetapkan dengan ketentuan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.</li>
        </ol>
      `;
    case "mandat":
      return `
        <p>Dengan hormat,</p>
        <p>Yang bertanda tangan di bawah ini memberikan mandat sepenuhnya kepada:</p>
        <table style="width: 100%; margin: 12px 0; border-collapse: collapse;">
          <tbody>
            <tr><td style="width: 25%; padding: 4px 0; font-weight: bold;">Nama</td><td>: Ahmad Syaifuddin, M.Si.</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Jabatan</td><td>: Kepala Hubungan Masyarakat</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Alamat</td><td>: Jl. Kramat Raya No. 164, Jakarta Pusat</td></tr>
          </tbody>
        </table>
        <p>Untuk bertindak selaku perwakilan organisasi dalam menghadiri rapat koordinasi nasional dan mengambil keputusan-keputusan strategis administratif yang berkaitan dengan integrasi layanan publik digital.</p>
        <p>Demikian surat mandat ini dibuat untuk dipergunakan dengan penuh tanggung jawab oleh penerima mandat.</p>
      `;
    case "tugas":
      return `
        <p style="text-align: justify; text-indent: 30px; margin-bottom: 8px;">Menunjuk surat dari Lembaga Penggerak Ekonomi Umat (LPEU) Majelis Ulama Indonesia No. A-120/LPEU MUI/VII/2026 tertanggal 28 Juli 2026, dan berdasarkan keputusan Rapat Kesekretarisan Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) tanggal 6 Agustus 2026, DSN-MUI dengan ini <strong>menugaskan</strong> kepada:</p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 6px;">
          <tbody>
            <tr>
              <td style="width: 100px; vertical-align: top; padding: 2px 0;">Nama</td>
              <td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td>
              <td style="padding: 2px 0;">
                <div>1. Ibnu Wazi<br/>&nbsp;&nbsp;&nbsp;(Anggota Bidang Fatwa)</div>
                <div style="margin-top: 4px;">2. Dr. Nofrianto, M.Ag., CM.<br/>&nbsp;&nbsp;&nbsp;(Anggota Bidang Layanan, Literasi, Relasi Industri, dan Regulasi)</div>
              </td>
            </tr>
            <tr>
              <td style="vertical-align: top; padding: 4px 0 2px 0;">Keperluan</td>
              <td style="vertical-align: top; padding: 4px 0 2px 0;">:</td>
              <td style="padding: 4px 0 2px 0;">
                menghadiri kegiatan <em>Risk Based Performance Management Training</em>, yang diselenggarakan oleh LPEU MUI, yang insyaAllah dilaksanakan pada:
                <table style="width: 100%; border-collapse: collapse; margin-top: 4px;">
                  <tr><td style="width: 100px; font-weight: bold; padding: 2px 0;">Hari, tanggal</td><td style="width: 15px; font-weight: bold; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Jumat-Sabtu, 7-8 Agustus 2026</td></tr>
                  <tr><td style="font-weight: bold; padding: 2px 0;">Waktu</td><td style="font-weight: bold; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">08.00 WIB - selesai (<em>Rundown</em> acara terlampir)</td></tr>
                  <tr><td style="font-weight: bold; padding: 2px 0;">Tempat</td><td style="font-weight: bold; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">Aula Buya Hamka Gedung MUI Pusat<br/>Jl. Proklamasi 51, Menteng, Jakarta Pusat</td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="vertical-align: top; padding: 4px 0 2px 0;">Keterangan</td>
              <td style="vertical-align: top; padding: 4px 0 2px 0;">:</td>
              <td style="padding: 4px 0 2px 0;">
                <div>Narahubung:</div>
                <div style="margin-top: 2px;">
                  <strong>❖ Sekretariat DSN-MUI</strong><br/>
                  Telp./WA: 0818 404 852 (Sdr. Abdul Wasik, M.Si) | Hotline: 0822 6000 4146<br/>
                  Email: sekretariat@dsnmui.or.id / dsnmui@gmail.com
                </div>
                <div style="margin-top: 4px;">
                  <strong>❖ LPEU MUI</strong><br/>
                  Telp.: 0812 1569 7070 (Admin WA LPEU MUI)<br/>
                  Email: lpeu.mui.pusat@gmail.com
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p style="text-align: justify; text-indent: 30px; margin-top: 6px; margin-bottom: 6px;">Demikian Surat Tugas ini diberikan kepada yang bersangkutan untuk dilaksanakan sebagaimana mestinya dan melaporkan hasilnya kepada Pimpinan DSN-MUI.</p>
        <p style="text-align: justify; text-indent: 30px; margin-top: 0; margin-bottom: 8px;">Apabila dalam penugasan ini terdapat kekeliruan, atau ada kebutuhan organisasi, akan diperbaiki sebagaimana mestinya.</p>
      `;
    case "informasi":
      return `
        <p>Kepada Yth. Seluruh Anggota dan Mitra Kerja,</p>
        <p>Diberitahukan bahwa dalam rangka libur nasional dan cuti bersama Hari Raya Idul Adha 1447 H, aktivitas pelayanan kesekretariatan dan administrasi kantor pusat akan diliburkan sementara pada:</p>
        <table style="width: 100%; margin: 12px 0; border-collapse: collapse;">
          <tbody>
            <tr><td style="width: 25%; padding: 4px 0; font-weight: bold;">Hari/Tanggal</td><td>: Kamis s.d. Minggu, 28 s.d. 31 Mei 2026</td></tr>
            <tr><td style="padding: 4px 0; font-weight: bold;">Pelayanan Kembali</td><td>: Senin, 1 Juni 2026</td></tr>
          </tbody>
        </table>
        <p>Selama masa libur tersebut, koordinasi penting darurat dapat dilakukan secara online melalui perwakilan bidang masing-masing. Demikian pengumuman ini disampaikan untuk diketahui bersama.</p>
      `;
    default:
      return "<p>Silakan isi detail isi surat di sini...</p>";
  }
};

const toDataURL = (url: string): Promise<string> =>
  fetch(getAssetUrl(url))
    .then(response => response.blob())
    .then(blob => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    }));

const CreateDocumentPage = () => {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);

  const [logoBase64, setLogoBase64] = useState<string>("");
  const [kopSuratBase64, setKopSuratBase64] = useState<string>("");
  const [bismillahBase64, setBismillahBase64] = useState<string>("");
  const [wqaUkasBase64, setWqaUkasBase64] = useState<string>("");
  const [certBgBase64, setCertBgBase64] = useState<string>("");
  const [bismillahCertBase64, setBismillahCertBase64] = useState<string>("");
  const [logoCertBase64, setLogoCertBase64] = useState<string>("");

  useEffect(() => {
    toDataURL("/images/logo-dsn.png")
      .then(base64 => setLogoBase64(base64))
      .catch(err => console.warn("Failed to convert logo to base64", err));
    toDataURL("/images/kop-surat.png")
      .then(base64 => setKopSuratBase64(base64))
      .catch(err => console.warn("Failed to convert kop surat to base64", err));
    toDataURL("/images/bismillah.svg")
      .then(base64 => setBismillahBase64(base64))
      .catch(err => console.warn("Failed to convert bismillah to base64", err));
    toDataURL("/images/wqa-ukas.png")
      .then(base64 => setWqaUkasBase64(base64))
      .catch(err => console.warn("Failed to convert wqa-ukas to base64", err));
    toDataURL("/images/cert-ks-rs-bg.jpg")
      .then(base64 => setCertBgBase64(base64))
      .catch(err => console.warn("Failed to convert cert-ks-rs-bg to base64", err));
    toDataURL("/images/bismillah-cert.png")
      .then(base64 => setBismillahCertBase64(base64))
      .catch(err => console.warn("Failed to convert bismillah-cert to base64", err));
    toDataURL("/images/logo-dsn-cert.png")
      .then(base64 => setLogoCertBase64(base64))
      .catch(err => console.warn("Failed to convert logo-dsn-cert to base64", err));
  }, []);

  // Core Metadata States
  const [categories, setCategories] = useState<any[]>([]);
  const [classifications, setClassifications] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [showClassificationModal, setShowClassificationModal] = useState(false);

  const refreshClassifications = async () => {
    try {
      const metaRes = await api.get("/documents/meta");
      if (metaRes.data?.data?.classifications) {
        setClassifications(metaRes.data.data.classifications);
      }
    } catch (err) {
      console.error("Failed to refresh classifications:", err);
    }
  };

  // Mode Selection State
  const [creationMode, setCreationMode] = useState<"upload" | "template">("upload");

  // Mode 1: Upload States
  const [title, setTitle] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [classificationId, setClassificationId] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // Mode 2: Template States
  const [dbTemplates, setDbTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("SK-RUTIN");
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  const [hospitalSubmissions, setHospitalSubmissions] = useState<any[]>([]);
  const [selectedHospitalSubId, setSelectedHospitalSubId] = useState<string>("");
  const [loadingHospitalSubs, setLoadingHospitalSubs] = useState(false);

  const EDITOR_TEMPLATES = ["SK-UNIVERSAL", "universal", "SK-RUTIN", "SK-PENGANTAR", "SK-KEPUTUSAN", "SK-MANDAT", "SK-TUGAS", "SK-INFORMASI", "rutin", "pengantar", "keputusan", "mandat", "tugas", "informasi"];

  const getLegacyId = (val: string) => {
    const mapping: Record<string, string> = {
      "SK-UNIVERSAL": "universal",
      "SK-RUTIN": "rutin",
      "SK-PENGANTAR": "pengantar",
      "SK-KEPUTUSAN": "keputusan",
      "SK-MANDAT": "mandat",
      "SK-TUGAS": "tugas",
      "SK-INFORMASI": "informasi"
    };
    return mapping[val] || val;
  };

  const selectedTemplateObj = React.useMemo(() => {
    const found = dbTemplates.find(t => t.code === selectedTemplate);
    if (!found) return null;
    let vars = found.variables;
    if (typeof vars === "string") {
      try {
        vars = JSON.parse(vars);
      } catch {
        vars = [];
      }
    }
    return {
      ...found,
      variables: Array.isArray(vars) ? vars : []
    };
  }, [dbTemplates, selectedTemplate]);
  const isEditorMode = selectedTemplateObj ? EDITOR_TEMPLATES.includes(selectedTemplateObj.code) : true;
  const isCert = React.useMemo(() => {
    return selectedTemplate === "SERTIFIKAT-KS-RS" ||
      selectedTemplateObj?.code === "SERTIFIKAT-KS-RS" ||
      Boolean(selectedTemplateObj?.htmlContent?.includes("certificate-sheet")) ||
      Boolean(selectedTemplateObj?.htmlContent?.includes("cert-page"));
  }, [selectedTemplate, selectedTemplateObj]);

  const isKwitansi = React.useMemo(() => {
    return selectedTemplate === "KWITANSI-KEUANGAN" ||
      selectedTemplateObj?.code === "KWITANSI-KEUANGAN" ||
      Boolean(selectedTemplateObj?.htmlContent?.includes("kwitansi-card"));
  }, [selectedTemplate, selectedTemplateObj]);

  const [tempatDibuat, setTempatDibuat] = useState("Jakarta");
  const [tanggalMasehi, setTanggalMasehi] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [tanggalHijriah, setTanggalHijriah] = useState(() => {
    const today = new Date();
    return getEstimatedHijriah(today.toISOString().split("T")[0]);
  });
  const [perihal, setPerihal] = useState("");
  const [lampiran, setLampiran] = useState("");
  const [tujuanSurat, setTujuanSurat] = useState("Pimpinan / Anggota Organisasi");
  const [tempatTujuan, setTempatTujuan] = useState("Tempat");
  const [dokumenPendukung, setDokumenPendukung] = useState<File | null>(null);
  const evidenceFileInputRef = useRef<HTMLInputElement>(null);
  const [attachmentPages, setAttachmentPages] = useState<AttachmentImage[]>([]);
  const [loadingAttachmentPreview, setLoadingAttachmentPreview] = useState(false);
  const [catatan, setCatatan] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!dokumenPendukung) {
      setAttachmentPages([]);
      return;
    }
    const isPdf = dokumenPendukung.type === "application/pdf" || dokumenPendukung.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setAttachmentPages([]);
      return;
    }

    setLoadingAttachmentPreview(true);
    renderPdfToImageUrls(dokumenPendukung)
      .then((urls) => {
        if (cancelled) return;
        if (urls.length > 0) {
          setAttachmentPages([{ name: dokumenPendukung.name, images: urls }]);
        } else {
          setAttachmentPages([]);
        }
      })
      .catch((err) => {
        console.warn("Gagal merender pratinjau lampiran PDF:", err);
        if (!cancelled) setAttachmentPages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAttachmentPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dokumenPendukung]);
  
  // Nested Workflow states: Pemparaf, Approver, Penandatangan
  const [pemparafList, setPemparafList] = useState<{ userId: string }[]>([]);
  const [approverList, setApproverList] = useState<{ userId: string }[]>([]);
  const [penandatanganList, setPenandatanganList] = useState<{ userId: string }[]>([{ userId: "" }]);
  // Saklar per surat: penandatangan memakai Tilaka E-Sign (disimpan di metadata surat)
  const [useTilakaSign, setUseTilakaSign] = useState<boolean>(false);

  // Workflow Helper Handlers
  const handleAddPemparaf = () => setPemparafList(prev => [...prev, { userId: "" }]);
  const handleRemovePemparaf = (index: number) => setPemparafList(prev => prev.filter((_, i) => i !== index));
  const handlePemparafChange = (index: number, val: string) => {
    setPemparafList(prev => {
      const next = [...prev];
      next[index] = { ...next[index], userId: val };
      return next;
    });
    clearFieldError("steps");
  };

  const handleAddApprover = () => setApproverList(prev => [...prev, { userId: "" }]);
  const handleRemoveApprover = (index: number) => setApproverList(prev => prev.filter((_, i) => i !== index));
  const handleApproverChange = (index: number, val: string) => {
    setApproverList(prev => {
      const next = [...prev];
      next[index] = { ...next[index], userId: val };
      return next;
    });
    clearFieldError("steps");
  };

  const handleAddPenandatangan = () => setPenandatanganList(prev => [...prev, { userId: "" }]);
  const handleRemovePenandatangan = (index: number) => {
    if (penandatanganList.length === 1) return;
    setPenandatanganList(prev => prev.filter((_, i) => i !== index));
  };
  const handlePenandatanganChange = (index: number, val: string) => {
    setPenandatanganList(prev => {
      const next = [...prev];
      next[index] = { ...next[index], userId: val };
      return next;
    });
    clearFieldError("steps");
  };

  const getAllWorkflowSteps = useCallback(() => {
    const all: { userId: string; role: "PEMPARAF" | "APPROVER" | "PENANDATANGAN" }[] = [];
    pemparafList.forEach(p => {
      if (p.userId) all.push({ userId: p.userId, role: "PEMPARAF" });
    });
    approverList.forEach(a => {
      if (a.userId) all.push({ userId: a.userId, role: "APPROVER" });
    });
    penandatanganList.forEach(s => {
      if (s.userId) all.push({ userId: s.userId, role: "PENANDATANGAN" });
    });
    return all;
  }, [pemparafList, approverList, penandatanganList]);

  const [activeTab, setActiveTab] = useState<"info" | "detail" | "variables" | "signers">("info");

  // Reset activeTab if selected template is standard editor template
  useEffect(() => {
    if (isEditorMode && activeTab === "variables") {
      setActiveTab("info");
    }
  }, [isEditorMode, activeTab]);

  const tabs = [
    { id: "info", label: "Informasi Utama", icon: FileText },
    { id: "detail", label: "Detail & Lampiran", icon: MapPin },
    ...(!isEditorMode ? [{ id: "variables", label: "Variabel Konten", icon: Layers }] : []),
    { id: "signers", label: "Alur Penandatangan", icon: UserCheck }
  ];


  // Generated Document Number State
  const [generatedDocNumber, setGeneratedDocNumber] = useState("");
  const [loadingDocNumber, setLoadingDocNumber] = useState(false);

  // Upload/Processing States
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Fetch Meta & Users
  useEffect(() => {
    const fetchMetaAndUsers = async () => {
      try {
        const [metaRes, usersRes, templatesRes] = await Promise.all([
          api.get("/documents/meta"),
          api.get("/users"),
          api.get("/letter-templates"),
        ]);
        setCategories(metaRes.data.data.categories);
        setClassifications(metaRes.data.data.classifications);
        setUsers(usersRes.data.data || []);

        const templatesData = templatesRes.data.data || [];
        setDbTemplates(templatesData);
        const defaultTpl = templatesData.find((t: any) => t.code === "SK-UNIVERSAL") || templatesData.find((t: any) => t.code === "SK-RUTIN") || templatesData[0];
        if (defaultTpl) {
          setSelectedTemplate(defaultTpl.code);
        }

        // Auto select first Category and Classification in state
        if (metaRes.data.data.categories?.length > 0) {
          setCategoryId(metaRes.data.data.categories[0].id);
        }
        if (metaRes.data.data.classifications?.length > 0) {
          setClassificationId(metaRes.data.data.classifications[0].id);
        }
      } catch (err) {
        setError("Gagal memuat metadata dokumen atau daftar user");
      } finally {
        setLoadingMeta(false);
      }
    };
    fetchMetaAndUsers();
  }, []);

  // Update default letter body when template changes
  useEffect(() => {
    if (editorRef.current && creationMode === "template" && isEditorMode) {
      editorRef.current.innerHTML = getDefaultTemplateBody(getLegacyId(selectedTemplate));
    }
  }, [selectedTemplate, creationMode, isEditorMode]);

  // Auto-generate document number when template changes or mode switches to template
  const fetchDocNumber = useCallback(async (templateCode: string) => {
    setLoadingDocNumber(true);
    try {
      const legacyMap: Record<string, string> = {
        "SK-RUTIN": "rutin",
        "SK-PENGANTAR": "pengantar",
        "SK-KEPUTUSAN": "keputusan",
        "SK-MANDAT": "mandat",
        "SK-TUGAS": "tugas",
        "SK-INFORMASI": "informasi"
      };
      const apiCode = legacyMap[templateCode] || templateCode;
      const res = await api.get("/documents/generate-number", { params: { templateCode: apiCode } });
      
      const monthRoman = res.data.data.month || "VIII";
      const currentYear = res.data.data.year || new Date().getFullYear();
      const systemSequence = res.data.data.sequenceNumber || "001";
      
      const match = templateCode.match(/^([A-Za-z])-(\d+)/);
      if (match) {
        const prefix = match[1].toUpperCase();
        const seq = match[2];
        setGeneratedDocNumber(`${prefix}-${seq}/DSN-MUI/${monthRoman}/${currentYear}`);
      } else {
        const seqPadded = systemSequence.toString().padStart(4, "0");
        setGeneratedDocNumber(`U-${seqPadded}/DSN-MUI/${monthRoman}/${currentYear}`);
      }
    } catch (err) {
      console.error("Gagal generate nomor surat:", err);
      // Fallback: generate client-side
      const now = new Date();
      const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
      const monthRoman = romanMonths[now.getMonth()];
      const currentYear = now.getFullYear();
      
      const match = templateCode.match(/^([A-Za-z])-(\d+)/);
      if (match) {
        const prefix = match[1].toUpperCase();
        const seq = match[2];
        setGeneratedDocNumber(`${prefix}-${seq}/DSN-MUI/${monthRoman}/${currentYear}`);
      } else {
        setGeneratedDocNumber(`U-0001/DSN-MUI/${monthRoman}/${currentYear}`);
      }
    } finally {
      setLoadingDocNumber(false);
    }
  }, []);

  useEffect(() => {
    if (creationMode === "template") {
      fetchDocNumber(selectedTemplate);
    }
  }, [selectedTemplate, creationMode, fetchDocNumber]);

  // Auto-populate default perihal when selectedTemplate changes
  useEffect(() => {
    if (selectedTemplate) {
      if (selectedTemplate === "UNDANGAN-FATWA") {
        setPerihal("Undangan Rapat Bidang Fatwa DSN-MUI");
      } else if (selectedTemplate === "U-0643-UNDANGAN-KESEKRETARISAN") {
        setPerihal("Undangan Rapat Kesekretarisan Badan Pengurus DSN-MUI");
        setLampiran("1 (satu) berkas");
      } else if (selectedTemplate === "U-0638-UNDANGAN-BPH") {
        setPerihal("Undangan Rapat Pimpinan Badan Pengurus DSN-MUI");
        setLampiran("1 (satu) berkas");
      } else if (selectedTemplate === "U-0667-UNDANGAN-LAYANAN") {
        setPerihal("Undangan Rapat Bidang Layanan, Literasi, Relasi Industri, dan Regulasi DSN-MUI");
        setLampiran("1 (satu) berkas");
      } else if (selectedTemplate === "U-0000-PERMOHONAN-PKL") {
        setPerihal("Permohonan Dokumen Untuk Praktik Kerja Lapangan (PKL)");
        setLampiran("-----");
      } else if (selectedTemplate === "U-0617-INFORMASI-PELATIHAN") {
        setPerihal("Penyampaian Informasi terkait Pelatihan PDPS Privat");
        setLampiran("1 (satu) lembar");
      } else if (selectedTemplate === "U-0541-KETERANGAN-WAWANCARA") {
        setPerihal("Surat Keterangan Wawancara");
        setLampiran("-----");
      } else if (selectedTemplate === "U-0563-KETERANGAN-PELATIHAN") {
        setPerihal("Surat Keterangan Mengikuti Pelatihan");
        setLampiran("-----");
      } else if (selectedTemplate === "ST-0663-TUGAS-TIM") {
        setPerihal("Surat Tugas Tim");
        setLampiran("-----");
      } else if (selectedTemplate === "ST-0650-TUGAS") {
        setPerihal("Surat Tugas DSN-MUI");
        setLampiran("-----");
      } else if (selectedTemplate === "U-0477-KONTRIBUSI-DPS") {
        setPerihal("Surat Edaran Iuran Bulanan Dewan Pengawas Syariah (DPS)");
        setLampiran("----");
      } else if (selectedTemplate === "SERTIFIKAT-KS-RS") {
        setPerihal("Sertifikat Kesesuaian Syariah Rumah Sakit");
        setTitle("Sertifikat Kesesuaian Syariah Rumah Sakit");
        setLampiran("-----");
      } else if (selectedTemplate === "B-0771-INVOICE") {
        setPerihal("Invoice");
        setLampiran("1 (satu) berkas");
      } else if (selectedTemplate === "U-0731-TAGIHAN-IURAN") {
        setPerihal("Iuran Bulanan");
        setLampiran("1 (satu) kuitansi");
      } else if (selectedTemplate === "U-0000-WAWANCARA-DPS") {
        setPerihal("");
        setTujuanSurat("");
      } else if (selectedTemplate === "KWITANSI-KEUANGAN") {
        setPerihal("Kwitansi Pembayaran");
        setTitle("Kwitansi Pembayaran");
        setLampiran("-----");
      }
    }
  }, [selectedTemplate]);

  // When selectedTemplate changes, reset template variables to the new template defaults
  // Dicatat setelah default diterapkan: bila data template belum termuat saat berganti template,
  // reset tetap dijalankan begitu termuat (sebelumnya nilai template lama, mis. "Wakil Ketua,", terbawa).
  const prevTemplateRef = useRef(selectedTemplate);
  useEffect(() => {
    if (prevTemplateRef.current !== selectedTemplate && selectedTemplateObj?.code === selectedTemplate) {
      prevTemplateRef.current = selectedTemplate;
      if (Array.isArray(selectedTemplateObj.variables)) {
        setTemplateVariables((prev) => {
          const updated: Record<string, string> = { ...prev };
          for (const v of selectedTemplateObj.variables) {
            if (v.defaultValue) {
              updated[v.key] = v.defaultValue;
            }
          }
          return updated;
        });
      }
    }
  }, [selectedTemplate, selectedTemplateObj]);

  // Sync template variables when selectedTemplateObj or metadata fields change
  useEffect(() => {
    if (!selectedTemplateObj) return;

    const newVars = { ...templateVariables };
    let updated = false;

    const setVar = (key: string, val: string) => {
      if (newVars[key] !== val) {
        newVars[key] = val;
        updated = true;
      }
    };

    if (selectedTemplateObj.variables?.some((v: any) => v.key === "nomorSurat")) {
      setVar("nomorSurat", generatedDocNumber);
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "nomorKwitansi")) {
      setVar("nomorKwitansi", generatedDocNumber || "003/LBS/III/2026");
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "perihal")) {
      setVar("perihal", perihal);
    }
    if (
      selectedTemplate === "U-0000-WAWANCARA-DPS" &&
      selectedTemplateObj.variables?.some((v: any) => v.key === "tujuanSurat")
    ) {
      setVar("tujuanSurat", tujuanSurat);
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "lampiran")) {
      setVar("lampiran", lampiran || "—");
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "tempatDibuat")) {
      setVar("tempatDibuat", tempatDibuat);
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "tanggalSurat")) {
      const formattedDate = new Date(tanggalMasehi).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const withM = formattedDate.endsWith(" M") ? formattedDate : `${formattedDate} M`;
      setVar("tanggalSurat", withM);
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "tanggalMasehi")) {
      const formattedDate = new Date(tanggalMasehi).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const withM = formattedDate.endsWith(" M") ? formattedDate : `${formattedDate} M`;
      setVar("tanggalMasehi", withM);
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "tanggalHijriah")) {
      setVar("tanggalHijriah", tanggalHijriah);
    }

    // Default template variables for signers and standard fields
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "tempatPenerima")) {
      if (!newVars.tempatPenerima || newVars.tempatPenerima.trim() === "") {
        setVar("tempatPenerima", "TEMPAT");
      }
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "alamatLembaga")) {
      if (!newVars.alamatLembaga || newVars.alamatLembaga.trim() === "") {
        setVar("alamatLembaga", "TEMPAT");
      }
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "kota_tujuan")) {
      if (!newVars.kota_tujuan || newVars.kota_tujuan.trim() === "") {
        setVar("kota_tujuan", "TEMPAT");
      }
    }
    if (selectedTemplateObj.variables?.some((v: any) => v.key === "headerTtd")) {
      if (!newVars.headerTtd || newVars.headerTtd.trim() === "") {
        setVar("headerTtd", "BADAN PENGURUS\nDEWAN SYARIAH NASIONAL-\nMAJELIS ULAMA INDONESIA");
      }
    }
    if (selectedTemplate === "U-0000-PERMOHONAN-PKL") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri === "Ketua") {
        setVar("jabatanKiri", "Wakil Ketua");
      }
      if (!newVars.namaKiri || newVars.namaKiri === "K.H. M. CHOLIL NAFIS, Lc., Ph.D." || newVars.namaKiri.includes("M.A.E.P.")) {
        setVar("namaKiri", "Ir. H. ADIWARMAN A. KARIM, S.E., M.B.A.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan === "Sekretaris") {
        setVar("jabatanKanan", "Wakil Sekretaris");
      }
      if (!newVars.namaKanan || newVars.namaKanan === "Dr. H. AMIRSYAH TAMBUNAN, M.A.") {
        setVar("namaKanan", "Dr. ASRORI S. KARNI, S.Ag., M.H.");
      }
      const isBlankIsiSurat =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat === "<p>&nbsp;</p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsiSurat) {
        setVar("isiSurat", DEFAULT_ISI_PERMOHONAN_PKL);
      }
    } else if (selectedTemplate === "U-0617-INFORMASI-PELATIHAN") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri === "Ketua") {
        setVar("jabatanKiri", "Wakil Ketua");
      }
      if (!newVars.namaKiri || newVars.namaKiri === "K.H. M. CHOLIL NAFIS, Lc., Ph.D.") {
        setVar("namaKiri", "Ir. H. ADIWARMAN A. KARIM, S.E., M.B.A., M.A.E.P.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan === "Sekretaris") {
        setVar("jabatanKanan", "Wakil Sekretaris");
      }
      if (!newVars.namaKanan || newVars.namaKanan === "Dr. H. AMIRSYAH TAMBUNAN, M.A.") {
        setVar("namaKanan", "Dr. ASRORI S. KARNI, S.Ag., M.H.");
      }
      if (!newVars.penerimaSurat || newVars.penerimaSurat === "Jabatan\nNama Lembaga") {
        setVar("penerimaSurat", "VP Unit Usaha Syariah\nPT. Bank Jatim");
      }
      const isBlankIsiSurat =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat === "<p>&nbsp;</p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsiSurat) {
        setVar("isiSurat", DEFAULT_ISI_INFORMASI_PELATIHAN);
      }
      if (!newVars.lampiranKonten || newVars.lampiranKonten.trim() === "") {
        setVar("lampiranKonten", DEFAULT_LAMPIRAN_INFORMASI_PELATIHAN);
      }
      if (!newVars.lampiranDisplay) {
        setVar("lampiranDisplay", "block");
      }
    } else if (selectedTemplate === "U-0541-KETERANGAN-WAWANCARA") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri === "Ketua") {
        setVar("jabatanKiri", "Wakil Ketua");
      }
      if (!newVars.namaKiri || newVars.namaKiri === "K.H. M. CHOLIL NAFIS, Lc., Ph.D.") {
        setVar("namaKiri", "Ir. H. ADIWARMAN A. KARIM, S.E., M.B.A., M.A.E.P.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan === "Sekretaris") {
        setVar("jabatanKanan", "Wakil Sekretaris");
      }
      if (!newVars.namaKanan || newVars.namaKanan === "Dr. H. AMIRSYAH TAMBUNAN, M.A.") {
        setVar("namaKanan", "Dr. ASRORI S. KARNI, S.Ag., M.H.");
      }
      if (!newVars.headerTtd || newVars.headerTtd.trim() === "" || newVars.headerTtd.includes("-")) {
        setVar("headerTtd", "BADAN PENGURUS\nDEWAN SYARIAH NASIONAL\nMAJELIS ULAMA INDONESIA");
      }
      const isBlankIsiSurat =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat === "<p>&nbsp;</p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsiSurat) {
        setVar("isiSurat", DEFAULT_ISI_KETERANGAN_WAWANCARA);
      }
      if (!newVars.lampiranDisplay) {
        setVar("lampiranDisplay", "none");
      }
    } else if (selectedTemplate === "U-0563-KETERANGAN-PELATIHAN") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri === "Ketua") {
        setVar("jabatanKiri", "Wakil Ketua");
      }
      if (!newVars.namaKiri || newVars.namaKiri === "K.H. M. CHOLIL NAFIS, Lc., Ph.D.") {
        setVar("namaKiri", "Ir. H. ADIWARMAN A. KARIM, S.E., M.B.A., M.A.E.P.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan === "Sekretaris") {
        setVar("jabatanKanan", "Wakil Sekretaris");
      }
      if (!newVars.namaKanan || newVars.namaKanan === "Dr. H. AMIRSYAH TAMBUNAN, M.A.") {
        setVar("namaKanan", "Dr. ASRORI S. KARNI, S.Ag., M.H.");
      }
      if (!newVars.headerTtd || newVars.headerTtd.trim() === "") {
        setVar("headerTtd", "BADAN PENGURUS\nDEWAN SYARIAH NASIONAL-\nMAJELIS ULAMA INDONESIA");
      }
      const isBlankIsiSurat =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat === "<p>&nbsp;</p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsiSurat) {
        setVar("isiSurat", DEFAULT_ISI_KETERANGAN_PELATIHAN);
      }
      if (!newVars.lampiranDisplay) {
        setVar("lampiranDisplay", "none");
      }
    } else if (selectedTemplate === "ST-0663-TUGAS-TIM") {
      if (!newVars.tanggalRapatPimpinan || newVars.tanggalRapatPimpinan.trim() === "") {
        setVar("tanggalRapatPimpinan", "5 Agustus 2026");
      }
      if (!newVars.jabatan || newVars.jabatan.trim() === "") {
        setVar("jabatan", "Pengurus DSN-MUI");
      }
      if (!newVars.waktuTugas || newVars.waktuTugas.trim() === "") {
        setVar("waktuTugas", "12 Agustus 2026 – 12 September 2026");
      }
      if (!newVars.waktuTugasMulai) {
        setVar("waktuTugasMulai", "2026-08-12");
      }
      if (!newVars.waktuTugasSelesai) {
        setVar("waktuTugasSelesai", "2026-09-12");
      }
      const isBlankNamaTim =
        !newVars.namaTim ||
        newVars.namaTim.trim() === "" ||
        newVars.namaTim === "<p></p>" ||
        newVars.namaTim === "<p><br></p>" ||
        newVars.namaTim === "<p>&nbsp;</p>" ||
        newVars.namaTim.trim() === "<br>";
      if (isBlankNamaTim) {
        setVar("namaTim", DEFAULT_NAMA_TIM_SURAT_TUGAS);
      }
      const isBlankKeperluan =
        !newVars.keperluan ||
        newVars.keperluan.trim() === "" ||
        newVars.keperluan === "<p></p>" ||
        newVars.keperluan === "<p><br></p>" ||
        newVars.keperluan === "<p>&nbsp;</p>" ||
        newVars.keperluan.trim() === "<br>";
      if (isBlankKeperluan) {
        setVar("keperluan", DEFAULT_KEPERLUAN_SURAT_TUGAS_TIM);
      }
      const isBlankKeterangan =
        !newVars.keterangan ||
        newVars.keterangan.trim() === "" ||
        newVars.keterangan === "<p></p>" ||
        newVars.keterangan === "<p><br></p>" ||
        newVars.keterangan === "<p>&nbsp;</p>" ||
        newVars.keterangan.trim() === "<br>";
      if (isBlankKeterangan) {
        setVar("keterangan", DEFAULT_KETERANGAN_SURAT_TUGAS_TIM);
      }
      const isBlankPembukaTim =
        !newVars.pembukaSurat ||
        newVars.pembukaSurat.trim() === "" ||
        newVars.pembukaSurat === "<p></p>" ||
        newVars.pembukaSurat === "<p><br></p>" ||
        newVars.pembukaSurat === "<p>&nbsp;</p>" ||
        newVars.pembukaSurat.trim() === "<br>";
      if (isBlankPembukaTim) {
        setVar("pembukaSurat", DEFAULT_PEMBUKA_SURAT_TUGAS_TIM);
      }
      if (!newVars.headerTtd || newVars.headerTtd.trim() === "") {
        setVar("headerTtd", "BADAN PENGURUS\nDEWAN SYARIAH NASIONAL-\nMAJELIS ULAMA INDONESIA");
      }
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKiri || newVars.namaKiri.trim() === "") {
        setVar("namaKiri", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaKanan || newVars.namaKanan.trim() === "") {
        setVar("namaKanan", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.lampiranDisplay) {
        setVar("lampiranDisplay", "none");
      }
    } else if (selectedTemplate === "ST-0650-TUGAS" || selectedTemplate === "SK-TUGAS") {
      const isBlankPembukaSt =
        !newVars.pembukaSurat ||
        newVars.pembukaSurat.trim() === "" ||
        newVars.pembukaSurat === "<p></p>" ||
        newVars.pembukaSurat === "<p><br></p>" ||
        newVars.pembukaSurat === "<p>&nbsp;</p>" ||
        newVars.pembukaSurat.trim() === "<br>";
      if (isBlankPembukaSt) {
        setVar("pembukaSurat", DEFAULT_PEMBUKA_SURAT_TUGAS);
      }
      if (!newVars.jabatan || newVars.jabatan.trim() === "" || newVars.jabatan === "Pengurus DSN-MUI") {
        setVar("jabatan", "1. Koordinator Bidang Layanan, Literasi, Relasi Industri dan Regulasi\n2. Anggota Bidang Fatwa");
      }
      if (!newVars.daftarNamaPenugasan || newVars.daftarNamaPenugasan.trim() === "" || newVars.daftarNamaPenugasan === "1. Ibnu Wazi\n2. Dr. Nofrianto, M.Ag., CM.") {
        setVar("daftarNamaPenugasan", "1. Dr. Asep Supyadillah, M.Ag.\n2. Dr. Yulizar Djamaluddin Sanrego, M.Ec.");
      }
      if (!newVars.headerTtd || newVars.headerTtd.trim() === "") {
        setVar("headerTtd", "BADAN PENGURUS\nDEWAN SYARIAH NASIONAL-\nMAJELIS ULAMA INDONESIA");
      }
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
        setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
    } else if (selectedTemplate === "U-0638-UNDANGAN-BPH") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
        setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.namaRapat || newVars.namaRapat.trim() === "") {
        setVar("namaRapat", "Rapat Pimpinan Badan Pengurus DSN-MUI");
      }
      if (!newVars.hariTanggalRapat || newVars.hariTanggalRapat.trim() === "") {
        setVar("hariTanggalRapat", "Rabu, 5 Agustus 2026");
      }
      if (!newVars.waktuRapat || newVars.waktuRapat.trim() === "") {
        setVar("waktuRapat", "13.00 – 15.00 WIB");
      }
      if (!newVars.tempatRapat || newVars.tempatRapat.trim() === "") {
        setVar("tempatRapat", "Kantor DSN-MUI\nJl. Dempo No. 19, Pegangsaan, Jakarta Pusat 10320");
      }
      if (!newVars.agendaRapat || newVars.agendaRapat.trim() === "") {
        setVar("agendaRapat", "Terlampir");
      }
      if (!newVars.daftarPenerima || newVars.daftarPenerima.trim() === "") {
        setVar(
          "daftarPenerima",
          "1. Pimpinan Badan Pengurus DSN-MUI\n2. Koordinator Bidang Fatwa DSN-MUI\n3. Koordinator Bidang Layanan, Literasi, Relasi Industri dan Regulasi DSN-MUI"
        );
      }
      const isBlankDaftar =
        !newVars.daftarUndangan ||
        newVars.daftarUndangan.trim() === "" ||
        newVars.daftarUndangan === "<p></p>" ||
        newVars.daftarUndangan === "<p><br></p>" ||
        newVars.daftarUndangan.trim() === "<br>";
      if (isBlankDaftar) {
        setVar("daftarUndangan", DEFAULT_DAFTAR_UNDANGAN_BPH);
      }
      const isBlankAgenda =
        !newVars.agendaDetail ||
        newVars.agendaDetail.trim() === "" ||
        newVars.agendaDetail === "<p></p>" ||
        newVars.agendaDetail === "<p><br></p>" ||
        newVars.agendaDetail.trim() === "<br>";
      if (isBlankAgenda) {
        setVar("agendaDetail", DEFAULT_AGENDA_DETAIL_BPH);
      }
    } else if (selectedTemplate === "U-0643-UNDANGAN-KESEKRETARISAN") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
        setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.namaRapat || newVars.namaRapat.trim() === "") {
        setVar("namaRapat", "Rapat Kesekretarisan Badan Pengurus DSN-MUI");
      }
      if (!newVars.hariTanggalRapat || newVars.hariTanggalRapat.trim() === "") {
        setVar("hariTanggalRapat", "Kamis, 6 Agustus 2026");
      }
      if (!newVars.waktuRapat || newVars.waktuRapat.trim() === "") {
        setVar("waktuRapat", "13.00 – 14.30 WIB");
      }
      if (!newVars.mediaRapat || newVars.mediaRapat.trim() === "") {
        setVar("mediaRapat", "Zoom Cloud Meeting\n(Meeting ID: 859 4470 8501 | Passcode: DSNMUI26)");
      }
      if (!newVars.agendaRapat || newVars.agendaRapat.trim() === "") {
        setVar("agendaRapat", "Terlampir");
      }
      if (!newVars.daftarPenerima || newVars.daftarPenerima.trim() === "") {
        setVar("daftarPenerima", "Unsur Sekretaris Badan Pengurus DSN-MUI");
      }
      if (!newVars.tempatPenerima || newVars.tempatPenerima.trim() === "") {
        setVar("tempatPenerima", "TEMPAT");
      }
      const isBlankDaftar =
        !newVars.daftarUndangan ||
        newVars.daftarUndangan.trim() === "" ||
        newVars.daftarUndangan === "<p></p>" ||
        newVars.daftarUndangan === "<p><br></p>" ||
        newVars.daftarUndangan.trim() === "<br>";
      if (isBlankDaftar) {
        setVar("daftarUndangan", DEFAULT_DAFTAR_UNDANGAN_KESEKRETARISAN);
      }
      const isBlankAgenda =
        !newVars.agendaDetail ||
        newVars.agendaDetail.trim() === "" ||
        newVars.agendaDetail === "<p></p>" ||
        newVars.agendaDetail === "<p><br></p>" ||
        newVars.agendaDetail.trim() === "<br>";
      if (isBlankAgenda) {
        setVar("agendaDetail", DEFAULT_AGENDA_DETAIL_KESEKRETARISAN);
      }
    } else if (selectedTemplate === "U-0667-UNDANGAN-LAYANAN") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
        setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.perihalRapat || newVars.perihalRapat.trim() === "") {
        setVar("perihalRapat", newVars.namaRapat || "Rapat Bidang Layanan, Literasi, Relasi Industri, dan Regulasi DSN-MUI");
      }
      if (!newVars.namaRapat || newVars.namaRapat.trim() === "") {
        setVar("namaRapat", newVars.perihalRapat || "Rapat Bidang Layanan, Literasi, Relasi Industri, dan Regulasi DSN-MUI");
      }
      if (!newVars.hariTanggalRapat || newVars.hariTanggalRapat.trim() === "") {
        setVar("hariTanggalRapat", "Selasa, 11 Agustus 2026");
      }
      if (!newVars.waktuRapat || newVars.waktuRapat.trim() === "") {
        setVar("waktuRapat", "13.00 – 15.00 WIB");
      }
      if (!newVars.tempatRapat || newVars.tempatRapat.trim() === "") {
        setVar("tempatRapat", "Kantor DSN-MUI\nJl. Dempo No. 19, Pegangsaan, Jakarta Pusat 10320");
      }
      if (!newVars.agendaRapat || newVars.agendaRapat.trim() === "") {
        setVar("agendaRapat", "Terlampir");
      }
      if (!newVars.daftarPenerima || newVars.daftarPenerima.trim() === "") {
        setVar(
          "daftarPenerima",
          "1. Pimpinan DSN-MUI Bidang Layanan dan Literasi\n2. Pimpinan DSN-MUI Bidang Relasi Industri dan Regulasi\n3. Bidang Layanan, Literasi, Relasi Industri, dan Regulasi\nDewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI)\n(Nama-nama terlampir)"
        );
      }
      if (!newVars.tempatPenerima || newVars.tempatPenerima.trim() === "") {
        setVar("tempatPenerima", "TEMPAT");
      }
      const isBlankDaftar =
        !newVars.daftarUndangan ||
        newVars.daftarUndangan.trim() === "" ||
        newVars.daftarUndangan === "<p></p>" ||
        newVars.daftarUndangan === "<p><br></p>" ||
        newVars.daftarUndangan.trim() === "<br>";
      if (isBlankDaftar) {
        setVar("daftarUndangan", DEFAULT_DAFTAR_UNDANGAN_LAYANAN);
      }
      const isBlankAgenda =
        !newVars.agendaDetail ||
        newVars.agendaDetail.trim() === "" ||
        newVars.agendaDetail === "<p></p>" ||
        newVars.agendaDetail === "<p><br></p>" ||
        newVars.agendaDetail.trim() === "<br>";
      if (isBlankAgenda) {
        setVar("agendaDetail", DEFAULT_AGENDA_DETAIL_LAYANAN);
      }
    } else if (selectedTemplate === "U-0477-KONTRIBUSI-DPS") {
      if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
        setVar("jabatanKiri", "Ketua");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
      }
      if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
        setVar("jabatanKanan", "Sekretaris");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
        setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.penerimaSurat || newVars.penerimaSurat.trim() === "") {
        setVar("penerimaSurat", "Bapak/Ibu Dewan Pengawas Syariah\nK.H. Sholahudin Al Aiyub, M.Si.");
      }
      if (!newVars.tempatPenerima || newVars.tempatPenerima.trim() === "") {
        setVar("tempatPenerima", "TEMPAT");
      }
      if (!newVars.paragrafPembuka || newVars.paragrafPembuka.trim() === "") {
        setVar("paragrafPembuka", "Bersama ini Dewan Syariah Nasional-Majelis Ulama Indonesia (DSN-MUI) menyampaikan hal-hal berikut:");
      }
      const isBlankIsi =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsi) {
        setVar("isiSurat", DEFAULT_ISI_KONTRIBUSI_DPS);
      }
      if (!newVars.paragrafPenutup || newVars.paragrafPenutup.trim() === "") {
        setVar("paragrafPenutup", "Demikian informasi ini kami sampaikan. Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.");
      }
    } else if (selectedTemplate === "B-0771-INVOICE") {
      if (!newVars.jabatanKetua || newVars.jabatanKetua.trim() === "" || /^wakil\s+ketua,?$/i.test(newVars.jabatanKetua.trim())) {
        setVar("jabatanKetua", "Ketua,");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, LC., PH.D.");
      }
      if (!newVars.jabatanSekretaris || newVars.jabatanSekretaris.trim() === "" || /^wakil\s+sekretaris,?$/i.test(newVars.jabatanSekretaris.trim())) {
        setVar("jabatanSekretaris", "Sekretaris,");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "" || /anwar\s+abbas/i.test(newVars.namaSekretaris)) {
        setVar("namaSekretaris", "DR. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.tujuanSurat || newVars.tujuanSurat.trim() === "") {
        setVar("tujuanSurat", "Direktur Evaluasi, Akuntansi dan Setelmen,\nDirektorat Jenderal Pengelolaan Pembiayaan dan Risiko\nKementerian Keuangan RI");
      }
      if (!newVars.tempatTujuan || newVars.tempatTujuan.trim() === "") {
        setVar("tempatTujuan", "JAKARTA");
      }
      if (!newVars.tujuanInvoice || newVars.tujuanInvoice.trim() === "") {
        setVar("tujuanInvoice", "Direktur Evaluasi, Akuntansi dan Setelmen,\nDirektorat Jenderal Pengelolaan Pembiayaan dan Risiko\nKementerian Keuangan RI");
      }
      if (!newVars.tempatTujuanInvoice || newVars.tempatTujuanInvoice.trim() === "") {
        setVar("tempatTujuanInvoice", "JAKARTA");
      }
      if (!newVars.nomorInvoice || newVars.nomorInvoice.trim() === "") {
        setVar("nomorInvoice", "024/DSN-MUI/X/2026");
      }
      if (!newVars.tembusanInvoice || newVars.tembusanInvoice.trim() === "") {
        setVar("tembusanInvoice", "Kepada Yth. Direktur Pembiayaan Syariah, Direktorat Jenderal Pengelolaan Pembiayaan dan Risiko, Kementerian Keuangan RI");
      }
      if (!newVars.jabatanPenandatanganInvoice || newVars.jabatanPenandatanganInvoice.trim() === "") {
        setVar("jabatanPenandatanganInvoice", "Ketua,");
      }
      if (!newVars.namaPenandatanganInvoice || newVars.namaPenandatanganInvoice.trim() === "") {
        setVar("namaPenandatanganInvoice", "K.H. M. CHOLIL NAFIS, LC., PH.D.");
      }
      if (!newVars.labelMaterai || newVars.labelMaterai.trim() === "") {
        setVar("labelMaterai", "Materai 10.000");
      }
      if (!newVars.npwpMui || newVars.npwpMui.trim() === "") {
        setVar("npwpMui", "01.334.448.6-071.000");
      }
      if (!newVars.nominalBruto || newVars.nominalBruto.trim() === "") {
        setVar("nominalBruto", "175.000.000");
      }
      if (!newVars.labelPajak || newVars.labelPajak.trim() === "") {
        setVar("labelPajak", "PPN");
      }
      if (!newVars.nominalPajak || newVars.nominalPajak.trim() === "") {
        setVar("nominalPajak", "17.342.342");
      }
      if (!newVars.labelTotalPembayaran || newVars.labelTotalPembayaran.trim() === "") {
        setVar("labelTotalPembayaran", "Total jumlah yang dibayarkan");
      }
      if (!newVars.terbilangTotal || newVars.terbilangTotal.trim() === "") {
        setVar("terbilangTotal", "Seratus lima puluh tujuh juta enam ratus lima puluh tujuh ribu enam ratus lima puluh delapan rupiah");
      }
      if (!newVars.nominalTotal || newVars.nominalTotal.trim() === "") {
        setVar("nominalTotal", "157.657.658");
      }
      const isBlankIsi =
        !newVars.isiSurat ||
        newVars.isiSurat.trim() === "" ||
        newVars.isiSurat === "<p></p>" ||
        newVars.isiSurat === "<p><br></p>" ||
        newVars.isiSurat.trim() === "<br>";
      if (isBlankIsi) {
        setVar("isiSurat", DEFAULT_ISI_SURAT_INVOICE);
      }
      const isBlankRekening =
        !newVars.informasiRekening ||
        newVars.informasiRekening.trim() === "" ||
        newVars.informasiRekening === "<p></p>" ||
        newVars.informasiRekening === "<p><br></p>" ||
        newVars.informasiRekening.trim() === "<br>";
      if (isBlankRekening) {
        setVar("informasiRekening", DEFAULT_INFORMASI_REKENING_INVOICE);
      }
      const isBlankRincian =
        !newVars.rincianPembayaran ||
        newVars.rincianPembayaran.trim() === "" ||
        newVars.rincianPembayaran === "<p></p>" ||
        newVars.rincianPembayaran === "<p><br></p>" ||
        newVars.rincianPembayaran.trim() === "<br>";
      if (isBlankRincian) {
        setVar("rincianPembayaran", DEFAULT_RINCIAN_PEMBAYARAN_INVOICE);
      }
    } else if (selectedTemplate === "U-0731-TAGIHAN-IURAN") {
      if (!newVars.jabatanKetua || newVars.jabatanKetua.trim() === "" || /^wakil\s+ketua,?$/i.test(newVars.jabatanKetua.trim())) {
        setVar("jabatanKetua", "Ketua,");
      }
      if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
        setVar("namaKetua", "K.H. M. CHOLIL NAFIS, LC., PH.D.");
      }
      if (!newVars.jabatanSekretaris || newVars.jabatanSekretaris.trim() === "" || /^wakil\s+sekretaris,?$/i.test(newVars.jabatanSekretaris.trim())) {
        setVar("jabatanSekretaris", "Sekretaris,");
      }
      if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "" || /anwar\s+abbas/i.test(newVars.namaSekretaris)) {
        setVar("namaSekretaris", "DR. H. AMIRSYAH TAMBUNAN, M.A.");
      }
      if (!newVars.tujuanSurat || newVars.tujuanSurat.trim() === "") {
        setVar("tujuanSurat", "Kepala Divisi Syariah\nPT BPD Kalimantan Timur dan Kalimantan Utara");
      }
      if (!newVars.tempatTujuan || newVars.tempatTujuan.trim() === "") {
        setVar("tempatTujuan", "TEMPAT");
      }
      if (!newVars.salamPembuka || newVars.salamPembuka.trim() === "") {
        setVar("salamPembuka", "Assalamu’alaikum Warahmatullah Wabarakatuh,");
      }
      if (!newVars.paragrafPembuka || newVars.paragrafPembuka.trim() === "") {
        setVar("paragrafPembuka", "Puji syukur ke hadirat Allah Subhanahu wa Ta’ala, teriring doa semoga Saudara dalam keadaan sehat wal afiat dan mendapat lindungan dari Allah SWT dalam menjalankan tugas sehari-hari.");
      }
      if (!newVars.namaLembaga || newVars.namaLembaga.trim() === "") {
        setVar("namaLembaga", "lembaga keuangan syariah yang Saudara pimpin");
      }
      if (!newVars.bulanLunasTerakhir || newVars.bulanLunasTerakhir.trim() === "") {
        setVar("bulanLunasTerakhir", "bulan Desember 2025");
      }
      if (!newVars.periodeTagihan || newVars.periodeTagihan.trim() === "") {
        setVar("periodeTagihan", "bulan Januari sd Desember 2026 (12 bulan)");
      }
      if (!newVars.perhitunganTagihan || newVars.perhitunganTagihan.trim() === "") {
        setVar("perhitunganTagihan", "12 x Rp 1.500.000 = Rp 18.000.000 (delapan belas juta rupiah)");
      }
      if (!newVars.instruksiPembayaran || newVars.instruksiPembayaran.trim() === "") {
        setVar("instruksiPembayaran", "No Virtual Account Dewan Syariah Nasional MUI di Bank Muamalat: 8550000000000028");
      }
      if (!newVars.kontakKonfirmasi || newVars.kontakKonfirmasi.trim() === "") {
        setVar("kontakKonfirmasi", "email: keuangan@dsnmui.or.id atau ke Hotline Keuangan DSN-MUI di 0811-9000-3456");
      }
      if (!newVars.paragrafPenutup || newVars.paragrafPenutup.trim() === "") {
        setVar("paragrafPenutup", "Demikianlah, atas perhatian dan kerjasama Saudara, kami ucapkan terima kasih.");
      }
      if (!newVars.salamPenutup || newVars.salamPenutup.trim() === "") {
        setVar("salamPenutup", "Wassalamu’alaikum Warahmatullah Wabarakatuh");
      }
    } else {
      if (selectedTemplateObj.variables?.some((v: any) => v.key === "jabatanKiri")) {
        if (!newVars.jabatanKiri || newVars.jabatanKiri.trim() === "") {
          setVar("jabatanKiri", "Ketua");
        }
      }
      if (selectedTemplateObj.variables?.some((v: any) => v.key === "jabatanKanan")) {
        if (!newVars.jabatanKanan || newVars.jabatanKanan.trim() === "") {
          setVar("jabatanKanan", "Sekretaris");
        }
      }
      if (selectedTemplateObj.variables?.some((v: any) => v.key === "namaKetua")) {
        if (!newVars.namaKetua || newVars.namaKetua.trim() === "") {
          setVar("namaKetua", "K.H. M. CHOLIL NAFIS, Lc., Ph.D.");
        }
      }
      if (selectedTemplateObj.variables?.some((v: any) => v.key === "namaSekretaris")) {
        if (!newVars.namaSekretaris || newVars.namaSekretaris.trim() === "") {
          setVar("namaSekretaris", "Dr. H. AMIRSYAH TAMBUNAN, M.A.");
        }
      }
    }

    if (selectedTemplateObj.variables?.some((v: any) => v.key === "lampiranDisplay")) {
      if (!newVars.lampiranDisplay) {
        setVar("lampiranDisplay", "none");
      }
    }

    // Generic fallback for any template variable with defaultValue
    if (selectedTemplateObj.variables) {
      for (const v of selectedTemplateObj.variables) {
        if (v.defaultValue && (!newVars[v.key] || newVars[v.key].trim() === "")) {
          setVar(v.key, v.defaultValue);
        }
      }
    }

    if (updated) {
      setTemplateVariables(newVars);
    }
  }, [
    selectedTemplateObj,
    generatedDocNumber,
    perihal,
    tujuanSurat,
    lampiran,
    tempatDibuat,
    tanggalMasehi,
    tanggalHijriah,
  ]);

  // Auto-select category based on template category and default subCategory for RS Certificate
  useEffect(() => {
    if (selectedTemplateObj && selectedTemplateObj.category && categories.length > 0) {
      const matchedCat = categories.find(
        (c: any) => c.name.toLowerCase() === selectedTemplateObj.category.toLowerCase()
      );
      if (matchedCat) {
        setCategoryId(matchedCat.id);
      }
    }
    if (selectedTemplate === "SERTIFIKAT-KS-RS") {
      setSubCategory("Rumah Sakit");
    }
  }, [selectedTemplateObj, categories, selectedTemplate]);

  // Auto-set default signers (Kiai Cholil and Buya Amirsyah) when SERTIFIKAT-KS-RS is selected
  useEffect(() => {
    if (selectedTemplate === "SERTIFIKAT-KS-RS" && users.length > 0) {
      const cholilUser = users.find((u: any) => (u.fullName || '').toLowerCase().includes('ph.d')) ||
                         users.find((u: any) => (u.fullName || '').toLowerCase().includes('cholil nafis')) ||
                         users.find((u: any) => (u.fullName || '').toLowerCase().includes('cholil'));
      const amirsyahUser = users.find((u: any) => (u.fullName || '').toLowerCase().includes('amirsyah'));
      if (cholilUser && amirsyahUser) {
        setPenandatanganList([
          { userId: cholilUser.id },
          { userId: amirsyahUser.id }
        ]);
      }
    }
  }, [selectedTemplate, users]);

  // Dynamic signer binding for KWITANSI-KEUANGAN
  // 1. Auto-select default signer (Hj. Trisna Ningsih Yuliati) from database users
  useEffect(() => {
    if (selectedTemplate === "KWITANSI-KEUANGAN" && users.length > 0) {
      const trisnaUser = users.find((u: any) => 
        (u.fullName || '').toLowerCase().includes('trisna') ||
        (u.fullName || '').toLowerCase().includes('yuliati')
      ) || users.find((u: any) => 
        (u.jobTitle || '').toLowerCase().includes('bendahara')
      );
      if (trisnaUser) {
        setPenandatanganList([{ userId: trisnaUser.id }]);
      }
    }
  }, [selectedTemplate, users]);

  // 2. Automatically sync namaPenandatangan and jabatanPenandatangan to the selected signer
  useEffect(() => {
    if (selectedTemplate === "KWITANSI-KEUANGAN" && penandatanganList.length > 0 && users.length > 0) {
      const selectedId = penandatanganList[0]?.userId;
      if (selectedId) {
        const u = users.find((user: any) => user.id === selectedId);
        if (u) {
          const rawJob = cleanJobTitle(u.jobTitle);
          const finalJob = rawJob 
            ? (rawJob.toLowerCase().includes('dsn') ? rawJob : `${rawJob} DSN-MUI`) 
            : "Bendahara DSN-MUI";
          setTemplateVariables((prev) => ({
            ...prev,
            namaPenandatangan: u.fullName || prev.namaPenandatangan || "",
            jabatanPenandatangan: finalJob,
          }));
        }
      }
    }
  }, [selectedTemplate, penandatanganList, users]);

  // Fetch hospital submissions when SERTIFIKAT-KS-RS is selected
  useEffect(() => {
    if (selectedTemplate === "SERTIFIKAT-KS-RS" && creationMode === "template") {
      setLoadingHospitalSubs(true);
      api.get("/documents/hospital-submissions")
        .then(res => {
          setHospitalSubmissions(res.data?.data || []);
        })
        .catch(err => console.error("Failed to load hospital submissions:", err))
        .finally(() => setLoadingHospitalSubs(false));
    }
  }, [selectedTemplate, creationMode]);

  // Handler for selecting hospital submission to auto-populate fields
  const handleSelectHospitalSubmission = (subId: string) => {
    setSelectedHospitalSubId(subId);
    if (!subId) return;
    const sub = hospitalSubmissions.find((s: any) => s.id === subId);
    if (!sub) return;

    const companyName = sub.company?.name || sub.title || "";
    const street = sub.company?.address || "";
    const districtCity = `${sub.company?.district ? 'Kec. ' + sub.company.district + ', ' : ''}${sub.company?.city || ''}${sub.company?.province ? ', ' + sub.company.province : ''}`.trim().replace(/^,\s*/, '');

    const hData = sub.hospitalData || {};
    const tipe = hData.hospitalType || hData.tipeRs || hData.kelasRs || "";
    const nameWithTipe = tipe && !companyName.includes(`(${tipe})`) ? `${companyName} (${tipe})` : companyName;

    setTemplateVariables(prev => ({
      ...prev,
      namaDanTipeRs: nameWithTipe,
      kelompok: prev.kelompok || "Rumah Sakit Syariah",
      alamatRsLine1: street || prev.alamatRsLine1 || "",
      alamatRsLine2: districtCity || prev.alamatRsLine2 || "",
      alamatRs: `${street}${districtCity ? ' ' + districtCity : ''}` || prev.alamatRs || "",
      produk: prev.produk || "Layanan dan Manajemen",
      tempatPenetapan: prev.tempatPenetapan || "Jakarta",
      namaKetua: prev.namaKetua || "K.H. M. CHOLIL NAFIS, Lc., Ph.D.",
      jabatanKiri: prev.jabatanKiri || "Ketua",
      namaSekretaris: prev.namaSekretaris || "Dr. H. AMIRSYAH TAMBUNAN, M.A.",
      jabatanKanan: prev.jabatanKanan || "Sekretaris",
    }));

    setTitle(`Sertifikat Kesesuaian Syariah - ${companyName}`);
    setPerihal(`Sertifikat Kesesuaian Syariah - ${companyName}`);
    setSubCategory("Rumah Sakit");
  };

  // Date Change Handler
  const handleDateChange = (val: string) => {
    setTanggalMasehi(val);
    setTanggalHijriah(getEstimatedHijriah(val));
  };

  // Editor Command Handler
  const handleEditorCommand = (command: string, value: string = "") => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand(command, false, value);
    }
  };

  // Submit Handlers
  const handleSubmitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Silakan pilih file dokumen terlebih dahulu");
      return;
    }

    const steps = getAllWorkflowSteps();
    const hasEmptyPemparaf = pemparafList.some(p => !p.userId);
    const hasEmptyApprover = approverList.some(a => !a.userId);
    const hasEmptyPenandatangan = penandatanganList.some(s => !s.userId);
    const hasNoPenandatangan = !penandatanganList.some(s => !!s.userId);

    if (hasEmptyPemparaf || hasEmptyApprover || hasEmptyPenandatangan || hasNoPenandatangan) {
      if (hasNoPenandatangan) {
        setError("Harap tentukan minimal 1 pejabat Penandatangan pada alur penandatanganan.");
      } else {
        setError("Harap pilih nama pada seluruh urutan alur penandatanganan atau hapus pilihan yang kosong.");
      }
      return;
    }

    setSubmitting(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("documentNumber", docNumber);
    formData.append("categoryId", categoryId);
    if (subCategory) {
      formData.append("subCategory", subCategory);
    }
    formData.append("classificationId", classificationId);
    formData.append("documentType", "OUTGOING");

    if (dokumenPendukung) {
      formData.append("dokumenPendukung", dokumenPendukung);
    }

    try {
      const docRes = await api.post("/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 100));
          setProgress(percentCompleted);
        },
      });

      const documentId = docRes.data.data.id;

      // Fallback: upload evidence file if not already created
      if (dokumenPendukung && (!docRes.data.data.evidenceFiles || docRes.data.data.evidenceFiles.length === 0)) {
        const evidenceFormData = new FormData();
        evidenceFormData.append("file", dokumenPendukung);
        try {
          await api.post(`/documents/${documentId}/evidence/files`, evidenceFormData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (evErr) {
          console.warn("Evidence file fallback upload:", evErr);
        }
      }

      // Submit Workflow Config
      await api.post("/workflow/submit", {
        documentId,
        stepConfig: steps.map((s, i) => ({ stepNumber: i + 1, userId: s.userId, role: s.role })),
      });

      setSuccess(true);
      setTimeout(() => {
        router.push("/surat-keluar");
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal mengunggah dokumen & alur penandatanganan");
    } finally {
      setSubmitting(false);
    }
  };

  // Validation state and helper functions
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const clearFieldError = (fieldName: string) => {
    if (formErrors[fieldName]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  const hasTabError = (tabId: string) => {
    if (tabId === "info") return !!(formErrors.generatedDocNumber || formErrors.selectedTemplate || formErrors.perihal || formErrors.categoryId || formErrors.subCategory || formErrors.classificationId);
    if (tabId === "detail") return !!(formErrors.tempatDibuat || formErrors.tanggalMasehi || formErrors.tanggalHijriah);
    if (tabId === "variables") return Object.keys(formErrors).some(k => k.startsWith("var_"));
    if (tabId === "signers") return !!formErrors.steps;
    return false;
  };

  const validateTemplateForm = (): boolean => {
    const errors: Record<string, string> = {};
    let firstInvalidTab: "info" | "detail" | "variables" | "signers" | null = null;

    if (!generatedDocNumber || !generatedDocNumber.trim()) {
      errors.generatedDocNumber = "Nomor surat wajib diisi";
      if (!firstInvalidTab) firstInvalidTab = "info";
    }
    if (!selectedTemplate) {
      errors.selectedTemplate = "Template surat wajib dipilih";
      if (!firstInvalidTab) firstInvalidTab = "info";
    }
    if (!perihal || !perihal.trim()) {
      errors.perihal = "Perihal surat wajib diisi";
      if (!firstInvalidTab) firstInvalidTab = "info";
    }
    if (!categoryId) {
      errors.categoryId = "Kategori surat wajib dipilih";
      if (!firstInvalidTab) firstInvalidTab = "info";
    } else {
      const selectedCatName = categories.find(c => c.id === categoryId)?.name;
      const subCats = selectedCatName ? CATEGORY_SUBCATEGORIES[selectedCatName] : undefined;
      if (subCats && subCats.length > 0 && !subCategory) {
        errors.subCategory = "Subkategori surat wajib dipilih";
        if (!firstInvalidTab) firstInvalidTab = "info";
      }
    }
    if (!classificationId) {
      errors.classificationId = "Klasifikasi surat wajib dipilih";
      if (!firstInvalidTab) firstInvalidTab = "info";
    }

    if (!tempatDibuat || !tempatDibuat.trim()) {
      errors.tempatDibuat = "Tempat dibuat surat wajib diisi";
      if (!firstInvalidTab) firstInvalidTab = "detail";
    }
    if (!tanggalMasehi) {
      errors.tanggalMasehi = "Tanggal (Masehi) wajib diisi";
      if (!firstInvalidTab) firstInvalidTab = "detail";
    }
    if (!tanggalHijriah || !tanggalHijriah.trim()) {
      errors.tanggalHijriah = "Tanggal (Hijriah) wajib diisi";
      if (!firstInvalidTab) firstInvalidTab = "detail";
    }

    if (!isEditorMode && selectedTemplateObj?.variables) {
      for (const v of selectedTemplateObj.variables) {
        if (
          v.required &&
          !["nomorSurat", "perihal", "lampiran", "tempatDibuat", "tanggalSurat", "tanggalMasehi", "tanggalHijriah", "showAgendaDetail", "lampiranDisplay", "namaPenandatangan", "jabatanPenandatangan"].includes(v.key)
        ) {
          if (v.key === "agendaDetail" && templateVariables.showAgendaDetail !== "block") {
            continue;
          }
          if (v.key === "lampiranKonten" && templateVariables.lampiranDisplay !== "block") {
            continue;
          }
          const val = templateVariables[v.key];
          const textContent = typeof val === "string" ? val.replace(/<[^>]*>/g, "").trim() : "";
          if (!val || (!val.trim() && !textContent)) {
            errors[`var_${v.key}`] = `${v.label} wajib diisi`;
            if (!firstInvalidTab) firstInvalidTab = "variables";
          }
        }
      }
    }

    const hasEmptyPemparaf = pemparafList.some(p => !p.userId);
    const hasEmptyApprover = approverList.some(a => !a.userId);
    const hasEmptyPenandatangan = penandatanganList.some(s => !s.userId);
    const hasNoPenandatangan = !penandatanganList.some(s => !!s.userId);

    if (hasEmptyPemparaf || hasEmptyApprover || hasEmptyPenandatangan || hasNoPenandatangan) {
      if (hasNoPenandatangan) {
        errors.steps = "Harap tentukan minimal 1 pejabat Penandatangan.";
      } else {
        errors.steps = "Harap pilih nama pada seluruh urutan alur penandatanganan atau hapus pilihan yang kosong.";
      }
      if (!firstInvalidTab) firstInvalidTab = "signers";
    }

    setFormErrors(errors);

    if (firstInvalidTab) {
      setActiveTab(firstInvalidTab);
      const tabNames: Record<string, string> = {
        info: "Informasi Utama",
        detail: "Detail & Lampiran",
        variables: "Variabel Konten",
        signers: "Alur Penandatangan"
      };
      setError(`Mohon lengkapi seluruh kolom wajib (*) yang belum diisi pada tab "${tabNames[firstInvalidTab]}".`);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return false;
    }

    return true;
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateTemplateForm()) {
      return;
    }

    setSubmitting(true);
    setError("");

    const steps = getAllWorkflowSteps();
    let finalHtml = "";
    const templateTitle = selectedTemplateObj ? selectedTemplateObj.name : "Surat Keluar";

    if (isEditorMode) {
      // 1. EDITOR MODE: Generate Full HTML content using legacy layout
      const bodyHtml = editorRef.current?.innerHTML || "";
      // Only Penandatangan should be rendered in the document signature block
      // On SK-UNIVERSAL: Pak Abdul Wasik is Kepala Sekretariat / Approver, not a signatory on the official letter
      const signersOnly = penandatanganList
        .filter(s => s.userId)
        .filter(step => {
          if (selectedTemplate === "SK-UNIVERSAL" || selectedTemplate === "universal") {
            const u = users.find(user => user.id === step.userId);
            const isWasik = (u?.fullName || "").toLowerCase().includes("wasik") ||
                            (u?.jobTitle || "").toLowerCase().includes("kepala sekretariat");
            return !isWasik;
          }
          return true;
        });
      const resolvedSteps: DocumentSignerItem[] = signersOnly.map((step, idx) => {
        const u = users.find(user => user.id === step.userId);
        return {
          name: u ? u.fullName : `Penandatangan ${idx + 1}`,
          title: u ? cleanJobTitle(u.jobTitle) || u.role?.name || "Pejabat Organisasi" : ""
        };
      });

      const signatureHtml = buildSignaturesHtml(resolvedSteps);

      const metadataStr = JSON.stringify({
        selectedTemplate,
        tempatDibuat,
        tanggalMasehi,
        tanggalHijriah,
        perihal,
        lampiran,
        tujuanSurat,
        tempatTujuan,
        catatan,
        steps,
        pemparafList,
        approverList,
        penandatanganList,
        bodyHtml,
        categoryId,
        classificationId,
        documentNumber: generatedDocNumber,
        useTilakaSign
      }).replace(/<\/script>/g, '<\\/script>');

      finalHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${perihal}</title>
          <script id="template-metadata" type="application/json">
            ${metadataStr}
          </script>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 10mm 15mm 10mm;
            }
            body {
              font-family: Arial, sans-serif;
              color: #111827;
              line-height: 1.35;
              font-size: 10.5pt;
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            .letter-body-wrapper {
              margin-left: 15mm;
              margin-right: 10mm;
            }
            .letter-body-custom {
              font-size: 10.5pt;
              line-height: 1.35;
              color: #111827;
              text-align: justify;
            }
            .letter-body-custom ol {
              list-style-type: decimal;
              margin: 4px 0 6px 0;
              padding-left: 24px;
            }
            .letter-body-custom ol[type="a"], .letter-body-custom ol[style*="lower-alpha"] {
              list-style-type: lower-alpha;
            }
            .letter-body-custom ol[type="A"], .letter-body-custom ol[style*="upper-alpha"] {
              list-style-type: upper-alpha;
            }
            .letter-body-custom ol[type="i"], .letter-body-custom ol[style*="lower-roman"] {
              list-style-type: lower-roman;
            }
            .letter-body-custom ol[type="I"], .letter-body-custom ol[style*="upper-roman"] {
              list-style-type: upper-roman;
            }
            .letter-body-custom ul {
              list-style-type: disc;
              margin: 4px 0 6px 0;
              padding-left: 24px;
            }
            .letter-body-custom ul[style*="square"] {
              list-style-type: square;
            }
            .letter-body-custom ul[style*="circle"] {
              list-style-type: circle;
            }
            .letter-body-custom li {
              margin-bottom: 2px;
              line-height: 1.35;
              text-align: justify;
            }
            .letter-body-custom p {
              margin-top: 0;
              margin-bottom: 6px;
              line-height: 1.35;
            }
            .letter-body-custom table {
              width: 100%;
              border-collapse: collapse;
              margin: 8px 0;
            }
            .letter-body-custom td, .letter-body-custom th {
              border: 1px solid #cbd5e1;
              padding: 4px 8px;
            }${isUniversalTemplate(selectedTemplate) ? UNIVERSAL_LIST_CSS : ""}
            table {
              border-collapse: collapse;
            }
            .kop-surat-img {
              width: 100%;
              max-width: 100%;
              height: auto;
              display: block;
              margin: 0 auto;
            }
          </style>
        </head>
        <body>
          <div style="font-family: Arial, sans-serif; font-size: 10.5pt; color: #111827; line-height: 1.25; width: 100%; max-width: 100%; margin: 0; padding: 0;">
            \${HEADER_HTML}

            <div class="letter-body-wrapper" style="margin-left: 15mm; margin-right: 10mm;">
              <!-- TANGGAL SURAT -->
              <div style="text-align: right; margin-bottom: 12px; margin-right: 15px;">
                <table style="display: inline-table; margin-left: auto; border-collapse: separate; border-spacing: 0; text-align: left; font-size: 10.5pt;">
                  <tr>
                    <td style="padding: 0; white-space: nowrap; vertical-align: bottom; line-height: 1.05;">${tempatDibuat},&nbsp;</td>
                    <td style="padding: 0; text-align: right; white-space: nowrap; vertical-align: bottom;">
                      <span style="border-bottom: 1.5px solid #000; display: inline-block; padding-bottom: 0px; line-height: 1.05; white-space: nowrap;">${tanggalHijriah}</span>
                    </td>
                  </tr>
                  <tr>
                    <td></td>
                    <td style="padding: 2px 0 0 0; text-align: right; white-space: nowrap; line-height: 1.2;">${new Date(tanggalMasehi).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} M</td>
                  </tr>
                </table>
              </div>

              <!-- META SECTION -->
              <table style="width: calc(100% - 15px); border-collapse: collapse; margin-bottom: 8px; font-size: 10.5pt; line-height: 1.25;">
                <tr><td style="width: 60px; vertical-align: top; padding: 2px 0;">Nomor</td><td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">${generatedDocNumber || '[Nomor Resmi]'}</td></tr>
                <tr><td style="vertical-align: top; padding: 2px 0;">Lamp.</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">${lampiran || '—'}</td></tr>
                <tr><td style="vertical-align: top; padding: 2px 0;">Hal</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">${perihal}</td></tr>
              </table>

              <!-- BODY CONTENT ALIGNED UNDER HAL -->
              <div style="margin-left: 75px; margin-right: 15px;">
                <!-- KEPADA YTH (HINGGA DI TEMPAT) -->
                <div style="margin-bottom: 14px; font-size: 10.5pt; line-height: 1.25;">
                  <div>Kepada Yth.</div>
                  <div style="white-space: pre-line; font-weight: bold; margin-bottom: 2px;">${tujuanSurat || 'Pimpinan / Anggota Organisasi'}</div>
                  <div>di -</div>
                  <div style="margin-left: 20px; font-weight: bold;">${tempatTujuan || 'Tempat'}</div>
                </div>

                <!-- ISI SURAT KUSTOM 100% -->
                <div class="letter-body-custom${isUniversalTemplate(selectedTemplate) ? ` ${UNIVERSAL_LIST_CLASS}` : ""}" style="font-size: 10.5pt; line-height: 1.35; color: #111827; min-height: 200px;">
                  ${bodyHtml}
                </div>

                ${signatureHtml}

                \${FOOTER_HTML}
              </div>
            </div>
          </div>
        </body>
        </html>
      `;
    } else {
      // 2. VARIABLE MODE: Compile template HTML by replacing variables, and inject metadata Str
      if (!selectedTemplateObj) {
        setError("Template tidak valid");
        setSubmitting(false);
        return;
      }

      const metadataStr = JSON.stringify({
        selectedTemplate,
        tempatDibuat,
        tanggalMasehi,
        tanggalHijriah,
        perihal,
        lampiran,
        catatan,
        steps,
        bodyHtml: "",
        categoryId,
        subCategory,
        classificationId,
        documentNumber: generatedDocNumber,
        templateVariables,
        useTilakaSign
      }).replace(/<\/script>/g, '<\\/script>');

      const replacedHtml = selectedTemplateObj.htmlContent.replace(
        /\{\{(\w+)\}\}/g,
        (_: string, key: string) => {
          let val = templateVariables[key] || "";
          if (
            key === "pembukaSurat" ||
            key === "namaTim" ||
            key === "agendaDetail" ||
            key === "daftarUndangan" ||
            key === "daftarUndanganLampiran" ||
            key === "agendaRapatLampiran" ||
            key === "keteranganNarahubung" ||
            key === "keterangan" ||
            key === "deskripsiTransaksi" ||
            key === "isiSurat" ||
            key === "lampiranKonten" ||
            key === "rincianPembayaran" ||
            key === "informasiRekening" ||
            key.toLowerCase().includes("pembuka") ||
            key.toLowerCase().includes("lampiran") ||
            key.toLowerCase().includes("wysiwyg") ||
            key.toLowerCase().includes("isisurat")
          ) {
            if (key === "namaTim" && typeof val === "string") {
              val = normalizeTeamListToOrderedList(val);
            }
            const hasHtmlTags = /<\s*(?:p|div|table|tbody|tr|td|th|ul|ol|li|br|h[1-6]|span)\b[^>]*>/i.test(val);
            if (!hasHtmlTags) {
              val = val.replace(/\n/g, "<br>");
            } else {
              val = val.replace(/>\s*\r?\n\s*</g, "><");
            }
            // Strip any accidental <br> directly outside <td>/<th> (e.g. between <table>, <tbody>, <tr>)
            val = val.replace(/(<table\b[^>]*>[\s\S]*?<\/table>)/gi, (tbl: string) => {
              return tbl
                .replace(/(<table\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                .replace(/<br\s*\/?>\s*(<\/table>)/gi, "$1")
                .replace(/(<thead\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                .replace(/<br\s*\/?>\s*(<\/thead>)/gi, "$1")
                .replace(/(<tbody\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                .replace(/<br\s*\/?>\s*(<\/tbody>)/gi, "$1")
                .replace(/(<tfoot\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                .replace(/<br\s*\/?>\s*(<\/tfoot>)/gi, "$1")
                .replace(/(<tr\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                .replace(/<br\s*\/?>\s*(<\/tr>)/gi, "$1")
                .replace(/(<\/td>|<\/th>)\s*<br\s*\/?>\s*(<td\b|<th\b)/gi, "$1$2");
            });
          }
          return val;
        }
      );

      if (replacedHtml.includes("<head>")) {
        finalHtml = replacedHtml.replace(
          "<head>",
          `<head>\n  <script id="template-metadata" type="application/json">\n    ${metadataStr}\n  </script>`
        );
      } else {
        finalHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <script id="template-metadata" type="application/json">
              ${metadataStr}
            </script>
          </head>
          <body>
            ${replacedHtml}
          </body>
          </html>
        `;
      }
    }

    // Ensure all images (kop surat, bismillah, logo, wqa) are fully inlined as Base64 in finalHtml
    const FOOTER_HTML = `<table class="amanah-letter-footer" style="display: table; width: 100%; border-collapse: collapse; margin-top: 20px; page-break-inside: avoid; font-family: Arial, sans-serif;">
    <tr>
      <td style="vertical-align: middle; text-align: left; padding: 4px 10px 4px 0; font-size: 7.5pt; line-height: 1.25; font-style: italic; color: #1f2937; border-top: 1px solid #e5e7eb;">
        Dokumen ini telah ditandatangani secara elektronik oleh Sistem Digital Amanah dibawah otoritas Dewan Syariah Nasional-Majelis Ulama Indonesia. Untuk memastikan keaslian tanda tangan elektronik, silakan pindai QR-Code
      </td>
      <td style="vertical-align: middle; text-align: right; width: 32px; padding: 4px 0; border-top: 1px solid #e5e7eb;">
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: inline-block; vertical-align: middle;">
          <path d="M16 2L5 6.5V14.5C5 21.2 9.7 27.5 16 29.5C22.3 27.5 27 21.2 27 14.5V6.5L16 2Z" fill="#006633" stroke="#004D26" stroke-width="1.5" stroke-linejoin="round"/>
          <circle cx="16" cy="16" r="8.5" fill="#006633" stroke="#ffffff" stroke-width="1" stroke-dasharray="2 1.5"/>
          <path d="M12 16L14.8 18.8L20.5 13" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </td>
    </tr>
  </table>`;

    if (kopSuratBase64) {
      finalHtml = finalHtml.replace(/src=["'][^"']*kop-surat\.png["']/gi, `src="${kopSuratBase64}" class="kop-surat-img"`);
      finalHtml = finalHtml.replace(/(\\?\${HEADER_HTML}|\${HEADER_HTML})/g, `<div style="text-align: center; margin-bottom: 4px; margin-left: 0; margin-right: 0; padding-top: 0;">
    <img src="${kopSuratBase64}" alt="Kop Surat DSN-MUI" class="kop-surat-img" style="width: 100%; max-width: 100%; height: auto; display: block; margin: 0 auto;" />
  </div>
  <div style="text-align: center; margin-top: 8px; margin-bottom: 14px;">
    <img src="${bismillahBase64 || getAssetUrl('/images/bismillah.svg')}" alt="Bismillah" style="width: 260px; max-width: 45%; height: auto; max-height: 48px; object-fit: contain; filter: brightness(0); display: block; margin: 8px auto 14px auto;" />
  </div>`);
    }
    finalHtml = finalHtml.replace(/(\\?\${FOOTER_HTML}|\${FOOTER_HTML})/g, FOOTER_HTML);
    if (bismillahBase64) {
      finalHtml = finalHtml.replace(/src=["'][^"']*bismillah\.svg["']/gi, `src="${bismillahBase64}"`);
    }
    if (logoBase64) {
      finalHtml = finalHtml.replace(/src=["'][^"']*logo-dsn\.png["']/gi, `src="${logoBase64}"`);
    }
    if (wqaUkasBase64) {
      finalHtml = finalHtml.replace(/src=["'][^"']*wqa-ukas\.png["']/gi, `src="${wqaUkasBase64}"`);
    }

    // Auto-wrap body in letter-body-wrapper if not already present (bypassed for certificates and receipts)
    const isCertDoc = selectedTemplate === "SERTIFIKAT-KS-RS" || selectedTemplateObj?.code === "SERTIFIKAT-KS-RS" || (selectedTemplateObj?.htmlContent?.includes("certificate-sheet")) || (selectedTemplateObj?.htmlContent?.includes("cert-page"));
    const isKwitansiDoc = selectedTemplate === "KWITANSI-KEUANGAN" || selectedTemplateObj?.code === "KWITANSI-KEUANGAN" || (selectedTemplateObj?.htmlContent?.includes("kwitansi-card"));
    if (!isCertDoc && !isKwitansiDoc && !finalHtml.includes('letter-body-wrapper')) {
      const bismillahEndRegex = /(<img[^>]*(?:bismillah|Bismillah)[^>]*>[\s\S]*?<\/div>)/i;
      const bismillahMatch = bismillahEndRegex.exec(finalHtml);
      if (bismillahMatch) {
        const cutIndex = bismillahMatch.index + bismillahMatch[0].length;
        const headerPart = finalHtml.substring(0, cutIndex);
        const restPart = finalHtml.substring(cutIndex);
        if (/<\/body>/i.test(restPart)) {
          finalHtml = `${headerPart}\n<div class="letter-body-wrapper" style="margin-left: 15mm; margin-right: 10mm;">\n${restPart.replace(/<\/body>/i, '</div>\n</body>')}`;
        } else {
          finalHtml = `${headerPart}\n<div class="letter-body-wrapper" style="margin-left: 15mm; margin-right: 10mm;">\n${restPart}\n</div>`;
        }
      }
    }

    // Convert HTML string to File object
    const htmlFile = new File([finalHtml], `${selectedTemplateObj?.name || 'document'}_${perihal}.html`, {
      type: "text/html",
    });

    const formData = new FormData();
    formData.append("file", htmlFile);
    formData.append("title", perihal);
    formData.append("documentNumber", generatedDocNumber);
    formData.append("categoryId", categoryId);
    if (subCategory) {
      formData.append("subCategory", subCategory);
    }
    formData.append("classificationId", classificationId);
    formData.append("documentType", "OUTGOING");

    if (dokumenPendukung) {
      formData.append("dokumenPendukung", dokumenPendukung);
    }

    try {
      // 1. Create the Document
      const docRes = await api.post("/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const documentId = docRes.data.data.id;

      // Fallback: upload evidence file if not already created in initial creation
      if (dokumenPendukung && (!docRes.data.data.evidenceFiles || docRes.data.data.evidenceFiles.length === 0)) {
        const evidenceFormData = new FormData();
        evidenceFormData.append("file", dokumenPendukung);
        try {
          await api.post(`/documents/${documentId}/evidence/files`, evidenceFormData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (evErr) {
          console.warn("Evidence file fallback upload:", evErr);
        }
      }

      // 2. Submit the Workflow config
      await api.post("/workflow/submit", {
        documentId,
        stepConfig: steps.map((s, i) => ({ stepNumber: i + 1, userId: s.userId, role: s.role })),
      });

      setSuccess(true);
      setTimeout(() => {
        router.push("/surat-keluar");
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menyimpan dokumen & alur penandatanganan");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPrintPreview = () => {
    let html = "";
    if (isEditorMode) {
      const bodyHtml = editorRef.current?.innerHTML || "";
      const signersToBuild: DocumentSignerItem[] = penandatanganList.map((step, idx) => {
        const u = users.find(user => user.id === step.userId);
        if (u) {
          return {
            name: u.fullName,
            title: cleanJobTitle(u.jobTitle) || u.role?.name || "Pejabat Organisasi"
          };
        }
        return {
          name: `(Pilih Penandatangan ${idx + 1})`,
          title: `Penandatangan ${idx + 1}`
        };
      });

      const signatureHtml = buildSignaturesHtml(signersToBuild);

      html = `
        <div style="font-family: Arial, sans-serif; font-size: 10.5pt; line-height: 1.35; color: #111827;">
          <div style="margin-bottom: 8px;">
            <img src="${getAssetUrl("/images/kop-surat.png")}" alt="Kop Surat" style="width: 100%; height: auto; display: block;" />
          </div>
          <div style="text-align: center; margin: 8px 0 14px 0;">
            <img src="${bismillahBase64 || getAssetUrl("/images/bismillah.svg")}" alt="Bismillah" style="width: 260px; max-width: 45%; height: auto; max-height: 48px; object-fit: contain; filter: brightness(0); display: block; margin: 0 auto;" />
          </div>
          <div class="letter-body-wrapper" style="margin-left: 15mm; margin-right: 10mm;">
            <!-- TANGGAL SURAT -->
            <div style="text-align: right; margin-bottom: 12px; margin-right: 15px;">
              <table style="display: inline-table; margin-left: auto; border-collapse: separate; border-spacing: 0; text-align: left; font-size: 10.5pt;">
                <tr>
                  <td style="padding: 0; white-space: nowrap; vertical-align: bottom; line-height: 1.05;">${tempatDibuat},&nbsp;</td>
                  <td style="padding: 0; text-align: right; white-space: nowrap; vertical-align: bottom;">
                    <span style="border-bottom: 1.5px solid #000; display: inline-block; padding-bottom: 0px; line-height: 1.05; white-space: nowrap;">${tanggalHijriah}</span>
                  </td>
                </tr>
                <tr>
                  <td></td>
                  <td style="padding: 2px 0 0 0; text-align: right; white-space: nowrap; line-height: 1.2;">${new Date(tanggalMasehi).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} M</td>
                </tr>
              </table>
            </div>

            <!-- META SECTION -->
            <table style="width: calc(100% - 15px); border-collapse: collapse; margin-bottom: 8px; font-size: 10.5pt; line-height: 1.25;">
              <tr><td style="width: 60px; vertical-align: top; padding: 2px 0;">Nomor</td><td style="width: 15px; vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">${generatedDocNumber || '[Nomor Resmi]'}</td></tr>
              <tr><td style="vertical-align: top; padding: 2px 0;">Lamp.</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="padding: 2px 0;">${lampiran || '—'}</td></tr>
              <tr><td style="vertical-align: top; padding: 2px 0;">Hal</td><td style="vertical-align: top; padding: 2px 0;">:</td><td style="font-weight: bold; padding: 2px 0;">${perihal}</td></tr>
            </table>

            <!-- BODY CONTENT ALIGNED UNDER HAL -->
            <div style="margin-left: 75px; margin-right: 15px;">
              <!-- KEPADA YTH -->
              <div style="margin-bottom: 14px; font-size: 10.5pt; line-height: 1.25;">
                <div>Kepada Yth.</div>
                <div style="white-space: pre-line; font-weight: bold; margin-bottom: 2px;">${tujuanSurat || 'Pimpinan / Anggota Organisasi'}</div>
                <div>di -</div>
                <div style="margin-left: 20px; font-weight: bold;">${tempatTujuan || 'Tempat'}</div>
              </div>

              <!-- ISI SURAT -->${isUniversalTemplate(selectedTemplate) ? `<style>${UNIVERSAL_LIST_CSS}</style>` : ""}
              <div class="letter-body-custom${isUniversalTemplate(selectedTemplate) ? ` ${UNIVERSAL_LIST_CLASS}` : ""}" style="font-size: 10.5pt; line-height: 1.35; color: #111827; min-height: 200px; text-align: justify;">
                ${bodyHtml}
              </div>

              ${signatureHtml}
            </div>
          </div>
        </div>
      `;
    } else {
      if (!selectedTemplateObj) return;
      if (isCert) {
        html = selectedTemplateObj.htmlContent || "";
      } else if (isKwitansi) {
        let kwHtml = selectedTemplateObj.htmlContent || "";
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const kwBgUrl = origin + getAssetUrl('/images/kwitansi-bg.jpg');
        kwHtml = kwHtml
          .replace(/url\(['"]?[^'"]*kwitansi-bg\.jpg['"]?\)/gi, `url('${kwBgUrl}')`)
          .replace(/src=["'][^"']*kwitansi-bg\.jpg["']/gi, `src="${kwBgUrl}"`)
          .replace(/(\\?\${KWITANSI_BG}|\${KWITANSI_BG})/g, kwBgUrl);

        html = kwHtml.replace(
          /\{\{(\w+)\}\}/g,
          (_: string, key: string) => templateVariables[key] || ""
        );
      } else {
        html = (selectedTemplateObj.htmlContent || "").replace(
          /\{\{(\w+)\}\}/g,
          (_: string, key: string) => templateVariables[key] || ""
        );
      }
    }
    const attachmentHtml = generateAttachmentPagesHtml(attachmentPages);
    openPrintWindow(html, perihal || "Surat Keluar", attachmentHtml);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 px-4">
      {/* Back Button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-slate-500 hover:text-primary font-bold transition-colors group"
      >
        <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span>Kembali ke Daftar</span>
      </button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-3">
            <FilePlus size={28} className="text-primary flex-shrink-0" />
            <span>Buat Surat Keluar</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
            Pilih metode pembuatan dokumen persuratan di bawah ini.
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl flex items-center gap-1 shrink-0 self-start sm:self-auto border border-slate-200/50 dark:border-slate-700/50">
          <button
            onClick={() => {
              setCreationMode("upload");
              setError("");
            }}
            className={cn(
              "px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              creationMode === "upload"
                ? "bg-white dark:bg-slate-900 text-primary shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            )}
          >
            <Upload size={14} />
            <span>Unggah Dokumen</span>
          </button>
          <button
            onClick={() => {
              setCreationMode("template");
              setError("");
            }}
            className={cn(
              "px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              creationMode === "template"
                ? "bg-white dark:bg-slate-900 text-primary shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            )}
          >
            <FileCheck size={14} />
            <span>Buat dari Template</span>
          </button>
        </div>
      </div>

      {/* Global Errors / Success Feedbacks */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 flex items-start gap-3 text-red-600 dark:text-red-400 text-sm animate-in fade-in zoom-in duration-300">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 flex items-start gap-3 text-emerald-600 dark:text-emerald-400 text-sm animate-in fade-in zoom-in duration-300">
          <Check size={18} className="shrink-0 mt-0.5" />
          <span>Dokumen & alur berhasil diproses! Mengalihkan ke daftar surat...</span>
        </div>
      )}

      {loadingMeta ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Memuat Konfigurasi Organisasi...</p>
        </div>
      ) : (
        <>
          {/* MODE 1: UPLOAD FLOW */}
          {creationMode === "upload" && (
            <div className="max-w-6xl mx-auto animate-in fade-in duration-300">
              <form onSubmit={handleSubmitUpload} className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-800/80 shadow-md p-6 sm:p-8 space-y-6">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-4">
                  Detail Metadata & Pengunggahan Berkas
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Left Column: Metadata Inputs */}
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Category and Subcategory Wrapper */}
                      <div className="space-y-4 col-span-1">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Kategori</label>
                          <div className="relative">
                            <select
                              required
                              className="w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm appearance-none"
                              value={categoryId}
                              onChange={(e) => {
                                setCategoryId(e.target.value);
                                setSubCategory("");
                              }}
                            >
                              <option value="">Pilih Kategori</option>
                              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                            </select>
                            <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          </div>
                        </div>

                        {(() => {
                          const selectedCatName = categories.find(c => c.id === categoryId)?.name;
                          const subCats = selectedCatName ? CATEGORY_SUBCATEGORIES[selectedCatName] : undefined;
                          if (!subCats || subCats.length === 0) return null;
                          
                          return (
                            <div className="space-y-2 animate-in fade-in duration-300">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                Subkategori <span className="text-red-500 font-bold ml-0.5">*</span>
                              </label>
                              <div className="relative">
                                <select
                                  required
                                  className="w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm appearance-none"
                                  value={subCategory}
                                  onChange={(e) => setSubCategory(e.target.value)}
                                >
                                  <option value="">Pilih Subkategori</option>
                                  {subCats.map((sub, idx) => (
                                    <option key={idx} value={sub}>{sub}</option>
                                  ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Classification */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between ml-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Klasifikasi</label>
                          <button
                            type="button"
                            onClick={() => setShowClassificationModal(true)}
                            className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus size={12} />
                            <span>Kelola Klasifikasi</span>
                          </button>
                        </div>
                        <div className="relative">
                          <select
                            required
                            className="w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm appearance-none"
                            value={classificationId}
                            onChange={(e) => setClassificationId(e.target.value)}
                          >
                            <option value="">Pilih Klasifikasi</option>
                            {classifications.map(cls => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
                          </select>
                          <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Title */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Judul Dokumen</label>
                      <div className="relative group">
                        <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={18} />
                        <input
                          type="text"
                          required
                          placeholder="Judul Dokumen"
                          className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Document Number */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nomor Dokumen (Opsional)</label>
                      <input
                        type="text"
                        placeholder="Contoh: 001/DSN-MUI/IV/2026"
                        className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Right Column: File Upload Dropzone */}
                  <div className="flex flex-col justify-between">
                    <div className="space-y-2 flex-1 flex flex-col">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">File Dokumen (PDF/DOCX)</label>
                      <div className={cn(
                        "border-2 border-dashed rounded-[24px] p-6 flex flex-col items-center justify-center transition-all cursor-pointer relative flex-1 min-h-[220px]",
                        file ? "border-primary/50 bg-primary/5" : "border-slate-200 dark:border-slate-800 hover:border-primary/30"
                      )}>
                        <input
                          type="file"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setFile(e.target.files[0]);
                            }
                          }}
                        />
                        {file ? (
                          <div className="flex flex-col items-center animate-in zoom-in duration-300">
                            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-primary shadow-sm mb-4">
                              <Check size={32} />
                            </div>
                            <p className="text-sm font-bold text-slate-800 dark:text-white mb-1">{file.name}</p>
                            <p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            <button
                              type="button"
                              onClick={() => setFile(null)}
                              className="mt-4 text-xs font-bold text-yellow-500 hover:underline"
                            >
                              Ganti File
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center text-center">
                            <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
                              <Upload size={32} />
                            </div>
                            <p className="text-sm font-bold text-slate-800 dark:text-white mb-1">Pilih atau Seret File ke Sini</p>
                            <p className="text-xs text-slate-400">PDF, DOC, DOCX maksimal 100MB</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section Alur Penandatanganan & Persetujuan Surat */}
                <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <UserCheck size={14} className="text-primary" />
                      Alur Penandatanganan & Persetujuan Surat <span className="text-red-500 font-bold ml-0.5">*</span>
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Tentukan daftar Pemparaf, Approver, dan Penandatangan secara berurutan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* 1. PEMPARAF */}
                    <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-[11px]">
                            1
                          </div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Pemparaf</h5>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddPemparaf}
                          className="text-[11px] font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                        >
                          <Plus size={12} />
                          <span>Tambah</span>
                        </button>
                      </div>

                      {pemparafList.length === 0 ? (
                        <p className="text-[10px] italic text-slate-400 text-center py-3 border border-dashed border-slate-200/80 dark:border-slate-800 rounded-xl">
                          Belum ada pemparaf
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {pemparafList.map((item, idx) => (
                            <div key={idx} className="flex gap-1.5 items-center">
                              <select
                                value={item.userId}
                                onChange={(e) => handlePemparafChange(idx, e.target.value)}
                                className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-xs appearance-none"
                              >
                                <option value="">— Pilih Pemparaf —</option>
                                {users.map((u) => (
                                  <option key={u.id} value={u.id}>
                                    {u.fullName}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRemovePemparaf(idx)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 2. APPROVER */}
                    <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-[11px]">
                            2
                          </div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Approver</h5>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddApprover}
                          className="text-[11px] font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                        >
                          <Plus size={12} />
                          <span>Tambah</span>
                        </button>
                      </div>

                      {approverList.length === 0 ? (
                        <p className="text-[10px] italic text-slate-400 text-center py-3 border border-dashed border-slate-200/80 dark:border-slate-800 rounded-xl">
                          Belum ada approver
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {approverList.map((item, idx) => (
                            <div key={idx} className="flex gap-1.5 items-center">
                              <select
                                value={item.userId}
                                onChange={(e) => handleApproverChange(idx, e.target.value)}
                                className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-xs appearance-none"
                              >
                                <option value="">— Pilih Approver —</option>
                                {users.map((u) => (
                                  <option key={u.id} value={u.id}>
                                    {u.fullName}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRemoveApprover(idx)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* METODE TANDA TANGAN: TILAKA / QR DSN-MUI */}
                    <TilakaSignToggle value={useTilakaSign} onChange={setUseTilakaSign} compact />

                    {/* 3. PENANDATANGAN */}
                    <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-[11px]">
                            3
                          </div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              Penandatangan <span className="text-red-500 font-bold ml-0.5">*</span>
                            </h5>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddPenandatangan}
                          className="text-[11px] font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                        >
                          <Plus size={12} />
                          <span>Tambah</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {penandatanganList.map((item, idx) => (
                          <div key={idx} className="flex gap-1.5 items-center">
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[10px] font-mono text-slate-400 w-4 text-center">#{idx + 1}</span>
                              <span className={cn(
                                "text-[8px] font-bold px-1.5 py-0.5 rounded",
                                idx === 0
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              )}>
                                {idx === 0 ? "Kanan" : "Kiri"}
                              </span>
                            </div>
                            <select
                              required
                              value={item.userId}
                              onChange={(e) => handlePenandatanganChange(idx, e.target.value)}
                              className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-xs appearance-none"
                            >
                              <option value="">— Pilih Penandatangan —</option>
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.fullName} ({cleanJobTitle(u.jobTitle) || u.role?.name || 'Pejabat'})
                                </option>
                              ))}
                            </select>
                            {penandatanganList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemovePenandatangan(idx)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="submit"
                    disabled={submitting || success}
                    className="flex-1 gradient-primary text-white py-4 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>Mengunggah {progress}%</span>
                      </>
                    ) : (
                      <>
                        <Upload size={20} />
                        <span>Unggah Dokumen</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-8 py-4 text-slate-500 font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-slate-100 dark:border-slate-800"
                  >
                    Batal
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* MODE 2: INTERACTIVE TEMPLATE BUILDER */}
          {creationMode === "template" && (
            <div className="flex flex-col gap-6 animate-in fade-in duration-300">
              {/* TOP SECTION: A4 Live Letter Preview & Editor */}
              <div className="flex flex-col min-h-0 bg-slate-100 dark:bg-slate-800/40 p-4 sm:p-6 rounded-[32px] border border-slate-200/60 dark:border-slate-800/80 shadow-inner">
                <div className="flex flex-wrap items-center justify-between shrink-0 mb-3 px-2 gap-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    {isCert ? "Sertifikat Live Preview" : (isKwitansi ? "Kwitansi Live Preview" : "A4 Live Letter Preview & Editor")}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPrintPreview}
                      className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-600 hover:border-emerald-500/40 shadow-sm transition-all cursor-pointer"
                      title="Buka Mode Cetak / Pratinjau Print (Beserta Lampiran PDF)"
                    >
                      <Printer size={13} />
                      <span>Mode Print / Cetak</span>
                    </button>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 rounded-full uppercase tracking-tight flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      <span>{isCert ? "Real-time Binding (A4 Landscape)" : (isKwitansi ? "Real-time Binding (240mm x 106mm Landscape)" : "Real-time Binding (A4 Format)")}</span>
                    </span>
                  </div>
                </div>

                {/* Scrollable container with responsive height */}
                <div className={cn(
                  "overflow-y-auto custom-scrollbar p-2 sm:p-4 flex justify-center transition-all",
                  isCert ? "h-[580px] sm:h-[680px] lg:h-[760px]" : (isKwitansi ? "h-[460px] sm:h-[500px]" : "h-[450px]")
                )}>
                  <div className={cn(
                    "w-full transition-all",
                    isCert ? "max-w-[1240px]" : (isKwitansi ? "max-w-[1000px]" : "max-w-[950px]")
                  )}>
                    {isEditorMode ? (
                      <>
                        {/* Editor Formatting Controls with Universal WYSIWYG Toolbar */}
                        <div className="sticky top-20 z-20 mb-4 shadow-sm">
                          {isUniversalTemplate(selectedTemplate) && <style>{UNIVERSAL_LIST_CSS}</style>}
                          <UniversalLetterEditorToolbar
                            editorRef={editorRef}
                            onContentChange={() => {
                              // Trigger state update if needed
                            }}
                          />
                        </div>

                        {/* Physical A4 Visual Paper */}
                        <div className="bg-slate-100 dark:bg-slate-900/60 p-2 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center overflow-x-auto">
                          <div
                            className="bg-white text-slate-800 shadow-2xl rounded-sm min-h-[1050px] border border-slate-200/80 flex flex-col text-left relative w-[794px] max-w-full"
                            style={{
                              fontSize: "10.5pt",
                              fontFamily: "Arial, sans-serif",
                              lineHeight: "1.45",
                              padding: "10mm 10mm 20mm 10mm",
                              boxSizing: "border-box"
                            }}
                          >

                            {/* Kop Surat Header */}
                            <div className="mb-2">
                              <img
                                src={getAssetUrl("/images/kop-surat.png")}
                                alt="Kop Surat DSN-MUI"
                                className="w-full h-auto block"
                              />
                            </div>

                            {/* Bismillah Calligraphy */}
                            <div className="flex justify-center mb-4 mt-2">
                              <img 
                                src={bismillahBase64 || getAssetUrl("/images/bismillah.svg")} 
                                alt="Bismillah" 
                                style={{ 
                                  width: "260px", 
                                  maxWidth: "45%", 
                                  height: "auto", 
                                  maxHeight: "48px", 
                                  objectFit: "contain", 
                                  filter: "brightness(0)",
                                  display: "block",
                                  margin: "0 auto"
                                }} 
                              />
                            </div>

                          {/* Letter Body Wrapper to preserve 15mm left & 10mm right margins */}
                          <div style={{ marginLeft: "15mm", marginRight: "10mm" }}>
                            {/* Letter Title (hidden on SK-UNIVERSAL) */}
                            {selectedTemplate !== "SK-UNIVERSAL" && (
                              <div className="text-center font-extrabold underline uppercase tracking-wide text-slate-900 mb-6" style={{ fontSize: "12pt" }}>
                                {selectedTemplateObj?.name || "Surat Keluar"}
                              </div>
                            )}

                            {/* Letter Metadata Info block */}
                            <div className="flex justify-between items-start mb-6 text-slate-700" style={{ fontSize: "10.5pt" }}>
                              <table style={{ borderCollapse: "collapse", fontSize: "10.5pt", lineHeight: "1.25" }}>
                                <tbody>
                                  <tr>
                                    <td style={{ width: "60px", verticalAlign: "top", padding: "2px 0", fontWeight: "bold" }}>Nomor</td>
                                    <td style={{ width: "15px", verticalAlign: "top", padding: "2px 0" }}>:</td>
                                    <td style={{ padding: "2px 0" }} className={generatedDocNumber ? "font-medium text-slate-900" : "italic text-slate-400"}>
                                      {generatedDocNumber || "[Nomor Resmi akan di-generate]"}
                                    </td>
                                  </tr>
                                  <tr>
                                    <td style={{ verticalAlign: "top", padding: "2px 0", fontWeight: "bold" }}>Lamp.</td>
                                    <td style={{ verticalAlign: "top", padding: "2px 0" }}>:</td>
                                    <td style={{ padding: "2px 0" }}>{lampiran || "—"}</td>
                                  </tr>
                                  <tr>
                                    <td style={{ verticalAlign: "top", padding: "2px 0", fontWeight: "bold" }}>Hal</td>
                                    <td style={{ verticalAlign: "top", padding: "2px 0" }}>:</td>
                                    <td style={{ padding: "2px 0", fontWeight: "bold" }} className="text-slate-900">{perihal || "—"}</td>
                                  </tr>
                                </tbody>
                              </table>
                              <div className="text-right flex flex-col items-end">
                                <p>{tempatDibuat}, {new Date(tanggalMasehi).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} M</p>
                                <p className="font-mono text-[10px] text-slate-500">{tanggalHijriah || "— H"}</p>
                              </div>
                            </div>

                            {/* Content container aligned with colon of Hal (margin-left: 75px, margin-right: 15px) */}
                            <div style={{ marginLeft: "75px", marginRight: "15px" }}>
                              {/* Recipient Address */}
                              <div className="mb-4 text-slate-800" style={{ fontSize: "10.5pt", lineHeight: "1.25" }}>
                                <div>Kepada Yth.</div>
                                <div className="font-bold whitespace-pre-line my-1 text-slate-900">
                                  {tujuanSurat || "Pimpinan / Anggota Organisasi"}
                                </div>
                                <div>di -</div>
                                <div className="ml-5 font-bold text-slate-900">{tempatTujuan || "Tempat"}</div>
                              </div>

                              {/* Rich text Body editor */}
                              <div className="flex-1 text-slate-850">
                                <div
                                  ref={editorRef}
                                  contentEditable
                                  suppressContentEditableWarning
                                  onPaste={(e) => {
                                    e.preventDefault();
                                    const text = e.clipboardData.getData("text/plain");
                                    const html = e.clipboardData.getData("text/html");
                                    const sanitized = cleanPastedHtmlAndText(html, text);
                                    document.execCommand("insertHTML", false, sanitized);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey && isUniversalTemplate(selectedTemplate)) {
                                      keepParagraphIndentAfterList(editorRef.current);
                                    }
                                    if (e.key === "Tab") {
                                      e.preventDefault();
                                      if (e.shiftKey) {
                                        document.execCommand("outdent", false, undefined);
                                      } else {
                                        document.execCommand("indent", false, undefined);
                                      }
                                    }
                                  }}
                                  className={cn(isUniversalTemplate(selectedTemplate) && UNIVERSAL_LIST_CLASS, "universal-letter-editor-content outline-none min-h-[350px] border border-dashed border-slate-200 hover:border-primary/40 focus:border-primary/60 py-2 focus:ring-1 focus:ring-primary/20 rounded-xl px-3 transition-all")}
                                  style={{
                                    fontSize: "10.5pt",
                                    fontFamily: "Arial, sans-serif",
                                    lineHeight: "1.4",
                                    textAlign: "justify"
                                  }}
                                />
                              </div>

                              {/* Signature workflow names visual display matching official DSN-MUI standard */}
                              {(() => {
                                const signersForDisplay: DocumentSignerItem[] = penandatanganList
                                  .filter(s => {
                                    if (selectedTemplate === "SK-UNIVERSAL" || selectedTemplate === "universal") {
                                      const u = users.find(user => user.id === s.userId);
                                      const isWasik = (u?.fullName || "").toLowerCase().includes("wasik") ||
                                                      (u?.jobTitle || "").toLowerCase().includes("kepala sekretariat");
                                      return !isWasik;
                                    }
                                    return true;
                                  })
                                  .map((s, idx) => {
                                    const u = users.find(user => user.id === s.userId);
                                    if (u) {
                                      return {
                                        name: u.fullName,
                                        title: cleanJobTitle(u.jobTitle) || u.role?.name || "Pejabat Organisasi",
                                        isPlaceholder: false
                                      };
                                    }
                                    return {
                                      name: `(Pilih Penandatangan ${idx + 1})`,
                                      title: `Penandatangan ${idx + 1}`,
                                      isPlaceholder: true
                                    };
                                  });

                                return <UniversalSignaturesBlock signers={signersForDisplay} />;
                              })()}
                            </div>

                          </div>

                          </div>

                          {/* Visual Attachment Preview for Editor Mode */}
                          {loadingAttachmentPreview && (
                            <div className="mt-6 flex items-center justify-center gap-2 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-[794px] max-w-full text-xs font-bold text-slate-500 shadow-sm animate-pulse">
                              <Loader2 size={16} className="animate-spin text-primary" />
                              <span>Memuat pratinjau lampiran PDF...</span>
                            </div>
                          )}
                          {attachmentPages.map((att, aIdx) => (
                            <div key={aIdx} className="mt-8 space-y-4 w-full flex flex-col items-center">
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider bg-white dark:bg-slate-800 px-4 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm">
                                <FileText size={14} className="text-primary" />
                                <span>Lampiran: {att.name} ({att.images.length} Halaman)</span>
                              </div>
                              {att.images.map((imgUrl, pIdx) => (
                                <div key={pIdx} className="bg-white text-slate-800 shadow-2xl rounded-sm border border-slate-200/80 p-4 w-[794px] max-w-full box-border">
                                  <div className="text-[10px] font-bold text-slate-400 mb-2 pb-1 border-b border-dashed border-slate-200 flex justify-between">
                                    <span>HALAMAN LAMPIRAN {pIdx + 1}</span>
                                    <span>{att.name}</span>
                                  </div>
                                  <img src={imgUrl} alt={`Lampiran Halaman ${pIdx + 1}`} className="w-full h-auto block" />
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      /* iframe dynamic preview mode for DB templates */
                      <div className={cn(
                        "p-2 sm:p-4 rounded-2xl border flex justify-center items-center overflow-x-auto transition-all",
                        isCert
                          ? "bg-slate-200/80 dark:bg-slate-950/80 border-slate-300 dark:border-slate-800 shadow-inner min-h-[520px] sm:min-h-[620px] lg:min-h-[700px]"
                          : isKwitansi
                            ? "bg-slate-200/80 dark:bg-slate-950/80 border-slate-300 dark:border-slate-800 shadow-inner min-h-[440px]"
                            : "bg-slate-100 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800"
                      )}>
                        {(() => {
                          const renderDocHtml = () => {
                            if (!selectedTemplateObj) return "";
                            if (isKwitansi) {
                              let kwHtml = selectedTemplateObj.htmlContent || "";
                              const origin = typeof window !== 'undefined' ? window.location.origin : '';
                              const kwBgUrl = origin + getAssetUrl('/images/kwitansi-bg.jpg');

                              kwHtml = kwHtml
                                .replace(/url\(['"]?[^'"]*kwitansi-bg\.jpg['"]?\)/gi, `url('${kwBgUrl}')`)
                                .replace(/src=["'][^"']*kwitansi-bg\.jpg["']/gi, `src="${kwBgUrl}"`)
                                .replace(/(\\?\${KWITANSI_BG}|\${KWITANSI_BG})/g, kwBgUrl);

                              kwHtml = kwHtml.replace(
                                /\{\{(\w+)\}\}/g,
                                (_: string, key: string) => {
                                  let val = templateVariables[key];
                                  if (val !== undefined && val !== "") {
                                    return val;
                                  }
                                  return '<span style="background:#fef3c7;padding:0 2px;">{{' + key + '}}</span>';
                                }
                              );

                              const kwitansiFitInjection = `
<style>
  @media screen {
    html, body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background-color: transparent !important;
    }
    .kwitansi-card {
      background-color: #ffffff !important;
      margin: 0 auto !important;
      transform-origin: center center !important;
      box-shadow: 0 16px 40px -6px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(0, 0, 0, 0.08) !important;
      flex-shrink: 0 !important;
    }
  }
  @media print {
    html, body {
      width: 240mm !important;
      height: 106mm !important;
      overflow: hidden !important;
      display: block !important;
      background: transparent !important;
    }
    .kwitansi-card {
      transform: none !important;
      box-shadow: none !important;
    }
  }
</style>
<script>
  function autoFitKwitansi() {
    const card = document.querySelector('.kwitansi-card');
    if (!card) return;
    const cardW = 907.08;
    const cardH = 400.63;
    const padding = 20;
    const availW = Math.max(100, window.innerWidth - padding);
    const availH = Math.max(100, window.innerHeight - padding);
    const scale = Math.min(availW / cardW, availH / cardH);
    card.style.transform = 'scale(' + scale + ')';
    card.style.transformOrigin = 'center center';
  }
  window.addEventListener('resize', autoFitKwitansi);
  window.addEventListener('load', autoFitKwitansi);
  document.addEventListener('DOMContentLoaded', autoFitKwitansi);
  setTimeout(autoFitKwitansi, 30);
  setTimeout(autoFitKwitansi, 100);
  setTimeout(autoFitKwitansi, 300);
  setTimeout(autoFitKwitansi, 600);
</script>
`;

                              if (kwHtml.includes('</head>')) {
                                kwHtml = kwHtml.replace('</head>', `${kwitansiFitInjection}\n</head>`);
                              } else {
                                kwHtml = `${kwitansiFitInjection}\n${kwHtml}`;
                              }
                              return kwHtml;
                            }

                            if (isCert) {
                              let certHtml = selectedTemplateObj.htmlContent || "";
                              const origin = typeof window !== 'undefined' ? window.location.origin : '';
                              const bgUrl = certBgBase64 || (origin + getAssetUrl('/images/cert-ks-rs-bg.jpg'));
                              const bisUrl = bismillahCertBase64 || (origin + getAssetUrl('/images/bismillah-cert.png'));
                              const logUrl = logoCertBase64 || (origin + getAssetUrl('/images/logo-dsn-cert.png'));

                              certHtml = certHtml
                                .replace(/url\(['"]?[^'"]*cert-ks-rs-bg\.jpg['"]?\)/gi, `url('${bgUrl}')`)
                                .replace(/src=["'][^"']*cert-ks-rs-bg\.jpg["']/gi, `src="${bgUrl}"`)
                                .replace(/(\\?\${CERT_KS_RS_BG}|\${CERT_KS_RS_BG})/g, bgUrl)
                                .replace(/url\(['"]?[^'"]*bismillah-cert\.png['"]?\)/gi, `url('${bisUrl}')`)
                                .replace(/src=["'][^"']*bismillah-cert\.png["']/gi, `src="${bisUrl}"`)
                                .replace(/url\(['"]?[^'"]*logo-dsn-cert\.png['"]?\)/gi, `url('${logUrl}')`)
                                .replace(/src=["'][^"']*logo-dsn-cert\.png["']/gi, `src="${logUrl}"`)
                                .replace(/src=["'][^"']*stempel-dsn\.png["']/gi, '')
                                .replace(/(\\?\${STEMPEL_DSN}|\${STEMPEL_DSN})/g, '')
                                .replace(/<img[^>]*stempel-dsn[^>]*>/gi, '')
                                .replace(
                                  /\{\{(\w+)\}\}/g,
                                  (_: string, key: string) => {
                                    let val = templateVariables[key];
                                    if (val !== undefined && val !== "") {
                                      return val;
                                    }
                                    return '<span style="background:#fef3c7;padding:0 2px;">{{' + key + '}}</span>';
                                  }
                                );

                              const certFitInjection = `
<style>
  @media screen {
    html, body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background-color: transparent !important;
    }
    .cert-page {
      background-color: #ffffff !important;
      margin: 0 auto !important;
      transform-origin: center center !important;
      box-shadow: 0 16px 40px -6px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(0, 0, 0, 0.08) !important;
      flex-shrink: 0 !important;
    }
  }
  @media print {
    html, body {
      width: 297mm !important;
      height: 210mm !important;
      overflow: hidden !important;
      display: block !important;
      background: transparent !important;
    }
    .cert-page {
      transform: none !important;
      box-shadow: none !important;
    }
  }
</style>
<script>
  function autoFitCertificate() {
    const cert = document.querySelector('.cert-page');
    if (!cert) return;
    const certW = 1122.52;
    const certH = 793.70;
    const padding = 24;
    const availW = Math.max(100, window.innerWidth - padding);
    const availH = Math.max(100, window.innerHeight - padding);
    const scale = Math.min(availW / certW, availH / certH);
    cert.style.transform = 'scale(' + scale + ')';
    cert.style.transformOrigin = 'center center';
  }
  window.addEventListener('resize', autoFitCertificate);
  window.addEventListener('load', autoFitCertificate);
  document.addEventListener('DOMContentLoaded', autoFitCertificate);
  setTimeout(autoFitCertificate, 30);
  setTimeout(autoFitCertificate, 100);
  setTimeout(autoFitCertificate, 300);
  setTimeout(autoFitCertificate, 600);
</script>
`;

                              if (certHtml.includes('</head>')) {
                                certHtml = certHtml.replace('</head>', `${certFitInjection}\n</head>`);
                              } else {
                                certHtml = `${certFitInjection}\n${certHtml}`;
                              }

                              if (attachmentPages.length > 0) {
                                const attachmentHtml = generateAttachmentPagesHtml(attachmentPages);
                                const injection = `<style>${ATTACHMENT_CSS}</style>\n${attachmentHtml}\n`;
                                if (certHtml.includes('</body>')) {
                                  certHtml = certHtml.replace('</body>', `${injection}</body>`);
                                } else {
                                  certHtml = certHtml + injection;
                                }
                              }

                              return certHtml;
                            }

                            const attachmentHtml = generateAttachmentPagesHtml(attachmentPages);
                            const attachmentCss = `<style>${ATTACHMENT_CSS}</style>`;

                            return (
                              '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                              '<style>' +
                              '* { box-sizing: border-box; }' +
                              'html, body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: Arial, sans-serif; color: #111827; -webkit-font-smoothing: antialiased; }' +
                              'body { padding: 16px 8px; display: flex; flex-direction: column; align-items: center; min-height: 100vh; }' +
                              '.a4-page-sheet { width: 794px; max-width: 100%; min-height: 1123px; background: #ffffff; padding: 10mm 10mm 20mm 10mm; box-shadow: 0 4px 25px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04); border-radius: 3px; box-sizing: border-box; font-size: 10.5pt; line-height: 1.45; position: relative; }' +
                              '.letter-body-wrapper { margin-left: 15mm !important; margin-right: 10mm !important; }' +
                              '.kop-surat-img, img[alt*="Kop Surat"] { width: 100% !important; max-width: 100% !important; height: auto !important; display: block !important; margin: 0 auto 6px auto !important; }' +
                              'img[src*="bismillah"], img[alt*="Bismillah"], .bismillah-img { width: 260px !important; max-width: 45% !important; height: auto !important; max-height: 48px !important; display: block !important; margin: 8px auto 14px auto !important; object-fit: contain !important; filter: brightness(0) !important; }' +
                              'p, td, li, span { font-size: 10.5pt; line-height: 1.45; }' +
                              'ol { list-style-type: decimal !important; padding-left: 20px !important; margin: 2px 0 4px 0 !important; }' +
                              'ul { list-style-type: disc !important; padding-left: 20px !important; margin: 2px 0 4px 0 !important; }' +
                              'li { margin-bottom: 2px; }' +
                              'table { font-size: 10.5pt; }' +
                              'table td { vertical-align: top; }' +
                              '.page-break { page-break-before: always; margin-top: 30px; padding-top: 20px; border-top: 2px dashed #cbd5e1; position: relative; }' +
                              '.page-break::before { content: "📄 HALAMAN BERIKUTNYA (LAMPIRAN)"; display: block; text-align: center; font-size: 9pt; font-weight: bold; color: #64748b; margin-bottom: 20px; letter-spacing: 0.5px; }' +
                              '</style>' +
                              attachmentCss +
                              '</head><body><div class="a4-page-sheet">' +
                              (bismillahBase64
                                ? (selectedTemplateObj.htmlContent || '')
                                    .replace(/src=["'][^"']*bismillah\.svg["']/gi, 'src="' + bismillahBase64 + '"')
                                    .replace(/src=["']data:image\/svg\+xml;base64,[^"']*["']/gi, 'src="' + bismillahBase64 + '"')
                                : (selectedTemplateObj.htmlContent || '')
                              ).replace(
                                /\{\{(\w+)\}\}/g,
                                (_: string, key: string) => {
                                  let val = templateVariables[key];
                                  if (val !== undefined && val !== "") {
                                    if (key === "namaTim" && typeof val === "string") {
                                      val = normalizeTeamListToOrderedList(val);
                                    }
                                    if (typeof val === "string" && val.includes("<table")) {
                                      val = val.replace(/(<table\b[^>]*>[\s\S]*?<\/table>)/gi, (tbl: string) => {
                                        return tbl
                                          .replace(/(<table\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                                          .replace(/<br\s*\/?>\s*(<\/table>)/gi, "$1")
                                          .replace(/(<thead\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                                          .replace(/<br\s*\/?>\s*(<\/thead>)/gi, "$1")
                                          .replace(/(<tbody\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                                          .replace(/<br\s*\/?>\s*(<\/tbody>)/gi, "$1")
                                          .replace(/(<tfoot\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                                          .replace(/<br\s*\/?>\s*(<\/tfoot>)/gi, "$1")
                                          .replace(/(<tr\b[^>]*>)\s*<br\s*\/?>/gi, "$1")
                                          .replace(/<br\s*\/?>\s*(<\/tr>)/gi, "$1")
                                          .replace(/(<\/td>|<\/th>)\s*<br\s*\/?>\s*(<td\b|<th\b)/gi, "$1$2");
                                      });
                                    }
                                    return val;
                                  }
                                  return '<span style="background:#fef3c7;padding:0 2px;">{{' + key + '}}</span>';
                                }
                              ) +
                              '</div>' +
                              (attachmentHtml || '') +
                              '</body></html>'
                            );
                          };

                          return (
                            <iframe
                              srcDoc={withEmeteraiSlotFor(renderDocHtml(), useTilakaSign)}
                              className={cn(
                                "border-0 rounded-2xl bg-transparent transition-all",
                                isCert
                                  ? "w-full max-w-[1200px] h-[520px] sm:h-[620px] lg:h-[710px]"
                                  : isKwitansi
                                    ? "w-full max-w-[950px] h-[440px]"
                                    : "w-full min-h-[1150px]"
                              )}
                              title="preview"
                            />
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* BOTTOM SECTION: Form & Tabs */}
              <div>
                <form onSubmit={handleSaveTemplate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-md rounded-[28px] p-6 space-y-6">

                  <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Formulir Pembuatan Surat</h3>
                      <p className="text-xs text-slate-400 mt-1">Lengkapi data di bawah ini untuk mengisi surat di atas.</p>
                    </div>

                    {/* Tabs Navigation */}
                    <div className="flex border-b border-slate-200 dark:border-slate-800 gap-1 overflow-x-auto scrollbar-thin max-w-full">
                      {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        const hasErr = hasTabError(tab.id);
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id as any)}
                            className={cn(
                              "flex items-center gap-1.5 px-3.5 py-2.5 border-b-2 text-xs font-bold transition-all whitespace-nowrap relative",
                              isActive
                                ? "border-primary text-primary"
                                : hasErr
                                  ? "border-red-400 text-red-500"
                                  : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                            )}
                          >
                            <Icon size={14} />
                            <span>{tab.label}</span>
                            {hasErr && (
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-0.5" title="Ada isian wajib yang belum diisi" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tab Content Panel */}
                  <div className="min-h-[220px]">
                    {activeTab === "info" && (
                      <div className="space-y-4 animate-in fade-in duration-200">
                        {/* INTEGRASI PENGAMBILAN DATA RUMAH SAKIT DARI WEB PUBLIC */}
                        {selectedTemplate === "SERTIFIKAT-KS-RS" && (
                          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 mb-2 shadow-sm">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
                                <Building2 className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                                    Tarik Data dari Permohonan Rumah Sakit (Web Public)
                                  </h4>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-300">
                                    Sinkronisasi Otomatis
                                  </span>
                                </div>
                                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                                  Pilih permohonan rumah sakit yang diajukan di portal publik untuk mengisi nama dan profil rumah sakit secara otomatis.
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 items-center">
                              <div className="relative flex-1 w-full">
                                <select
                                  value={selectedHospitalSubId}
                                  onChange={(e) => handleSelectHospitalSubmission(e.target.value)}
                                  disabled={loadingHospitalSubs}
                                  className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all shadow-sm"
                                >
                                  <option value="">-- Pilih Pengajuan Rumah Sakit dari Web Public --</option>
                                  {hospitalSubmissions.map((sub: any) => (
                                    <option key={sub.id} value={sub.id}>
                                      {sub.company?.name || sub.title} ({sub.submissionNumber}) - {sub.company?.city || "RS"}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              {selectedHospitalSubId && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectHospitalSubmission("")}
                                  className="px-3 py-2 text-xs font-semibold text-emerald-800 hover:text-emerald-950 dark:text-emerald-300 underline shrink-0"
                                >
                                  Reset Pilihan
                                </button>
                              )}
                            </div>

                            {selectedHospitalSubId && (
                              <div className="mt-3 p-3 rounded-xl bg-emerald-100/60 dark:bg-emerald-900/30 border border-emerald-200/80 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>Data rumah sakit berhasil ditarik ke isian sertifikat. Anda tetap dapat menyesuaikan nomor SK atau rincian lainnya pada formulir di bawah ini.</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Row 1: Nomor Surat & Template selector */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1.5">
                              <Hash size={10} />
                              Nomor Surat <span className="text-red-500 font-bold ml-0.5">*</span>
                            </label>
                            <div className="relative group">
                              <input
                                type="text"
                                required
                                placeholder="Generate otomatis"
                                className={cn(
                                  "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm font-mono tracking-wide pr-12",
                                  formErrors.generatedDocNumber
                                    ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                    : "border-none focus:ring-primary/20"
                                )}
                                value={generatedDocNumber}
                                onChange={(e) => {
                                  setGeneratedDocNumber(e.target.value);
                                  clearFieldError("generatedDocNumber");
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fetchDocNumber(selectedTemplate)}
                                disabled={loadingDocNumber}
                                title="Generate ulang nomor"
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 transition-all disabled:opacity-50"
                              >
                                <RefreshCw size={14} className={loadingDocNumber ? 'animate-spin' : ''} />
                              </button>
                            </div>
                            {formErrors.generatedDocNumber ? (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.generatedDocNumber}
                              </p>
                            ) : (
                              <p className="text-[9px] text-slate-400 ml-1">Format: Nomor/Kode/DSN-MUI/Bulan/Tahun</p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                              Template Surat Keluar <span className="text-red-500 font-bold ml-0.5">*</span>
                            </label>
                            <div className="relative">
                              <select
                                className={cn(
                                  "w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm appearance-none font-bold text-primary",
                                  formErrors.selectedTemplate
                                    ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                    : "border-none focus:ring-primary/20"
                                )}
                                value={selectedTemplate}
                                onChange={(e) => {
                                  setSelectedTemplate(e.target.value);
                                  clearFieldError("selectedTemplate");
                                }}
                              >
                                <optgroup label="⭐ Template Universal (Rekomendasi - Kustom Bebas)">
                                  {dbTemplates.filter(t => t.code === "SK-UNIVERSAL").map(t => (
                                    <option key={t.id} value={t.code}>✨ {t.name}</option>
                                  ))}
                                </optgroup>
                                <optgroup label="Template Standar (Rich Text)">
                                  {dbTemplates.filter(t => t.code && t.code !== "SK-UNIVERSAL" && EDITOR_TEMPLATES.includes(t.code)).map(t => (
                                    <option key={t.id} value={t.code}>{t.name}</option>
                                  ))}
                                </optgroup>
                                <optgroup label="Template DSN-MUI (Isian)">
                                  {dbTemplates.filter(t => t.code && !EDITOR_TEMPLATES.includes(t.code)).map(t => (
                                    <option key={t.id} value={t.code}>{t.name}</option>
                                  ))}
                                </optgroup>
                              </select>
                              <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                            {formErrors.selectedTemplate && (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.selectedTemplate}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Row 2: Perihal */}
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                            Perihal <span className="text-red-500 font-bold ml-0.5">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Contoh: Undangan Rapat Koordinasi Program"
                            className={cn(
                              "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm",
                              formErrors.perihal
                                ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                : "border-none focus:ring-primary/20"
                            )}
                            value={perihal}
                            onChange={(e) => {
                              setPerihal(e.target.value);
                              clearFieldError("perihal");
                            }}
                          />
                          {formErrors.perihal && (
                            <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                              <AlertCircle size={10} />
                              {formErrors.perihal}
                            </p>
                          )}
                        </div>

                        {/* Row 3: Kategori & Klasifikasi */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Category and Subcategory Wrapper */}
                          <div className="space-y-4 col-span-1">
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                Kategori <span className="text-red-500 font-bold ml-0.5">*</span>
                              </label>
                              <div className="relative">
                                <select
                                  required
                                  className={cn(
                                    "w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm appearance-none",
                                    formErrors.categoryId
                                      ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                      : "border-none focus:ring-primary/20"
                                  )}
                                  value={categoryId}
                                  onChange={(e) => {
                                    setCategoryId(e.target.value);
                                    clearFieldError("categoryId");
                                    setSubCategory("");
                                    clearFieldError("subCategory");
                                  }}
                                >
                                  <option value="">Pilih Kategori</option>
                                  {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                                </select>
                                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                              </div>
                              {formErrors.categoryId && (
                                <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                  <AlertCircle size={10} />
                                  {formErrors.categoryId}
                                </p>
                              )}
                            </div>

                            {/* Subcategory */}
                            {(() => {
                              const selectedCatName = categories.find(c => c.id === categoryId)?.name;
                              const subCats = selectedCatName ? CATEGORY_SUBCATEGORIES[selectedCatName] : undefined;
                              if (!subCats || subCats.length === 0) return null;
                              
                              return (
                                <div className="space-y-2 animate-in fade-in duration-300">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                    Subkategori <span className="text-red-500 font-bold ml-0.5">*</span>
                                  </label>
                                  <div className="relative">
                                    <select
                                      required
                                      className={cn(
                                        "w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm appearance-none",
                                        formErrors.subCategory
                                          ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                          : "border-none focus:ring-primary/20"
                                      )}
                                      value={subCategory}
                                      onChange={(e) => {
                                        setSubCategory(e.target.value);
                                        clearFieldError("subCategory");
                                      }}
                                    >
                                      <option value="">Pilih Subkategori</option>
                                      {subCats.map((sub, idx) => (
                                        <option key={idx} value={sub}>{sub}</option>
                                      ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                  </div>
                                  {formErrors.subCategory && (
                                    <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                      <AlertCircle size={10} />
                                      {formErrors.subCategory}
                                    </p>
                                  )}
                                </div>
                              );
                            })()}
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between ml-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                Klasifikasi <span className="text-red-500 font-bold ml-0.5">*</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => setShowClassificationModal(true)}
                                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Plus size={12} />
                                <span>Kelola Klasifikasi</span>
                              </button>
                            </div>
                            <div className="relative">
                              <select
                                required
                                className={cn(
                                  "w-full pl-5 pr-10 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm appearance-none",
                                  formErrors.classificationId
                                    ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                    : "border-none focus:ring-primary/20"
                                )}
                                value={classificationId}
                                onChange={(e) => {
                                  setClassificationId(e.target.value);
                                  clearFieldError("classificationId");
                                }}
                              >
                                <option value="">Pilih Klasifikasi</option>
                                {classifications.map(cls => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
                              </select>
                              <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                            {formErrors.classificationId && (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.classificationId}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === "detail" && (
                      <div className="space-y-4 animate-in fade-in duration-200">
                        {/* Tujuan Surat (Kepada Yth & Tempat Tujuan) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                          <div className="sm:col-span-2 space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center justify-between">
                              <span>Tujuan Surat (Kepada Yth.) <span className="text-red-500 font-bold ml-0.5">*</span></span>
                              <span className="text-[9px] text-slate-400 font-normal lowercase">bisa lebih dari satu baris</span>
                            </label>
                            <textarea
                              rows={4}
                              required
                              placeholder={"1. Dewan Pengawas Syariah PT Bank Syariah Indonesia\n2. Direksi PT Bank Syariah Indonesia\n3. Divisi Kepatuhan Syariah"}
                              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-semibold text-slate-800 dark:text-slate-100 resize-y"
                              value={tujuanSurat}
                              onChange={(e) => setTujuanSurat(e.target.value)}
                            />
                            <p className="text-[9px] text-slate-400 ml-1">Nama pejabat / pimpinan instansi / lembaga penerima surat (tekan Enter untuk baris baru)</p>
                          </div>
                          <div className="space-y-2 flex flex-col justify-start">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">
                              Kota / Tempat Tujuan
                            </label>
                            <input
                              type="text"
                              placeholder="Tempat"
                              className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-semibold text-slate-800 dark:text-slate-100"
                              value={tempatTujuan}
                              onChange={(e) => setTempatTujuan(e.target.value)}
                            />
                            <p className="text-[9px] text-slate-400 ml-1">Tertulis setelah kata &quot;di -&quot; (misal: Tempat, Jakarta, dsb.)</p>
                          </div>
                        </div>
                        {/* Row 4: Tempat, Tgl Masehi, Tgl Hijriah */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                              Tempat Dibuat <span className="text-red-500 font-bold ml-0.5">*</span>
                            </label>
                            <div className="relative group">
                              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={16} />
                              <input
                                type="text"
                                required
                                placeholder="Contoh: Jakarta"
                                className={cn(
                                  "w-full pl-10 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm",
                                  formErrors.tempatDibuat
                                    ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                    : "border-none focus:ring-primary/20"
                                )}
                                value={tempatDibuat}
                                onChange={(e) => {
                                  setTempatDibuat(e.target.value);
                                  clearFieldError("tempatDibuat");
                                }}
                              />
                            </div>
                            {formErrors.tempatDibuat && (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.tempatDibuat}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                              Tanggal (Masehi) <span className="text-red-500 font-bold ml-0.5">*</span>
                            </label>
                            <input
                              type="date"
                              required
                              className={cn(
                                "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm",
                                formErrors.tanggalMasehi
                                  ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                  : "border-none focus:ring-primary/20"
                              )}
                              value={tanggalMasehi}
                              onChange={(e) => {
                                handleDateChange(e.target.value);
                                clearFieldError("tanggalMasehi");
                              }}
                            />
                            {formErrors.tanggalMasehi && (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.tanggalMasehi}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                              Tanggal (Hijriah) <span className="text-red-500 font-bold ml-0.5">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="19 Dzulhijjah 1447 H"
                              className={cn(
                                "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm font-mono",
                                formErrors.tanggalHijriah
                                  ? "border-2 border-red-500 focus:ring-red-200 dark:focus:ring-red-900/40"
                                  : "border-none focus:ring-primary/20"
                              )}
                              value={tanggalHijriah}
                              onChange={(e) => {
                                setTanggalHijriah(e.target.value);
                                clearFieldError("tanggalHijriah");
                              }}
                            />
                            {formErrors.tanggalHijriah && (
                              <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                <AlertCircle size={10} />
                                {formErrors.tanggalHijriah}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Row 5: Lampiran & Catatan & Dokumen Pendukung */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                Jumlah Lampiran <span className="text-slate-400 font-normal lowercase">(opsional)</span>
                              </label>
                              <input
                                type="text"
                                placeholder="Contoh: 1 Berkas / 2 Lembar"
                                className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                                value={lampiran}
                                onChange={(e) => setLampiran(e.target.value)}
                              />
                            </div>

                            <div className="space-y-2">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                                Catatan Dokumen <span className="text-slate-400 font-normal lowercase">(opsional)</span>
                              </label>
                              <textarea
                                placeholder="Catatan pendukung administrasi..."
                                className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm resize-none h-[80px]"
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                              Dokumen Pendukung <span className="text-slate-400 font-normal lowercase">(hanya PDF, upload opsional)</span>
                            </label>
                            <input
                              ref={evidenceFileInputRef}
                              type="file"
                              className="hidden"
                              accept=".pdf,application/pdf"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  const file = e.target.files[0];
                                  const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
                                  if (!isPdf) {
                                    alert('Dokumen pendukung wajib berupa berkas PDF. Format selain PDF tidak diperbolehkan.');
                                    e.target.value = '';
                                    return;
                                  }
                                  if (file.size > 10 * 1024 * 1024) {
                                    alert('Ukuran berkas PDF maksimal 10MB.');
                                    e.target.value = '';
                                    return;
                                  }
                                  setDokumenPendukung(file);
                                }
                              }}
                            />
                            {dokumenPendukung ? (
                              <div className="border border-primary/50 bg-primary/5 rounded-2xl p-4 flex flex-col items-center justify-center text-center animate-in zoom-in duration-200 min-h-[162px]">
                                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-1.5">
                                  <Check size={20} />
                                </div>
                                <p className="text-xs font-bold text-slate-800 dark:text-white max-w-[280px] truncate" title={dokumenPendukung.name}>
                                  {dokumenPendukung.name}
                                </p>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                  {(dokumenPendukung.size / 1024 / 1024).toFixed(2)} MB • Berkas PDF
                                  {loadingAttachmentPreview
                                    ? " (Memproses pratinjau...)"
                                    : attachmentPages[0]?.images.length
                                    ? ` (${attachmentPages[0].images.length} Halaman)`
                                    : ""}
                                </p>
                                <p className="text-[9px] text-emerald-600 font-semibold mt-0.5">
                                  ✓ Tampil di preview sistem & disertakan saat cetak/unduh
                                </p>
                                <div className="flex items-center gap-2 mt-3">
                                  <button
                                    type="button"
                                    onClick={() => evidenceFileInputRef.current?.click()}
                                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                                  >
                                    <RefreshCw size={12} />
                                    <span>Ganti File</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDokumenPendukung(null);
                                      setAttachmentPages([]);
                                      if (evidenceFileInputRef.current) {
                                        evidenceFileInputRef.current.value = "";
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-red-100 dark:bg-red-950/40 hover:bg-red-200 text-red-600 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                                  >
                                    <Trash2 size={12} />
                                    <span>Hapus File</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div
                                onClick={() => evidenceFileInputRef.current?.click()}
                                className="border border-dashed border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:bg-slate-50 dark:hover:bg-slate-850/50 rounded-2xl p-4 flex flex-col items-center justify-center text-center transition-all cursor-pointer min-h-[162px]"
                              >
                                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
                                  <Upload className="text-slate-400" size={18} />
                                </div>
                                <p className="text-xs font-bold text-slate-800 dark:text-white">Pilih Lampiran Pendukung (PDF)</p>
                                <p className="text-[10px] text-slate-400 mt-1">Hanya Berkas PDF (Maks 10MB)</p>
                                <p className="text-[9px] text-emerald-600 font-medium mt-0.5">Tampil langsung di pratinjau & disertakan saat cetak/unduh</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === "variables" && !isEditorMode && selectedTemplateObj?.variables && (
                      <div className="space-y-4 animate-in fade-in duration-200">
                        <div className="border-b border-slate-100 dark:border-slate-850 pb-2">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Isian Variabel Template</h4>
                          <p className="text-[10px] text-slate-400">Isi variabel khusus untuk konten template surat ini.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {selectedTemplateObj.variables
                            .filter((v: any) => {
                              if (["nomorSurat", "perihal", "lampiran", "tempatDibuat", "tanggalSurat", "tanggalMasehi", "tanggalHijriah", "showAgendaDetail", "lampiranDisplay", "namaPenandatangan", "jabatanPenandatangan"].includes(v.key)) {
                                return false;
                              }
                              if (selectedTemplate === "U-0000-WAWANCARA-DPS" && v.key === "tujuanSurat") {
                                return false;
                              }
                              if (v.key === "agendaDetail" && templateVariables.showAgendaDetail !== "block") {
                                return false;
                              }
                              return true;
                            })
                            .map((v: any) => {
                              const errKey = `var_${v.key}`;
                              const hasErr = !!formErrors[errKey];
                              const isRichText =
                                v.type === "wysiwyg" ||
                                v.key === "pembukaSurat" ||
                                v.key === "agendaDetail" ||
                                v.key === "daftarUndangan" ||
                                v.key === "daftarUndanganLampiran" ||
                                v.key === "agendaRapatLampiran" ||
                                v.key === "keteranganNarahubung" ||
                                v.key === "keterangan" ||
                                v.key === "deskripsiTransaksi" ||
                                v.key === "isiSurat" ||
                                v.key === "lampiranKonten" ||
                                v.key === "rincianPembayaran" ||
                                v.key === "informasiRekening" ||
                                v.key === "namaTim" ||
                                v.key === "keperluan" ||
                                v.key.toLowerCase().includes("pembuka") ||
                                v.key.toLowerCase().includes("lampiran") ||
                                v.key.toLowerCase().includes("wysiwyg") ||
                                v.key.toLowerCase().includes("isisurat");

                              return (
                                <div
                                  key={v.key}
                                  className={cn(
                                    "space-y-2",
                                    (v.key === "headerTtd" ||
                                      v.key === "daftarNamaPenugasan" ||
                                      v.key === "jabatan" ||
                                      v.key === "tempatKegiatan" ||
                                      v.key === "keperluan" ||
                                      v.key === "waktuTugas" ||
                                      v.key === "tembusanInvoice" ||
                                      v.key === "tujuanInvoice" ||
                                      v.key === "tujuanSurat" ||
                                      v.key === "terbilangTotal" ||
                                      v.key === "paragrafPembuka" ||
                                      v.key === "paragrafPenutup" ||
                                      v.key === "instruksiPembayaran" ||
                                      v.key === "kontakKonfirmasi" ||
                                      v.key === "catatanTambahan" ||
                                      isRichText) &&
                                      "md:col-span-2"
                                  )}
                                >
                                  {v.key === "agendaRapat" && (
                                    <div className="flex items-center gap-2 mb-1.5 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 md:col-span-2">
                                      <input
                                        type="checkbox"
                                        id="toggle-agenda-terlampir"
                                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                                        checked={templateVariables.showAgendaDetail === "block"}
                                        onChange={(e) => {
                                          const isChecked = e.target.checked;
                                          setTemplateVariables({
                                            ...templateVariables,
                                            agendaRapat: isChecked ? "Terlampir" : "",
                                            showAgendaDetail: isChecked ? "block" : "none",
                                            ...(isChecked ? {} : { agendaDetail: "" }),
                                          });
                                          // clear errors
                                          const newErrs = { ...formErrors };
                                          delete newErrs.var_agendaRapat;
                                          delete newErrs.var_agendaDetail;
                                          setFormErrors(newErrs);
                                        }}
                                      />
                                      <label htmlFor="toggle-agenda-terlampir" className="text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                        Agenda Rapat Terlampir (Detail Agenda di Halaman Ketiga)
                                      </label>
                                    </div>
                                  )}

                                  {v.key === "lampiranKonten" && (
                                    <div className="flex items-center gap-2 mb-1.5 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 md:col-span-2">
                                      <input
                                        type="checkbox"
                                        id="toggle-lampiran-konten"
                                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                                        checked={templateVariables.lampiranDisplay === "block"}
                                        onChange={(e) => {
                                          const isChecked = e.target.checked;
                                          setTemplateVariables({
                                            ...templateVariables,
                                            lampiranDisplay: isChecked ? "block" : "none",
                                          });
                                          if (isChecked && (!lampiran || lampiran === "-----" || lampiran === "—")) {
                                            setLampiran("1 (satu) berkas");
                                          } else if (!isChecked && lampiran === "1 (satu) berkas") {
                                            setLampiran("-----");
                                          }
                                        }}
                                      />
                                      <label htmlFor="toggle-lampiran-konten" className="text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                        Sertakan Halaman Lampiran (Halaman Berikutnya dengan Editor WYSIWYG)
                                      </label>
                                    </div>
                                  )}

                                  {v.key === "lampiranKonten" && templateVariables.lampiranDisplay !== "block" ? null : (
                                    <>
                                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">
                                        {v.label}
                                        {v.required && <span className="text-red-500 ml-0.5">*</span>}
                                      </label>

                                      {v.key === "waktuTugas" ? (
                                        <div className="space-y-2">
                                          <div className="grid grid-cols-2 gap-2">
                                            <div>
                                              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">Tanggal Mulai:</label>
                                              <input
                                                type="date"
                                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs outline-none border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20"
                                                value={templateVariables.waktuTugasMulai || "2026-08-12"}
                                                onChange={(e) => {
                                                  const mulai = e.target.value;
                                                  const selesai = templateVariables.waktuTugasSelesai || "2026-09-12";
                                                  const fmtMulai = mulai ? new Date(mulai + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
                                                  const fmtSelesai = selesai ? new Date(selesai + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
                                                  const formatted = fmtMulai && fmtSelesai ? `${fmtMulai} – ${fmtSelesai}` : fmtMulai || fmtSelesai;
                                                  setTemplateVariables({
                                                    ...templateVariables,
                                                    waktuTugasMulai: mulai,
                                                    waktuTugas: formatted,
                                                  });
                                                  clearFieldError(errKey);
                                                }}
                                              />
                                            </div>
                                            <div>
                                              <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">Tanggal Selesai:</label>
                                              <input
                                                type="date"
                                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs outline-none border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary/20"
                                                value={templateVariables.waktuTugasSelesai || "2026-09-12"}
                                                onChange={(e) => {
                                                  const selesai = e.target.value;
                                                  const mulai = templateVariables.waktuTugasMulai || "2026-08-12";
                                                  const fmtMulai = mulai ? new Date(mulai + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
                                                  const fmtSelesai = selesai ? new Date(selesai + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
                                                  const formatted = fmtMulai && fmtSelesai ? `${fmtMulai} – ${fmtSelesai}` : fmtMulai || fmtSelesai;
                                                  setTemplateVariables({
                                                    ...templateVariables,
                                                    waktuTugasSelesai: selesai,
                                                    waktuTugas: formatted,
                                                  });
                                                  clearFieldError(errKey);
                                                }}
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">Penyajian Format di Surat:</label>
                                            <input
                                              type="text"
                                              placeholder="12 Agustus 2026 – 12 September 2026"
                                              value={templateVariables.waktuTugas || ""}
                                              onChange={(e) => {
                                                setTemplateVariables({ ...templateVariables, waktuTugas: e.target.value });
                                                clearFieldError(errKey);
                                              }}
                                              className={cn(
                                                "w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs outline-none border transition-all font-medium",
                                                hasErr ? "border-red-500 focus:ring-red-200" : "border-slate-200 dark:border-slate-700 focus:ring-primary/20"
                                              )}
                                            />
                                          </div>
                                        </div>
                                      ) : isRichText ? (
                                        <SimpleRichEditor
                                          value={templateVariables[v.key] || ""}
                                          placeholder={v.placeholder || `Masukkan ${v.label}`}
                                          hasError={hasErr}
                                          minHeight={v.key === "pembukaSurat" ? 110 : undefined}
                                          onChange={(val) => {
                                            setTemplateVariables({ ...templateVariables, [v.key]: val });
                                            clearFieldError(errKey);
                                          }}
                                        />
                                      ) : v.type === "textarea" ? (
                                    <textarea
                                      required={v.required}
                                      placeholder={v.placeholder || `Masukkan ${v.label}`}
                                      className={cn(
                                        "w-full px-5 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm resize-none",
                                        v.key.toLowerCase().includes("lampiran") || v.key.toLowerCase().includes("undangan") || v.key.toLowerCase().includes("agenda") || v.key.toLowerCase().includes("nama") || v.key.toLowerCase().includes("jabatan") ? "h-[100px]" : "h-[80px]",
                                        hasErr ? "border-2 border-red-500 focus:ring-red-200" : "border-none focus:ring-primary/20"
                                      )}
                                      value={templateVariables[v.key] || ""}
                                      onChange={(e) => {
                                        setTemplateVariables({ ...templateVariables, [v.key]: e.target.value });
                                        clearFieldError(errKey);
                                      }}
                                    />
                                  ) : v.type === "date" ? (
                                    <input
                                      type="date"
                                      required={v.required}
                                      className={cn(
                                        "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm",
                                        hasErr ? "border-2 border-red-500 focus:ring-red-200" : "border-none focus:ring-primary/20"
                                      )}
                                      value={templateVariables[v.key] || ""}
                                      onChange={(e) => {
                                        const d = new Date(e.target.value);
                                        const formatted = !isNaN(d.getTime()) ? d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
                                        setTemplateVariables({ ...templateVariables, [v.key]: formatted });
                                        clearFieldError(errKey);
                                      }}
                                    />
                                  ) : (
                                    <input
                                      type="text"
                                      required={v.required}
                                      disabled={v.key === "agendaRapat" && templateVariables.showAgendaDetail === "block"}
                                      placeholder={v.placeholder || `Masukkan ${v.label}`}
                                      className={cn(
                                        "w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl outline-none focus:ring-2 transition-all text-sm",
                                        hasErr ? "border-2 border-red-500 focus:ring-red-200" : "border-none focus:ring-primary/20",
                                        v.key === "agendaRapat" && templateVariables.showAgendaDetail === "block" && "opacity-75 cursor-not-allowed bg-slate-100 dark:bg-slate-850"
                                      )}
                                      value={templateVariables[v.key] || ""}
                                      onChange={(e) => {
                                        setTemplateVariables({ ...templateVariables, [v.key]: e.target.value });
                                        clearFieldError(errKey);
                                      }}
                                    />
                                  )}
                                  {hasErr && (
                                    <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 mt-1">
                                      <AlertCircle size={10} />
                                      {formErrors[errKey]}
                                    </p>
                                  )}
                                    </>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {activeTab === "signers" && (
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="border-b border-slate-100 dark:border-slate-800 pb-2">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <UserCheck size={14} className="text-primary" />
                            Alur Penandatanganan & Persetujuan Surat <span className="text-red-500 font-bold ml-0.5">*</span>
                          </h4>
                          <p className="text-[10px] text-slate-400">
                            Tentukan daftar Pemparaf, Approver, dan Penandatangan secara berurutan.
                          </p>
                        </div>

                        {formErrors.steps && (
                          <p className="text-[10px] text-red-500 font-semibold ml-1 flex items-center gap-1 bg-red-50 dark:bg-red-950/30 p-2.5 rounded-xl border border-red-200 dark:border-red-900/50">
                            <AlertCircle size={12} />
                            {formErrors.steps}
                          </p>
                        )}

                        <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                          {/* 1. PEMPARAF */}
                          <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xs">
                                  1
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Pemparaf</h5>
                                  <p className="text-[10px] text-slate-400">Petugas / Pejabat yang membubuhkan paraf awal (opsional)</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleAddPemparaf}
                                className="text-xs font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                              >
                                <Plus size={13} />
                                <span>Tambah Pemparaf</span>
                              </button>
                            </div>

                            {pemparafList.length === 0 ? (
                              <p className="text-[11px] italic text-slate-400 text-center py-2 border border-dashed border-slate-200/80 dark:border-slate-800 rounded-xl">
                                Belum ada pemparaf ditambahkan
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {pemparafList.map((item, idx) => (
                                  <div key={idx} className="flex gap-2 items-center">
                                    <span className="text-[10px] font-mono text-slate-400 w-6 text-center">#{idx + 1}</span>
                                    <select
                                      value={item.userId}
                                      onChange={(e) => handlePemparafChange(idx, e.target.value)}
                                      className={cn(
                                        "flex-1 px-4 py-2.5 bg-white dark:bg-slate-800 rounded-xl outline-none focus:ring-2 text-xs appearance-none",
                                        !item.userId && formErrors.steps
                                          ? "border-2 border-red-500 focus:ring-red-200"
                                          : "border border-slate-200 dark:border-slate-700 focus:ring-primary/20"
                                      )}
                                    >
                                      <option value="">— Pilih Pemparaf —</option>
                                      {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                          {u.fullName} ({u.role?.name || cleanJobTitle(u.jobTitle) || 'Staff'})
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleRemovePemparaf(idx)}
                                      className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* 2. APPROVER */}
                          <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                                  2
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Approver</h5>
                                  <p className="text-[10px] text-slate-400">Pemeriksa / Penyelia yang mengesahkan draft (opsional)</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleAddApprover}
                                className="text-xs font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                              >
                                <Plus size={13} />
                                <span>Tambah Approver</span>
                              </button>
                            </div>

                            {approverList.length === 0 ? (
                              <p className="text-[11px] italic text-slate-400 text-center py-2 border border-dashed border-slate-200/80 dark:border-slate-800 rounded-xl">
                                Belum ada approver ditambahkan
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {approverList.map((item, idx) => (
                                  <div key={idx} className="flex gap-2 items-center">
                                    <span className="text-[10px] font-mono text-slate-400 w-6 text-center">#{idx + 1}</span>
                                    <select
                                      value={item.userId}
                                      onChange={(e) => handleApproverChange(idx, e.target.value)}
                                      className={cn(
                                        "flex-1 px-4 py-2.5 bg-white dark:bg-slate-800 rounded-xl outline-none focus:ring-2 text-xs appearance-none",
                                        !item.userId && formErrors.steps
                                          ? "border-2 border-red-500 focus:ring-red-200"
                                          : "border border-slate-200 dark:border-slate-700 focus:ring-primary/20"
                                      )}
                                    >
                                      <option value="">— Pilih Approver —</option>
                                      {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                          {u.fullName} ({u.role?.name || cleanJobTitle(u.jobTitle) || 'Pejabat'})
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveApprover(idx)}
                                      className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* METODE TANDA TANGAN: TILAKA / QR DSN-MUI */}
                          <TilakaSignToggle value={useTilakaSign} onChange={setUseTilakaSign} />

                          {/* 3. PENANDATANGAN */}
                          <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                                  3
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    Penandatangan <span className="text-red-500 font-bold ml-0.5">*</span>
                                  </h5>
                                  <p className="text-[10px] text-slate-400">
                                    Pejabat penandatangan (Urutan: #1 Sisi Kanan di bawah Header DSN-MUI, #2 dst. Sisi Kiri)
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleAddPenandatangan}
                                className="text-xs font-extrabold text-primary hover:underline flex items-center gap-1 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                              >
                                <Plus size={13} />
                                <span>Tambah Penandatangan</span>
                              </button>
                            </div>

                            <div className="space-y-2">
                              {penandatanganList.map((item, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-[10px] font-mono text-slate-400 w-5 text-center">#{idx + 1}</span>
                                    <span className={cn(
                                      "text-[9px] font-bold px-2 py-0.5 rounded-md",
                                      idx === 0
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                                    )}>
                                      {idx === 0 ? "Kanan (Utama)" : `Kiri (#${idx + 1})`}
                                    </span>
                                  </div>
                                  <select
                                    required
                                    value={item.userId}
                                    onChange={(e) => handlePenandatanganChange(idx, e.target.value)}
                                    className={cn(
                                      "flex-1 px-4 py-2.5 bg-white dark:bg-slate-800 rounded-xl outline-none focus:ring-2 text-xs appearance-none",
                                      !item.userId && formErrors.steps
                                        ? "border-2 border-red-500 focus:ring-red-200"
                                        : "border border-slate-200 dark:border-slate-700 focus:ring-primary/20"
                                    )}
                                  >
                                    <option value="">— Pilih Penandatangan —</option>
                                    {users.map((u) => (
                                      <option key={u.id} value={u.id}>
                                        {u.fullName} ({u.role?.name || cleanJobTitle(u.jobTitle) || 'Pejabat'})
                                      </option>
                                    ))}
                                  </select>
                                  {penandatanganList.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemovePenandatangan(idx)}
                                      className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                    <button
                      type="submit"
                      disabled={submitting || success}
                      className="flex-1 gradient-primary text-white py-4 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="animate-spin" size={18} />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <UserCheck size={18} />
                          <span>Simpan & Kirim</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.back()}
                      className="px-6 py-4 text-slate-500 font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all border border-slate-100 dark:border-slate-800"
                    >
                      Batal
                    </button>
                  </div>

                </form>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Kelola Klasifikasi Dokumen */}
      <ClassificationManagerModal
        isOpen={showClassificationModal}
        onClose={() => setShowClassificationModal(false)}
        onClassificationCreated={(newCls) => {
          setClassificationId(newCls.id);
          clearFieldError("classificationId");
        }}
        onClassificationsChanged={refreshClassifications}
      />
    </div>
  );
};

export default CreateDocumentPage;
