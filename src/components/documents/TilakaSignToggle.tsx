"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, QrCode, AlertCircle } from "lucide-react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Saklar per surat: tanda tangan penandatangan memakai Tilaka E-Sign atau QR Code DSN-MUI.
 * Disimpan sebagai `useTilakaSign` di metadata surat. Pemparaf & approver selalu memakai
 * QR Code DSN-MUI. Bila addon Tilaka global dinonaktifkan admin, semua kembali ke QR DSN-MUI.
 */
export default function TilakaSignToggle({
  value,
  onChange,
  compact = false,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  compact?: boolean;
}) {
  const [globalEnabled, setGlobalEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .get("/tilaka/config")
      .then((res) => alive && setGlobalEnabled(res.data?.data?.enabled === true))
      .catch(() => alive && setGlobalEnabled(false));
    return () => {
      alive = false;
    };
  }, []);

  const effective = value && globalEnabled === true;

  return (
    <div
      className={cn(
        "rounded-2xl border space-y-3",
        compact ? "p-4" : "p-4 sm:p-5",
        value
          ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
          : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <div
            className={cn(
              "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
              value ? "bg-emerald-500/10 text-emerald-600" : "bg-slate-200/70 text-slate-500 dark:bg-slate-700"
            )}
          >
            {value ? <ShieldCheck size={16} /> : <QrCode size={16} />}
          </div>
          <div>
            <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">Tanda Tangan Elektronik Tilaka</h5>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
              {value
                ? "Penandatangan menandatangani dengan sertifikat elektronik Tilaka melalui aplikasi mobile Amanah. Pemparaf dan approver tetap memakai QR Code DSN-MUI."
                : "Semua penandatangan, pemparaf, dan approver memakai QR Code DSN-MUI (tanda tangan bawaan)."}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-label="Gunakan Tanda Tangan Elektronik Tilaka untuk surat ini"
          onClick={() => onChange(!value)}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
            value ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
          )}
        >
          <span
            className={cn(
              "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
              value ? "translate-x-5" : "translate-x-0"
            )}
          />
        </button>
      </div>

      {value && globalEnabled === false && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold leading-relaxed">
          <AlertCircle size={13} className="shrink-0 mt-0.5" />
          <span>
            Tilaka E-Sign sedang dinonaktifkan oleh admin (Pengaturan). Selama nonaktif, surat ini tetap ditandatangani
            dengan QR Code DSN-MUI.
          </span>
        </div>
      )}
      {effective && (
        <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
          Pastikan setiap penandatangan sudah memiliki sertifikat Tilaka aktif (Profil Saya di aplikasi mobile).
        </p>
      )}
    </div>
  );
}
