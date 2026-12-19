"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  PenTool,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Hourglass,
  XCircle,
  FileCheck2,
  Loader2,
  AlertCircle,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  ArrowLeftToLine,
  ArrowRightToLine,
  Percent,
} from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";

/* ── Tipe data dari GET /tilaka/monitoring ─────────────────────────── */
type StatusGroup = "SELESAI" | "MENUNGGU_OTENTIKASI" | "DIPROSES" | "GAGAL";
type Slot = "KIRI" | "KANAN" | "TANPA_SLOT";
type QrModel = "DSNMUI" | "TILAKA";

interface MonitoringItem {
  id: string;
  requestId: string;
  status: string;
  statusGroup: StatusGroup;
  slot: Slot;
  qrModel: QrModel;
  pageNumber: number | null;
  errorMessage: string | null;
  hasSignedPdf: boolean;
  createdAt: string;
  updatedAt: string;
  signer: { id: string; fullName: string | null; tilakaName: string };
  document: { id: string; title: string | null; documentNumber: string | null; status: string; documentType: string | null };
}

interface MonthlyRow { month: string; kiri: number; kanan: number; tanpaSlot: number; gagal: number }

interface MonitoringData {
  summary: {
    totalRequests: number;
    totalSigned: number;
    signedDocuments: number;
    successRate: number;
    byStatus: Record<StatusGroup, number>;
    doneBySlot: Record<Slot, number>;
    doneByModel: Record<QrModel, number>;
    monthly: MonthlyRow[];
    signers: { fullName: string | null; tilakaName: string; done: number; total: number }[];
  };
  items: MonitoringItem[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  lastSync: { at: string; by: string | null; result: unknown } | null;
  config: { enabled: boolean; qrModel: QrModel };
}

/* ── Warna seri (divalidasi: CVD ΔE 17.2; emas < 3:1 → angka selalu tampil sebagai teks) ── */
const SERIES = { KIRI: "#12805A", KANAN: "#C9A227" } as const;

const STATUS_META: Record<StatusGroup, { label: string; cls: string; icon: React.ElementType }> = {
  SELESAI: { label: "Selesai", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  MENUNGGU_OTENTIKASI: { label: "Menunggu otentikasi", cls: "bg-slate-50 text-slate-600 border-slate-200", icon: Clock },
  DIPROSES: { label: "Menunggu verifikasi", cls: "bg-amber-50 text-amber-700 border-amber-200", icon: Hourglass },
  GAGAL: { label: "Gagal", cls: "bg-red-50 text-red-700 border-red-200", icon: XCircle },
};

const SLOT_LABEL: Record<Slot, string> = { KIRI: "Kiri", KANAN: "Kanan", TANPA_SLOT: "Tanpa slot" };
const MODEL_LABEL: Record<QrModel, string> = { DSNMUI: "QR DSN-MUI", TILAKA: "QR Tilaka" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const fmtDateTime = (v: string) =>
  new Date(v).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtMonth = (m: string) => {
  const [y, mm] = m.split("-");
  return `${MONTHS[Number(mm) - 1]} ${y.slice(2)}`;
};
const nf = new Intl.NumberFormat("id-ID");

const apiMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

const inputCls =
  "px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-primary/50 text-sm shadow-sm";

/* ── Komponen kecil ────────────────────────────────────────────────── */
const StatTile = ({
  icon: Icon, label, value, hint, tone = "slate", swatch,
}: { icon: React.ElementType; label: string; value: string; hint?: string; tone?: "emerald" | "amber" | "red" | "slate"; swatch?: string }) => {
  const toneCls = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    slate: "bg-slate-100 text-slate-500",
  }[tone];
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
      <div className="flex items-center gap-2.5 mb-3">
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${toneCls}`}>
          <Icon size={16} />
        </span>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 leading-tight flex items-center gap-1.5">
          {swatch && <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: swatch }} />}
          {label}
        </span>
      </div>
      <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">{value}</div>
      {hint && <div className="text-[11px] text-slate-400 mt-1">{hint}</div>}
    </div>
  );
};

const MonthlyChart = ({ data }: { data: MonthlyRow[] }) => {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.kiri + d.kanan));
  const nice = max <= 4 ? 4 : Math.ceil(max / 4) * 4; // kelipatan 4 → tick bilangan bulat
  const ticks = [0, nice / 2, nice];
  const H = 180;

  return (
    <div>
      <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: SERIES.KIRI }} /> Slot kiri</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: SERIES.KANAN }} /> Slot kanan</span>
      </div>
      <div className="relative flex">
        {/* Sumbu Y */}
        <div className="relative w-8 shrink-0" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-2 text-[10px] text-slate-400 tabular-nums -translate-y-1/2" style={{ top: H - (t / nice) * H }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height: H }}>
          {ticks.map((t) => (
            <div key={t} className="absolute left-0 right-0 border-t border-slate-100 dark:border-slate-800" style={{ top: H - (t / nice) * H }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-3">
            {data.map((d, i) => {
              const kiriH = (d.kiri / nice) * H;
              const kananH = (d.kanan / nice) * H;
              return (
                <div
                  key={d.month}
                  className="relative flex-1 h-full flex flex-col justify-end items-center cursor-default"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  {hover === i && <div className="absolute inset-0 bg-slate-100/70 dark:bg-slate-800/50 rounded-md" />}
                  <div className="relative w-full max-w-[28px] flex flex-col justify-end" style={{ gap: d.kiri && d.kanan ? 2 : 0 }}>
                    {d.kanan > 0 && (
                      <div className="w-full rounded-t-[4px]" style={{ height: kananH, background: SERIES.KANAN }} />
                    )}
                    {d.kiri > 0 && (
                      <div
                        className={`w-full ${d.kanan > 0 ? "" : "rounded-t-[4px]"}`}
                        style={{ height: kiriH, background: SERIES.KIRI }}
                      />
                    )}
                  </div>
                  {hover === i && (
                    <div className="absolute z-10 bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[11px] rounded-lg px-3 py-2 shadow-lg whitespace-nowrap pointer-events-none">
                      <div className="font-bold mb-1">{fmtMonth(d.month)}</div>
                      <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: SERIES.KIRI }} /> Kiri: {d.kiri}</div>
                      <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: SERIES.KANAN }} /> Kanan: {d.kanan}</div>
                      {d.tanpaSlot > 0 && <div className="text-slate-300">Tanpa slot: {d.tanpaSlot}</div>}
                      {d.gagal > 0 && <div className="text-red-300">Gagal: {d.gagal}</div>}
                      <div className="border-t border-white/20 mt-1 pt-1 font-semibold">Total selesai: {d.kiri + d.kanan + d.tanpaSlot}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex ml-8 gap-1.5 sm:gap-3 mt-2">
        {data.map((d, i) => (
          // Layar sempit: hanya tiap bulan ketiga (berakhir di bulan terbaru) agar label tidak terpotong.
          <div
            key={d.month}
            className={`flex-1 text-center text-[10px] text-slate-400 whitespace-nowrap ${
              (data.length - 1 - i) % 3 === 0 ? "" : "invisible sm:visible"
            }`}
          >
            <span className="sm:hidden">{MONTHS[Number(d.month.slice(5)) - 1]}</span>
            <span className="hidden sm:inline">{fmtMonth(d.month)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Halaman ───────────────────────────────────────────────────────── */
const EsignDashboardPage = () => {
  const user = useAuthStore((s) => s.user);
  const isAdmin = !!user && ["SUPER_ADMIN", "ORG_ADMIN"].includes(user.role);

  const [data, setData] = useState<MonitoringData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [slot, setSlot] = useState("");
  const [qrModel, setQrModel] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const fetchData = useCallback(
    async (p = page) => {
      try {
        setLoading(true);
        setError("");
        const res = await api.get("/tilaka/monitoring", {
          params: {
            page: p,
            pageSize: 20,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
            ...(status ? { status } : {}),
            ...(slot ? { slot } : {}),
            ...(qrModel ? { qrModel } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        });
        setData(res.data.data);
      } catch (err) {
        setError(apiMessage(err, "Gagal memuat data Dashboard E-Sign."));
      } finally {
        setLoading(false);
      }
    },
    [page, from, to, status, slot, qrModel, search]
  );

  useEffect(() => {
    if (isAdmin) fetchData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, page, from, to, status, slot, qrModel]);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncMsg(null);
      const res = await api.post("/tilaka/monitoring/sync");
      const r = res.data.data;
      const parts = [`${r.checked} permintaan diperiksa`, `${r.changed} status berubah`];
      if (r.finalized) parts.push(`${r.finalized} tanda tangan selesai difinalisasi`);
      if (r.errors) parts.push(`${r.errors} gagal diperiksa`);
      if (r.remaining) parts.push(`${r.remaining} masih menunggu`);
      setSyncMsg({ type: r.errors ? "error" : "success", text: r.checked === 0 ? "Tidak ada permintaan yang perlu diperbarui — semua status sudah final." : parts.join(" · ") });
      await fetchData(page);
    } catch (err) {
      setSyncMsg({ type: "error", text: apiMessage(err, "Sinkronisasi gagal.") });
    } finally {
      setSyncing(false);
    }
  };

  const resetFilters = () => {
    setFrom(""); setTo(""); setStatus(""); setSlot(""); setQrModel(""); setSearch(""); setPage(1);
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-sm">
        <ShieldAlert size={40} className="mx-auto text-red-500 mb-3" />
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">Akses Ditolak</h1>
        <p className="text-sm text-slate-500 mt-1">Dashboard E-Sign hanya dapat diakses oleh Super Admin dan Admin.</p>
      </div>
    );
  }

  const s = data?.summary;
  const hasFilter = !!(from || to || status || slot || qrModel || search);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-1 sm:mb-2 leading-tight flex items-center gap-3">
            <PenTool size={28} className="text-primary flex-shrink-0" />
            <span>Dashboard E-Sign</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
            Monitoring penggunaan tanda tangan elektronik tersertifikasi (Tilaka). Setiap tanda tangan pada slot kiri dan kanan dihitung terpisah.
          </p>
        </div>
        <div className="flex flex-col items-start lg:items-end gap-1.5">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-bold rounded-xl shadow-sm hover:opacity-90 disabled:opacity-60 transition-all text-sm"
          >
            <RefreshCw size={16} className={syncing ? "animate-spin" : ""} />
            {syncing ? "Memperbarui status..." : "Perbarui dari Tilaka"}
          </button>
          <span className="text-[11px] text-slate-400">
            {data?.lastSync
              ? `Terakhir diperbarui ${fmtDateTime(data.lastSync.at)}${data.lastSync.by ? ` oleh ${data.lastSync.by}` : ""}`
              : "Belum pernah diperbarui manual · status juga diperbarui otomatis tiap menit"}
          </span>
        </div>
      </div>

      {syncMsg && (
        <div className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-sm ${syncMsg.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
          {syncMsg.type === "success" ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
          <span>{syncMsg.text}</span>
        </div>
      )}

      {data && !data.config.enabled && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-600 text-sm">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>Addon Tilaka E-Sign sedang <b>nonaktif</b> di Pengaturan. Data di bawah adalah riwayat penggunaan sebelumnya.</span>
        </div>
      )}

      {/* Filter */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-500 min-w-0">
          Dari tanggal
          <input type="date" className={`${inputCls} w-full`} value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-500 min-w-0">
          Sampai tanggal
          <input type="date" className={`${inputCls} w-full`} value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-500 min-w-0">
          Status
          <select className={`${inputCls} w-full`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {(Object.keys(STATUS_META) as StatusGroup[]).map((k) => <option key={k} value={k}>{STATUS_META[k].label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-500 min-w-0">
          Slot
          <select className={`${inputCls} w-full`} value={slot} onChange={(e) => { setSlot(e.target.value); setPage(1); }}>
            <option value="">Semua slot</option>
            {(Object.keys(SLOT_LABEL) as Slot[]).map((k) => <option key={k} value={k}>{SLOT_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-500 min-w-0">
          Model QR
          <select className={`${inputCls} w-full`} value={qrModel} onChange={(e) => { setQrModel(e.target.value); setPage(1); }}>
            <option value="">Semua model</option>
            <option value="DSNMUI">{MODEL_LABEL.DSNMUI}</option>
            <option value="TILAKA">{MODEL_LABEL.TILAKA}</option>
          </select>
        </label>
        <div className="col-span-2 sm:col-span-1 flex-1 sm:min-w-[220px] relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Cari judul, nomor surat, atau penandatangan... (Enter)"
            className={`${inputCls} w-full pl-10`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); fetchData(1); } }}
          />
        </div>
        {hasFilter && (
          <button onClick={resetFilters} className="px-3.5 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-800">
            Reset
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center py-24 text-slate-400 gap-2">
          <Loader2 className="animate-spin" size={20} /> Memuat data...
        </div>
      ) : s ? (
        <>
          {/* Ringkasan */}
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-4">
            <StatTile icon={PenTool} label="Tanda tangan selesai" value={nf.format(s.totalSigned)} hint={`dari ${nf.format(s.totalRequests)} permintaan`} tone="emerald" />
            <StatTile icon={ArrowLeftToLine} label="Slot kiri" value={nf.format(s.doneBySlot.KIRI)} swatch={SERIES.KIRI} />
            <StatTile icon={ArrowRightToLine} label="Slot kanan" value={nf.format(s.doneBySlot.KANAN)} swatch={SERIES.KANAN} hint={s.doneBySlot.TANPA_SLOT ? `+${s.doneBySlot.TANPA_SLOT} tanpa slot` : undefined} />
            <StatTile icon={FileCheck2} label="Surat ditandatangani" value={nf.format(s.signedDocuments)} />
            <StatTile icon={Hourglass} label="Menunggu / diproses" value={nf.format(s.byStatus.MENUNGGU_OTENTIKASI + s.byStatus.DIPROSES)} hint={`${s.byStatus.MENUNGGU_OTENTIKASI} otentikasi · ${s.byStatus.DIPROSES} verifikasi`} tone="amber" />
            <StatTile icon={XCircle} label="Gagal" value={nf.format(s.byStatus.GAGAL)} tone="red" />
            <StatTile icon={Percent} label="Tingkat keberhasilan" value={`${s.successRate.toLocaleString("id-ID")}%`} hint={`${MODEL_LABEL.DSNMUI}: ${s.doneByModel.DSNMUI} · ${MODEL_LABEL.TILAKA}: ${s.doneByModel.TILAKA}`} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
            <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-1">Tanda tangan selesai per bulan</h2>
              <p className="text-xs text-slate-400 mb-4">12 bulan terakhir · arahkan kursor ke batang untuk rinciannya</p>
              <MonthlyChart data={s.monthly} />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Penandatangan teratas</h2>
              {s.signers.length === 0 ? (
                <p className="text-sm text-slate-400">Belum ada penandatanganan.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[11px] text-slate-400 text-left">
                      <th className="font-bold pb-2">Penandatangan</th>
                      <th className="font-bold pb-2 text-right">Selesai</th>
                      <th className="font-bold pb-2 text-right">Permintaan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.signers.map((sg) => (
                      <tr key={sg.tilakaName} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="py-2">
                          <div className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[180px]">{sg.fullName || "-"}</div>
                          <div className="text-[11px] text-slate-400">{sg.tilakaName}</div>
                        </td>
                        <td className="py-2 text-right font-bold tabular-nums">{sg.done}</td>
                        <td className="py-2 text-right text-slate-500 tabular-nums">{sg.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Daftar tanda tangan */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white">
                Riwayat tanda tangan <span className="text-slate-400 font-semibold">({nf.format(data!.pagination.total)})</span>
              </h2>
              {loading && <Loader2 size={16} className="animate-spin text-slate-400" />}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[860px]">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr className="text-[11px] text-slate-500 text-left">
                    <th className="font-bold px-5 py-3">Waktu</th>
                    <th className="font-bold px-3 py-3">Surat</th>
                    <th className="font-bold px-3 py-3">Penandatangan</th>
                    <th className="font-bold px-3 py-3">Slot</th>
                    <th className="font-bold px-3 py-3">Model QR</th>
                    <th className="font-bold px-3 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data!.items.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        {hasFilter ? "Tidak ada data yang cocok dengan filter." : "Belum ada tanda tangan elektronik tersertifikasi."}
                      </td>
                    </tr>
                  ) : (
                    data!.items.map((it) => {
                      const meta = STATUS_META[it.statusGroup];
                      const StatusIcon = meta.icon;
                      const deleted = it.document.status === "DIHAPUS";
                      const href = it.document.documentType === "INCOMING" ? `/surat-masuk/${it.document.id}` : `/surat-keluar/${it.document.id}`;
                      return (
                        <tr key={it.id} className="border-t border-slate-100 dark:border-slate-800 align-top hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td className="px-5 py-3 whitespace-nowrap">
                            <div className="text-slate-700 dark:text-slate-200 font-medium">{fmtDateTime(it.createdAt)}</div>
                            {it.updatedAt !== it.createdAt && (
                              <div className="text-[11px] text-slate-400">diperbarui {fmtDateTime(it.updatedAt)}</div>
                            )}
                          </td>
                          <td className="px-3 py-3 max-w-[320px]">
                            {deleted ? (
                              <div className="text-slate-400 italic">Surat telah dihapus</div>
                            ) : (
                              <Link href={href} className="font-semibold text-slate-800 dark:text-slate-100 hover:text-primary line-clamp-2">
                                {it.document.title || "(tanpa judul)"}
                              </Link>
                            )}
                            <div className="text-[11px] text-slate-400 truncate">
                              {it.document.documentNumber || "—"}
                              {it.pageNumber ? ` · hal. ${it.pageNumber}` : ""}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-medium text-slate-700 dark:text-slate-200">{it.signer.fullName || "-"}</div>
                            <div className="text-[11px] text-slate-400">{it.signer.tilakaName}</div>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              {it.slot !== "TANPA_SLOT" && (
                                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SERIES[it.slot] }} />
                              )}
                              {SLOT_LABEL[it.slot]}
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">{MODEL_LABEL[it.qrModel]}</td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${meta.cls}`} title={`Status Tilaka: ${it.status}`}>
                              <StatusIcon size={12} /> {meta.label}
                            </span>
                            {it.statusGroup === "GAGAL" && it.errorMessage && (
                              <div className="text-[11px] text-red-500 mt-1 max-w-[220px]">{it.errorMessage}</div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {data!.pagination.totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  Halaman {data!.pagination.page} dari {data!.pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    disabled={page >= data!.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                    aria-label="Halaman berikutnya"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default EsignDashboardPage;
