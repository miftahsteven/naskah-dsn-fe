"use client";

import React, { useState, useEffect } from "react";
import { 
  Settings, 
  User as UserIcon, 
  ShieldCheck, 
  Key, 
  Smartphone, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  Building2,
  ChevronRight,
  QrCode,
  Shield,
  Save,
  Layers,
  Tag,
  Trash2,
  Plus,
  FileText
} from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";

const SettingsPage = () => {
  const user = useAuthStore((state) => state.user);
  const [qrCode, setQrCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [isEnabling2FA, setIsEnabling2FA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Pengaturan Khusus Aplikasi Mobile Amanah (Global 2FA Config)
  const [mobile2FAEnabled, setMobile2FAEnabled] = useState<boolean>(false);
  const [mobile2FAMethod, setMobile2FAMethod] = useState<"GOOGLE_AUTH" | "EMAIL">("GOOGLE_AUTH");
  const [configLoading, setConfigLoading] = useState<boolean>(true);
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [configSuccess, setConfigSuccess] = useState<string>("");
  const [configError, setConfigError] = useState<string>("");

  // ── Addon Tilaka E-Sign (global, hanya admin) ──
  const isAdmin = !!user && ["SUPER_ADMIN", "ORG_ADMIN"].includes(user.role);
  const [tilakaEnabled, setTilakaEnabled] = useState<boolean>(false);
  const [tilakaQrModel, setTilakaQrModel] = useState<"DSNMUI" | "TILAKA">("DSNMUI");
  const [emeteraiEnabled, setEmeteraiEnabled] = useState<boolean>(false);
  const [tilakaUpdatedAt, setTilakaUpdatedAt] = useState<string>("");
  const [tilakaUpdatedBy, setTilakaUpdatedBy] = useState<string>("");
  const [tilakaLoading, setTilakaLoading] = useState<boolean>(true);
  const [tilakaSaving, setTilakaSaving] = useState<boolean>(false);
  const [tilakaMsg, setTilakaMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchTilakaConfig = async () => {
      try {
        setTilakaLoading(true);
        const res = await api.get("/tilaka/config");
        const d = res.data?.data;
        if (d) {
          setTilakaEnabled(Boolean(d.enabled));
          setTilakaQrModel(d.qrModel === "TILAKA" ? "TILAKA" : "DSNMUI");
          setEmeteraiEnabled(Boolean(d.emeteraiEnabled));
          setTilakaUpdatedAt(d.updatedAt || "");
          setTilakaUpdatedBy(d.updatedBy || "");
        }
      } catch (err: unknown) {
        const e = err as { response?: { status?: number; data?: { message?: string } } };
        setTilakaMsg({
          type: "error",
          text:
            e.response?.status === 404
              ? "Server belum mendukung addon Tilaka (backend perlu diperbarui ke versi 4.1.0)."
              : e.response?.data?.message || "Gagal memuat pengaturan Tilaka.",
        });
      } finally {
        setTilakaLoading(false);
      }
    };
    fetchTilakaConfig();
  }, [isAdmin]);

  const toggleTilaka = async () => {
    const next = !tilakaEnabled;
    const ok = window.confirm(
      next
        ? "Aktifkan Tanda Tangan Elektronik Tilaka?\n\nSetelah aktif, setiap penandatangan wajib memiliki sertifikat Tilaka yang aktif dan melakukan otentikasi Tilaka saat menandatangani di aplikasi mobile."
        : "Nonaktifkan Tanda Tangan Elektronik Tilaka?\n\nPenandatanganan akan kembali memakai QR Code internal DSN-MUI. Dokumen yang sudah ditandatangani dengan Tilaka tetap tersimpan."
    );
    if (!ok) return;
    try {
      setTilakaSaving(true);
      setTilakaMsg(null);
      const res = await api.put("/tilaka/config", { enabled: next });
      const d = res.data?.data;
      setTilakaEnabled(Boolean(d?.enabled));
      setTilakaUpdatedAt(d?.updatedAt || "");
      setTilakaUpdatedBy(d?.updatedBy || "");
      setTilakaMsg({ type: "success", text: res.data?.message || "Pengaturan Tilaka disimpan." });
      setTimeout(() => setTilakaMsg(null), 6000);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setTilakaMsg({ type: "error", text: e.response?.data?.message || "Gagal menyimpan pengaturan Tilaka." });
    } finally {
      setTilakaSaving(false);
    }
  };

  const toggleEmeterai = async () => {
    const next = !emeteraiEnabled;
    const ok = window.confirm(
      next
        ? "Aktifkan e-Meterai?\n\nSurat Invoice dan Kwitansi yang memakai tanda tangan Tilaka akan menunggu pembubuhan e-Meterai setelah pemparaf & approver menyetujui, sebelum diteruskan ke penandatangan. Setiap pembubuhan memakai kuota e-Meterai."
        : "Nonaktifkan e-Meterai?\n\nSurat yang sedang menunggu e-Meterai akan langsung diteruskan ke penandatangan tanpa meterai. Surat yang sudah bermeterai tidak berubah."
    );
    if (!ok) return;
    try {
      setTilakaSaving(true);
      setTilakaMsg(null);
      const res = await api.put("/tilaka/config", { emeteraiEnabled: next });
      const d = res.data?.data;
      setEmeteraiEnabled(Boolean(d?.emeteraiEnabled));
      setTilakaUpdatedAt(d?.updatedAt || "");
      setTilakaUpdatedBy(d?.updatedBy || "");
      setTilakaMsg({ type: "success", text: res.data?.message || "Pengaturan e-Meterai disimpan." });
      setTimeout(() => setTilakaMsg(null), 6000);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setTilakaMsg({ type: "error", text: e.response?.data?.message || "Gagal menyimpan pengaturan e-Meterai." });
    } finally {
      setTilakaSaving(false);
    }
  };

  const changeTilakaQrModel = async (next: "DSNMUI" | "TILAKA") => {
    if (next === tilakaQrModel) return;
    const ok = window.confirm(
      next === "TILAKA"
        ? "Gunakan QR Code model TILAKA?\n\nTilaka menempelkan QR miliknya di slot QR penandatangan (posisi & ukuran sama dengan QR DSN-MUI). Penandatangan yang namanya tidak tercantum di slot surat tidak dapat menandatangani.\n\nSurat yang sudah mulai ditandatangani dengan Tilaka tetap memakai model sebelumnya."
        : "Gunakan QR Code model DSN-MUI (default)?\n\nSurat tampil persis seperti sebelum Tilaka (QR DSN-MUI di antara jabatan dan nama pejabat). Tanda tangan elektronik Tilaka tetap tertanam di PDF tanpa gambar tambahan.\n\nSurat yang sudah mulai ditandatangani dengan Tilaka tetap memakai model sebelumnya."
    );
    if (!ok) return;
    try {
      setTilakaSaving(true);
      setTilakaMsg(null);
      const res = await api.put("/tilaka/config", { qrModel: next });
      const d = res.data?.data;
      setTilakaQrModel(d?.qrModel === "TILAKA" ? "TILAKA" : "DSNMUI");
      setTilakaUpdatedAt(d?.updatedAt || "");
      setTilakaUpdatedBy(d?.updatedBy || "");
      setTilakaMsg({ type: "success", text: res.data?.message || "Model QR disimpan." });
      setTimeout(() => setTilakaMsg(null), 6000);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setTilakaMsg({ type: "error", text: e.response?.data?.message || "Gagal menyimpan model QR." });
    } finally {
      setTilakaSaving(false);
    }
  };

  // ── Master Klasifikasi Dokumen ──
  const [classifications, setClassifications] = useState<any[]>([]);
  const [loadingClassifications, setLoadingClassifications] = useState<boolean>(true);
  const [newClassificationName, setNewClassificationName] = useState<string>("");
  const [addingClassification, setAddingClassification] = useState<boolean>(false);
  const [clsError, setClsError] = useState<string>("");
  const [clsSuccess, setClsSuccess] = useState<string>("");
  const [deletingClsId, setDeletingClsId] = useState<string | null>(null);

  const fetchClassifications = async () => {
    try {
      setLoadingClassifications(true);
      const res = await api.get("/documents/classifications");
      if (res.data?.data) {
        setClassifications(res.data.data);
      }
    } catch (err: any) {
      console.error("Failed to fetch classifications:", err);
    } finally {
      setLoadingClassifications(false);
    }
  };

  useEffect(() => {
    fetchClassifications();
  }, []);

  const handleAddClassification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassificationName.trim()) return;
    try {
      setAddingClassification(true);
      setClsError("");
      setClsSuccess("");
      const res = await api.post("/documents/classifications", {
        name: newClassificationName.trim(),
      });
      setClsSuccess(`Klasifikasi "${res.data?.data?.name}" berhasil ditambahkan.`);
      setNewClassificationName("");
      await fetchClassifications();
      setTimeout(() => setClsSuccess(""), 4000);
    } catch (err: any) {
      setClsError(err.response?.data?.message || "Gagal menambahkan klasifikasi.");
    } finally {
      setAddingClassification(false);
    }
  };

  const handleDeleteClassification = async (item: any) => {
    const count = item._count?.documents || 0;
    if (count > 0) {
      alert(`Klasifikasi "${item.name}" tidak dapat dihapus karena sedang digunakan oleh ${count} dokumen.`);
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus klasifikasi "${item.name}"?`)) return;

    try {
      setDeletingClsId(item.id);
      setClsError("");
      setClsSuccess("");
      await api.delete(`/documents/classifications/${item.id}`);
      setClsSuccess(`Klasifikasi "${item.name}" berhasil dihapus.`);
      await fetchClassifications();
      setTimeout(() => setClsSuccess(""), 4000);
    } catch (err: any) {
      setClsError(err.response?.data?.message || "Gagal menghapus klasifikasi.");
    } finally {
      setDeletingClsId(null);
    }
  };

  useEffect(() => {
    const fetchMobile2FAConfig = async () => {
      try {
        setConfigLoading(true);
        const res = await api.get("/auth/mobile-2fa-config");
        if (res.data?.data) {
          setMobile2FAEnabled(Boolean(res.data.data.twoFactorEnabled));
          setMobile2FAMethod(res.data.data.twoFactorMethod === "EMAIL" ? "EMAIL" : "GOOGLE_AUTH");
        }
      } catch (err) {
        console.error("Failed to fetch mobile 2FA config:", err);
      } finally {
        setConfigLoading(false);
      }
    };
    fetchMobile2FAConfig();
  }, []);

  const saveMobile2FAConfig = async () => {
    try {
      setSavingConfig(true);
      setConfigError("");
      setConfigSuccess("");
      const res = await api.put("/auth/mobile-2fa-config", {
        twoFactorEnabled: mobile2FAEnabled,
        twoFactorMethod: mobile2FAMethod,
      });
      setConfigSuccess(
        res.data?.message ||
          (mobile2FAEnabled
            ? `Mode 2FA (${mobile2FAMethod === "EMAIL" ? "2FA Email" : "Google Authenticator"}) berhasil diaktifkan untuk semua user.`
            : "Mode 2FA berhasil dinonaktifkan untuk semua user.")
      );
      setTimeout(() => setConfigSuccess(""), 5000);
    } catch (err: any) {
      setConfigError(err.response?.data?.message || "Gagal menyimpan pengaturan aplikasi mobile Amanah");
    } finally {
      setSavingConfig(false);
    }
  };

  const setup2FA = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/setup-2fa");
      setQrCode(res.data.data.qrCode);
      setIsEnabling2FA(true);
    } catch (err: any) {
      setError("Gagal menyiapkan 2FA");
    } finally {
      setLoading(false);
    }
  };

  const verify2FA = async () => {
    try {
      setLoading(true);
      setError("");
      await api.post("/auth/enable-2fa", { token: otpToken });
      setSuccess("2FA berhasil diaktifkan!");
      setIsEnabling2FA(false);
      // Wait for re-fetch profile if needed, or just update store
    } catch (err: any) {
      setError("Token OTP tidak valid");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-1 sm:mb-2 leading-tight flex items-center gap-3">
          <Settings size={28} className="text-primary flex-shrink-0" />
          <span>Pengaturan Sistem & Akun</span>
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
          Kelola konfigurasi aplikasi mobile Amanah, keamanan login (2FA), serta informasi profil akun Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left Column: Profile Overview */}
        <div className="lg:col-span-1 space-y-5">
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col items-center text-center shadow-sm">
              <div className="w-24 h-24 rounded-3xl gradient-primary flex items-center justify-center text-white text-3xl font-bold shadow-xl mb-6">
                 {user?.fullName?.charAt(0) || "U"}
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{user?.fullName}</h3>
              <p className="text-xs font-bold text-primary uppercase tracking-widest mb-6">{user?.role}</p>
              
              <div className="w-full space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                 <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Mail size={16} />
                    <span className="text-xs font-medium truncate">{user?.email}</span>
                 </div>
                 <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Building2 size={16} />
                    <span className="text-xs font-medium">DSN-MUI Pusat</span>
                 </div>
              </div>
           </div>

           <div className="bg-emerald-500 rounded-[32px] p-8 text-white shadow-lg shadow-emerald-500/20 relative overflow-hidden group">
              <div className="relative z-10 space-y-4">
                 <ShieldCheck size={32} />
                 <h4 className="font-bold">Akun Terverifikasi</h4>
                 <p className="text-xs text-white/80 leading-relaxed">
                   Akun Anda memiliki akses penuh ke fitur tanda tangan digital resmi MUI.
                 </p>
              </div>
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-1000"></div>
           </div>
        </div>

        {/* Right Column: Security & Preferences */}
        <div className="lg:col-span-2 space-y-8">
           {/* ── ADDON TANDA TANGAN ELEKTRONIK TILAKA (HANYA ADMIN) ── */}
           {isAdmin && (
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-6">
              <div className="flex items-start gap-3.5">
                 <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800 flex items-center justify-center text-primary shrink-0 mt-0.5">
                    <ShieldCheck size={22} />
                 </div>
                 <div>
                    <div className="flex flex-wrap items-center gap-2">
                       <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Tanda Tangan Elektronik Tilaka (Addon)</h3>
                       <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider">
                          Khusus Admin
                       </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                       Gunakan sertifikat elektronik PSrE Tilaka untuk penandatanganan di aplikasi mobile. Jika dinonaktifkan
                       (misalnya kuota Tilaka habis), penandatanganan otomatis kembali memakai QR Code internal DSN-MUI.
                    </p>
                 </div>
              </div>

              {tilakaMsg && (
                <div
                  className={cn(
                    "p-4 rounded-xl text-xs font-bold border flex items-center gap-2",
                    tilakaMsg.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-600 border-red-100"
                  )}
                >
                   {tilakaMsg.type === "success" ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                   <span>{tilakaMsg.text}</span>
                </div>
              )}

              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                 <div className="space-y-1">
                    <div className="flex items-center gap-2">
                       <span className="text-sm font-bold text-slate-900 dark:text-white">Tilaka E-Sign</span>
                       <span
                         className={cn(
                           "text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider",
                           tilakaEnabled
                             ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                             : "bg-slate-200 text-slate-600 border border-slate-300"
                         )}
                       >
                          {tilakaLoading ? "MEMUAT..." : tilakaEnabled ? "AKTIF (ON)" : "NONAKTIF (OFF)"}
                       </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-1.5">
                       {tilakaEnabled ? (
                         <>
                           <ShieldCheck size={14} className="shrink-0 mt-0.5 text-primary" />
                           <span>Penandatangan wajib memiliki sertifikat Tilaka aktif. Surat disegel dengan sertifikat elektronik Tilaka; tampilan QR mengikuti model di bawah.</span>
                         </>
                       ) : (
                         <>
                           <QrCode size={14} className="shrink-0 mt-0.5 text-slate-400" />
                           <span>Penandatanganan memakai QR Code internal DSN-MUI (tanpa Tilaka). Menu registrasi sertifikat Tilaka di aplikasi mobile ditutup.</span>
                         </>
                       )}
                    </p>
                    {tilakaUpdatedBy && (
                      <p className="text-[10px] text-slate-400">
                         Terakhir diubah oleh {tilakaUpdatedBy}
                         {tilakaUpdatedAt ? ` · ${new Date(tilakaUpdatedAt).toLocaleString("id-ID")}` : ""}
                      </p>
                    )}
                 </div>

                 <button
                    type="button"
                    role="switch"
                    aria-checked={tilakaEnabled}
                    aria-label="Aktifkan atau nonaktifkan Tilaka E-Sign"
                    disabled={tilakaLoading || tilakaSaving}
                    onClick={toggleTilaka}
                    className={cn(
                      "relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed",
                      tilakaEnabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
                    )}
                 >
                    {tilakaSaving ? (
                      <Loader2 size={14} className="absolute inset-0 m-auto animate-spin text-white" />
                    ) : (
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                          tilakaEnabled ? "translate-x-7" : "translate-x-0"
                        )}
                      />
                    )}
                 </button>
              </div>

              {/* e-Meterai hanya untuk surat ber-Tilaka, jadi hanya tampil saat tanda tangan Tilaka aktif. */}
              {tilakaEnabled && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-start justify-between gap-4">
                 <div className="space-y-1">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">e-Meterai</span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                       Untuk surat <b>Invoice / Tagihan</b> dan <b>Kwitansi</b> yang memakai tanda tangan Tilaka. Setelah pemparaf &amp; approver
                       menyetujui, pembuat surat atau admin menekan <i>Bubuhi e-Meterai</i>; setelah berhasil, surat terkunci dan diteruskan ke penandatangan.
                    </p>
                 </div>
                 <button
                    type="button"
                    role="switch"
                    aria-checked={emeteraiEnabled}
                    aria-label="Aktifkan atau nonaktifkan e-Meterai"
                    disabled={tilakaLoading || tilakaSaving}
                    onClick={toggleEmeterai}
                    className={cn(
                      "relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed",
                      emeteraiEnabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
                    )}
                 >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                        emeteraiEnabled ? "translate-x-7" : "translate-x-0"
                      )}
                    />
                 </button>
              </div>
              )}

              {/* Model QR hanya relevan saat addon aktif; saat nonaktif semua surat memakai QR DSN-MUI. */}
              {tilakaEnabled && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-3">
                 <div className="space-y-1">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Model QR Code pada Surat</span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                       Berlaku untuk penandatangan pada surat yang memakai Tilaka. Model dikunci per surat sejak tanda tangan Tilaka pertama.
                    </p>
                 </div>
                 <div role="radiogroup" aria-label="Model QR Code" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {([
                      {
                        value: "DSNMUI" as const,
                        title: "QR DSN-MUI (default)",
                        desc: "Tampilan surat tetap seperti sekarang: QR DSN-MUI di antara jabatan dan nama pejabat. Tanda tangan Tilaka tertanam tanpa gambar (1 × 1).",
                      },
                      {
                        value: "TILAKA" as const,
                        title: "QR Tilaka",
                        desc: "Tilaka menempelkan QR miliknya di slot QR penandatangan dengan posisi dan ukuran yang sama seperti QR DSN-MUI.",
                      },
                    ]).map((opt) => {
                      const active = tilakaQrModel === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={tilakaLoading || tilakaSaving}
                          onClick={() => changeTilakaQrModel(opt.value)}
                          className={cn(
                            "text-left p-3 rounded-xl border-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                            active
                              ? "border-primary bg-primary/5"
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                active ? "border-primary" : "border-slate-300 dark:border-slate-600"
                              )}
                            >
                              {active && <span className="h-2 w-2 rounded-full bg-primary" />}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</span>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{opt.desc}</p>
                        </button>
                      );
                    })}
                 </div>
              </div>
              )}
           </div>
           )}

           {/* ── PENGATURAN KHUSUS APLIKASI MOBILE AMANAH (GLOBAL 2FA CONFIG) ── */}
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                 <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800 flex items-center justify-center text-primary shrink-0 mt-0.5">
                       <Smartphone size={22} />
                    </div>
                    <div>
                       <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Pengaturan Khusus Aplikasi Mobile Amanah</h3>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider">
                             Semua User
                          </span>
                       </div>
                       <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                          Konfigurasi mode keamanan Autentikasi Dua Faktor (2FA) saat login untuk seluruh pengguna aplikasi Amanah.
                       </p>
                    </div>
                 </div>
              </div>

              {configError && (
                <div className="p-4 rounded-xl bg-red-50 text-red-600 text-xs font-bold border border-red-100 flex items-center gap-2">
                   <AlertCircle size={16} className="shrink-0" />
                   <span>{configError}</span>
                </div>
              )}

              {configSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                   <CheckCircle2 size={16} className="shrink-0" />
                   <span>{configSuccess}</span>
                </div>
              )}

              {/* Toggle Switch On / Off */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-4">
                 <div className="space-y-1">
                    <div className="flex items-center gap-2">
                       <span className="text-sm font-bold text-slate-900 dark:text-white">
                          Mode Autentikasi 2FA Saat Login
                       </span>
                       <span
                         className={cn(
                           "text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider",
                           mobile2FAEnabled
                             ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                             : "bg-slate-200 text-slate-600 border border-slate-300"
                         )}
                       >
                          {mobile2FAEnabled ? "AKTIF (ON)" : "NONAKTIF (OFF)"}
                       </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                       {mobile2FAEnabled
                         ? "Seluruh pengguna wajib melewati verifikasi 2FA terlebih dahulu saat login."
                         : "Seluruh pengguna (termasuk Pimpinan/Pejabat DSN-MUI) dapat langsung login tanpa verifikasi 2FA demi kenyamanan."}
                    </p>
                 </div>

                 <button
                    type="button"
                    role="switch"
                    aria-checked={mobile2FAEnabled}
                    disabled={configLoading}
                    onClick={() => setMobile2FAEnabled((prev) => !prev)}
                    className={cn(
                      "relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      mobile2FAEnabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
                    )}
                 >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                        mobile2FAEnabled ? "translate-x-7" : "translate-x-0"
                      )}
                    />
                 </button>
              </div>

              {/* Pilihan Metode 2FA (Muncul jika Toggle ON) */}
              {mobile2FAEnabled && (
                <div className="space-y-3 pt-1 animate-in fade-in slide-in-from-top-2 duration-200">
                   <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                      Pilih Metode Verifikasi 2FA (Berlaku untuk Semua User)
                   </label>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {/* Option 1: Google Authenticator */}
                      <button
                         type="button"
                         onClick={() => setMobile2FAMethod("GOOGLE_AUTH")}
                         className={cn(
                           "flex items-start gap-3.5 p-4 rounded-2xl border-2 text-left transition-all cursor-pointer",
                           mobile2FAMethod === "GOOGLE_AUTH"
                             ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-sm"
                             : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-slate-300"
                         )}
                      >
                         <div
                           className={cn(
                             "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                             mobile2FAMethod === "GOOGLE_AUTH"
                               ? "bg-primary text-white"
                               : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                           )}
                         >
                            <QrCode size={20} />
                         </div>
                         <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                               <p className="text-sm font-bold text-slate-900 dark:text-white">Google Authenticator</p>
                               <div
                                 className={cn(
                                   "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                   mobile2FAMethod === "GOOGLE_AUTH" ? "border-primary" : "border-slate-300"
                                 )}
                               >
                                  {mobile2FAMethod === "GOOGLE_AUTH" && (
                                    <div className="w-2 h-2 rounded-full bg-primary" />
                                  )}
                               </div>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                               Verifikasi menggunakan kode 6 digit dari aplikasi Google Authenticator di ponsel.
                            </p>
                         </div>
                      </button>

                      {/* Option 2: 2FA Email */}
                      <button
                         type="button"
                         onClick={() => setMobile2FAMethod("EMAIL")}
                         className={cn(
                           "flex items-start gap-3.5 p-4 rounded-2xl border-2 text-left transition-all cursor-pointer",
                           mobile2FAMethod === "EMAIL"
                             ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-sm"
                             : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-slate-300"
                         )}
                      >
                         <div
                           className={cn(
                             "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                             mobile2FAMethod === "EMAIL"
                               ? "bg-primary text-white"
                               : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                           )}
                         >
                            <Mail size={20} />
                         </div>
                         <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                               <p className="text-sm font-bold text-slate-900 dark:text-white">2FA Email (Kode OTP)</p>
                               <div
                                 className={cn(
                                   "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                   mobile2FAMethod === "EMAIL" ? "border-primary" : "border-slate-300"
                                 )}
                               >
                                  {mobile2FAMethod === "EMAIL" && (
                                    <div className="w-2 h-2 rounded-full bg-primary" />
                                  )}
                               </div>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                               Verifikasi menggunakan kode OTP 6 digit yang dikirim otomatis ke email terdaftar user.
                            </p>
                         </div>
                      </button>
                   </div>
                </div>
              )}

              {/* Tombol Simpan Konfigurasi */}
              <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                 <button
                    type="button"
                    onClick={saveMobile2FAConfig}
                    disabled={savingConfig || configLoading}
                    className="px-5 py-2.5 bg-primary text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                 >
                    {savingConfig ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Simpan Pengaturan 2FA</span>
                      </>
                    )}
                 </button>
              </div>
           </div>

           {/* 2FA Per-Account Section */}
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-5 sm:space-y-6">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <Shield size={24} className="text-primary" />
                    <div>
                       <h3 className="text-lg font-bold text-slate-900 dark:text-white">Perangkat Google Authenticator Saya</h3>
                       <p className="text-xs text-slate-500 font-medium tracking-tight">Tautkan aplikasi Google Authenticator untuk akun Anda saat mode Google Auth diaktifkan.</p>
                    </div>
                 </div>
                 {!isEnabling2FA && (
                   <span className={cn(
                     "text-[10px] font-bold px-2.5 py-0.5 rounded-full border",
                     mobile2FAEnabled ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200"
                   )}>
                     {mobile2FAEnabled ? "2FA AKTIF" : "OPSIONAL"}
                   </span>
                 )}
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-red-50 text-red-600 text-xs font-bold border border-red-100 flex items-center gap-2">
                   <AlertCircle size={16} />
                   <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-4 rounded-xl bg-emerald-50 text-emerald-600 text-xs font-bold border border-emerald-100 flex items-center gap-2">
                   <CheckCircle2 size={16} />
                   <span>{success}</span>
                </div>
              )}

              {isEnabling2FA ? (
                <div className="space-y-6 p-6 border-2 border-dashed border-primary/20 rounded-3xl bg-primary/5 animate-in zoom-in-95 duration-300">
                   <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-8">
                      {qrCode && (
                        <div className="bg-white p-2 rounded-2xl shadow-inner shrink-0">
                           <img src={qrCode} alt="2FA QR Code" className="w-32 h-32" />
                        </div>
                      )}
                      <div className="space-y-3">
                         <h4 className="font-bold text-slate-900 dark:text-white">Pindai QR Code</h4>
                         <p className="text-xs text-slate-500 leading-relaxed">
                           Gunakan aplikasi Google Authenticator atau sejenisnya untuk memindai kode di samping dan masukkan 6 digit angka yang muncul.
                         </p>
                      </div>
                   </div>

                   <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Kode Verifikasi</label>
                      <div className="flex gap-3">
                        <input 
                          type="text" 
                          maxLength={6}
                          placeholder="000000"
                          className="flex-1 px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-bold tracking-widest"
                          value={otpToken}
                          onChange={(e) => setOtpToken(e.target.value)}
                        />
                        <button 
                          onClick={verify2FA}
                          disabled={loading}
                          className="px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70"
                        >
                          {loading ? <Loader2 className="animate-spin" size={20} /> : "Verifikasi"}
                        </button>
                      </div>
                   </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                   <button 
                     onClick={setup2FA}
                     disabled={loading}
                     className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl transition-all group"
                   >
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-primary shadow-sm">
                            <QrCode size={20} />
                         </div>
                         <div className="text-left">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">Siapkan Authenticator</p>
                            <p className="text-[10px] text-slate-500">Mulai pengaktifan 2FA untuk keamanan akun.</p>
                         </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-300 group-hover:text-primary transition-all group-hover:translate-x-1" />
                   </button>
                </div>
              )}
           </div>

           {/* ── MASTER KLASIFIKASI SURAT & DOKUMEN ── */}
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                 <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
                       <Layers size={22} />
                    </div>
                    <div>
                       <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Master Klasifikasi Dokumen & Surat</h3>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                             Data Persuratan
                          </span>
                       </div>
                       <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                          Kelola opsi pilihan klasifikasi surat keluar/masuk (seperti Bidang Fatwa, Bidang Layanan, Kebendaharaan, dll) tanpa perlu mengubah codingan.
                       </p>
                    </div>
                 </div>
              </div>

              {clsError && (
                <div className="p-4 rounded-xl bg-red-50 text-red-600 text-xs font-bold border border-red-100 flex items-center gap-2">
                   <AlertCircle size={16} className="shrink-0" />
                   <span>{clsError}</span>
                </div>
              )}

              {clsSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-2">
                   <CheckCircle2 size={16} className="shrink-0" />
                   <span>{clsSuccess}</span>
                </div>
              )}

              {/* Form Tambah Klasifikasi */}
              <form onSubmit={handleAddClassification} className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-3">
                 <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    Tambah Klasifikasi Baru
                 </label>
                 <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                       <Tag size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                       <input
                          type="text"
                          placeholder="Masukkan nama klasifikasi (contoh: Kebendaharaan, Kerja Sama, dll.)"
                          value={newClassificationName}
                          onChange={(e) => setNewClassificationName(e.target.value)}
                          disabled={addingClassification}
                          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                       />
                    </div>
                    <button
                       type="submit"
                       disabled={addingClassification || !newClassificationName.trim()}
                       className="px-5 py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary/95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all shrink-0 shadow-sm shadow-primary/20 cursor-pointer"
                    >
                       {addingClassification ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                       <span>Tambah Klasifikasi</span>
                    </button>
                 </div>
              </form>

              {/* Daftar Klasifikasi */}
              <div className="space-y-2">
                 <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                       Daftar Klasifikasi Aktif ({classifications.length})
                    </span>
                    {loadingClassifications && <Loader2 size={14} className="animate-spin text-slate-400" />}
                 </div>

                 {loadingClassifications && classifications.length === 0 ? (
                    <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
                       <Loader2 size={24} className="animate-spin" />
                       <p className="text-xs">Memuat data klasifikasi...</p>
                    </div>
                 ) : classifications.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                       Belum ada klasifikasi surat.
                    </div>
                 ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {classifications.map((item) => {
                          const docCount = item._count?.documents || 0;
                          const isDeleting = deletingClsId === item.id;

                          return (
                             <div
                                key={item.id}
                                className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition-all group"
                             >
                                <div className="min-w-0 flex-1 pr-2">
                                   <div className="flex items-center gap-2">
                                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                                         {item.name}
                                      </span>
                                   </div>
                                   <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
                                         {item.level}
                                      </span>
                                      <span className="flex items-center gap-1">
                                         <FileText size={11} />
                                         {docCount > 0 ? `${docCount} surat` : "0 surat"}
                                      </span>
                                   </div>
                                </div>

                                <button
                                   type="button"
                                   onClick={() => handleDeleteClassification(item)}
                                   disabled={isDeleting || docCount > 0}
                                   title={
                                      docCount > 0
                                         ? `Digunakan oleh ${docCount} dokumen, tidak dapat dihapus`
                                         : "Hapus klasifikasi"
                                   }
                                   className={cn(
                                      "p-2 rounded-xl transition-all cursor-pointer",
                                      docCount > 0
                                         ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                                         : "text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                                   )}
                                >
                                   {isDeleting ? (
                                      <Loader2 size={16} className="animate-spin text-red-500" />
                                   ) : (
                                      <Trash2 size={16} />
                                   )}
                                </button>
                             </div>
                          );
                       })}
                    </div>
                 )}
              </div>
           </div>

           {/* Password Section */}
           <div className="bg-white dark:bg-slate-900 rounded-[24px] sm:rounded-[32px] border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-5 sm:space-y-6 opacity-60">
              <div className="flex items-center gap-3">
                 <Lock size={24} className="text-primary" />
                 <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ubah Password</h3>
                    <p className="text-xs text-slate-500 font-medium tracking-tight">Perbarui kata sandi Anda secara berkala.</p>
                 </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center gap-3 text-slate-400 italic text-xs">
                 <AlertCircle size={16} />
                 <span>Fitur pengubahan password mandiri akan tersedia di Phase 2.</span>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
