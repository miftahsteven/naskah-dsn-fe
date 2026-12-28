"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Stamp, Loader2, CheckCircle2, AlertCircle, Clock, Lock, X, Info } from "lucide-react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

type Phase =
  | "NOT_REQUIRED"
  | "WAITING_APPROVAL"
  | "READY"
  | "PROCESSING"
  | "FAILED"
  | "SUCCESS"
  | "SKIPPED"
  | "SIGNING_STARTED";

interface EmeteraiState {
  phase: Phase;
  required: boolean;
  addonEnabled: boolean;
  templateCode: string | null;
  templateLabel: string | null;
  amount: number | null;
  minAmount: number;
  aboveThreshold: boolean;
  defaultNamaDoc: string | null;
  defaultNamaDocLabel: string | null;
  canManage: boolean;
  officialPdfReady?: boolean;
  stamp: {
    requestId: string;
    status: string;
    namaDoc: string;
    namaDocLabel: string | null;
    tglDoc: string;
    reason?: string;
    errorMessage: string | null;
    userMessage: string | null;
    updatedAt: string;
  } | null;
}

interface JenisDoc {
  id: number | string;
  kode: string;
  nama: string;
}

function apiMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } };
  return e.response?.data?.message || fallback;
}

const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

/**
 * Panel e-Meterai di detail surat keluar. Alur: pemparaf & approver setuju → pembuat surat/admin
 * membubuhkan e-Meterai → setelah berhasil, isi surat terkunci dan penandatangan diaktifkan.
 */
export default function EmeteraiPanel({
  documentId,
  isAdmin,
  onChanged,
}: {
  documentId: string;
  isAdmin: boolean;
  onChanged?: () => void;
}) {
  const [state, setState] = useState<EmeteraiState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [jenisDocs, setJenisDocs] = useState<JenisDoc[]>([]);
  const [jenisError, setJenisError] = useState("");
  const [selected, setSelected] = useState<string>("");
  const [understood, setUnderstood] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/tilaka/emeterai/${documentId}`);
      setState(res.data?.data || null);
    } catch {
      setState(null);
    }
  }, [documentId]);

  useEffect(() => {
    load();
  }, [load]);

  // Tidak ada callback dari penyelenggara: pantau status selama diproses.
  useEffect(() => {
    if (state?.phase !== "PROCESSING") return;
    const t = setInterval(async () => {
      const prev = state.phase;
      try {
        const res = await api.get(`/tilaka/emeterai/${documentId}`);
        const next: EmeteraiState | null = res.data?.data || null;
        setState(next);
        if (next && next.phase !== prev) onChanged?.();
      } catch {
        /* coba lagi pada putaran berikutnya */
      }
    }, 5000);
    return () => clearInterval(t);
  }, [state?.phase, documentId, onChanged]);

  const openModal = async () => {
    setError("");
    setUnderstood(false);
    setModalOpen(true);
    if (jenisDocs.length === 0) {
      try {
        setJenisError("");
        const res = await api.get("/tilaka/emeterai/jenisdoc");
        const list: JenisDoc[] = res.data?.data || [];
        setJenisDocs(list);
        const def = list.find((d) => d.nama === state?.defaultNamaDocLabel) || list.find((d) => d.kode === state?.defaultNamaDoc);
        setSelected(def ? `${def.kode}|${def.nama}` : "");
      } catch (err) {
        setJenisError(apiMessage(err, "Daftar jenis dokumen tidak dapat dimuat."));
      }
    }
  };

  const submit = async () => {
    const [kode, ...rest] = selected.split("|");
    if (!kode) return setError("Pilih jenis dokumen.");
    try {
      setSubmitting(true);
      setError("");
      const res = await api.post(`/tilaka/emeterai/${documentId}/stamp`, { namaDoc: kode, namaDocLabel: rest.join("|") });
      setState(res.data?.data || null);
      setModalOpen(false);
      onChanged?.();
    } catch (err) {
      const e = err as { response?: { data?: { data?: EmeteraiState } } };
      if (e.response?.data?.data) setState(e.response.data.data);
      setError(apiMessage(err, "Gagal membubuhkan e-Meterai."));
    } finally {
      setSubmitting(false);
    }
  };

  const skip = async () => {
    const reason = window.prompt(
      "Lanjutkan ke penandatangan TANPA e-Meterai?\n\nTuliskan alasannya (tercatat di log audit):"
    );
    if (!reason || !reason.trim()) return;
    try {
      const res = await api.post(`/tilaka/emeterai/${documentId}/skip`, { reason: reason.trim() });
      setState(res.data?.data || null);
      onChanged?.();
    } catch (err) {
      alert(apiMessage(err, "Gagal melanjutkan tanpa e-Meterai."));
    }
  };

  if (!state) return null;
  // Hanya tampil untuk Invoice/Kwitansi; selain itu (atau addon nonaktif tanpa riwayat) disembunyikan.
  if (!state.templateCode && !state.stamp) return null;
  if (state.phase === "NOT_REQUIRED" && !state.stamp && (!state.addonEnabled || !state.templateCode)) return null;

  const box = (tone: "slate" | "amber" | "emerald" | "red" | "blue") =>
    cn(
      "p-4 rounded-2xl border text-xs leading-relaxed flex items-start gap-2.5",
      tone === "slate" && "bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-300",
      tone === "amber" && "bg-amber-50 border-amber-200 text-amber-800",
      tone === "emerald" && "bg-emerald-50 border-emerald-200 text-emerald-800",
      tone === "red" && "bg-red-50 border-red-200 text-red-700",
      tone === "blue" && "bg-blue-50 border-blue-200 text-blue-800"
    );

  return (
    <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
          <Stamp size={13} /> e-Meterai
        </h3>
        {state.amount !== null && (
          <span className="text-[10px] font-semibold text-slate-500">Nominal {rupiah(state.amount)}</span>
        )}
      </div>

      {state.phase === "NOT_REQUIRED" && (
        <div className={box("slate")}>
          <Info size={15} className="shrink-0 mt-0.5" />
          <span>
            {state.templateCode && !state.aboveThreshold
              ? `Tidak memerlukan e-Meterai: nominal tidak melebihi ${rupiah(state.minAmount)}.`
              : "Tidak memerlukan e-Meterai (surat tidak memakai tanda tangan elektronik Tilaka atau addon e-Meterai nonaktif)."}
          </span>
        </div>
      )}

      {state.phase === "WAITING_APPROVAL" && (
        <div className={box("slate")}>
          <Clock size={15} className="shrink-0 mt-0.5" />
          <span>
            Menunggu persetujuan pemparaf &amp; approver. Setelah semuanya setuju, e-Meterai dapat dibubuhkan, lalu surat
            diteruskan ke penandatangan.
          </span>
        </div>
      )}

      {(state.phase === "READY" || state.phase === "FAILED") && (
        <>
          {state.phase === "FAILED" ? (
            <div className={box("red")}>
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>
                <b>Pembubuhan gagal.</b> {state.stamp?.userMessage || "Silakan coba lagi."}
              </span>
            </div>
          ) : (
            <div className={box("amber")}>
              <Stamp size={15} className="shrink-0 mt-0.5" />
              <span>
                Pemeriksaan selesai. Surat menunggu <b>pembubuhan e-Meterai</b> sebelum diteruskan ke penandatangan.
              </span>
            </div>
          )}
          {state.canManage ? (
            <button
              type="button"
              onClick={openModal}
              className="w-full py-3 rounded-2xl bg-primary text-white text-sm font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              <Stamp size={16} /> {state.phase === "FAILED" ? "Coba Lagi" : "Bubuhi e-Meterai"}
            </button>
          ) : (
            <p className="text-[11px] text-slate-500">Pembuat surat atau admin akan membubuhkan e-Meterai.</p>
          )}
          {isAdmin && (
            <button type="button" onClick={skip} className="w-full text-[11px] font-semibold text-slate-500 hover:text-slate-700 underline">
              Lanjutkan tanpa e-Meterai
            </button>
          )}
        </>
      )}

      {state.phase === "PROCESSING" && (
        <div className={box("blue")}>
          <Loader2 size={15} className="shrink-0 mt-0.5 animate-spin" />
          <span>
            <b>Sedang membubuhkan e-Meterai…</b> Biasanya beberapa detik hingga beberapa menit. Halaman ini diperbarui
            otomatis; surat diteruskan ke penandatangan setelah berhasil.
          </span>
        </div>
      )}

      {state.phase === "SUCCESS" && state.stamp && (
        <div className={box("emerald")}>
          <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>
              <b>Bermeterai.</b> {state.stamp.namaDocLabel || `Kode ${state.stamp.namaDoc}`} · tanggal dokumen {state.stamp.tglDoc}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-emerald-700">
              <Lock size={11} /> Isi surat terkunci.{" "}
              {state.officialPdfReady
                ? "Unduhan surat memakai PDF bermeterai."
                : "PDF resmi bermeterai dapat diunduh setelah semua penandatangan selesai."}
            </p>
          </div>
        </div>
      )}

      {state.phase === "SKIPPED" && (
        <div className={box("slate")}>
          <Info size={15} className="shrink-0 mt-0.5" />
          <span>Diteruskan ke penandatangan tanpa e-Meterai oleh admin.</span>
        </div>
      )}

      {state.phase === "SIGNING_STARTED" && (
        <div className={box("amber")}>
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>
            Penandatanganan sudah dimulai, sehingga e-Meterai tidak dapat dibubuhkan lagi (meterai harus dibubuhkan sebelum
            tanda tangan).
          </span>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Bubuhi e-Meterai</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {state.templateLabel}
                  {state.amount !== null ? ` · ${rupiah(state.amount)}` : ""}
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={submitting} className="p-1 text-slate-400 hover:text-slate-600" aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Jenis dokumen (Peruri)</span>
              {jenisError ? (
                <p className="text-xs text-red-600">{jenisError}</p>
              ) : jenisDocs.length === 0 ? (
                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Loader2 size={12} className="animate-spin" /> Memuat daftar…
                </p>
              ) : (
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
                >
                  <option value="">Pilih jenis dokumen</option>
                  {jenisDocs.map((d) => (
                    <option key={`${d.id}-${d.nama}`} value={`${d.kode}|${d.nama}`}>
                      {d.nama}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed space-y-1">
              <p>
                <b>Setelah dibubuhi meterai, isi surat tidak dapat diubah atau direvisi</b> dan kuota e-Meterai terpakai. Pastikan
                nomor, tanggal, nominal, dan penandatangan sudah final.
              </p>
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5" />
              <span>Saya sudah memeriksa surat dan memahami bahwa isinya akan terkunci.</span>
            </label>

            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!understood || !selected || submitting}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Menyiapkan…
                  </>
                ) : (
                  "Bubuhi Sekarang"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
