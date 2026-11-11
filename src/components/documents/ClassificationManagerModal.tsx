"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  Tag,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Layers,
} from "lucide-react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

export interface ClassificationItem {
  id: string;
  name: string;
  level: string;
  createdAt?: string;
  _count?: {
    documents: number;
  };
}

interface ClassificationManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClassificationCreated?: (newClassification: ClassificationItem) => void;
  onClassificationsChanged?: () => void;
}

export default function ClassificationManagerModal({
  isOpen,
  onClose,
  onClassificationCreated,
  onClassificationsChanged,
}: ClassificationManagerModalProps) {
  const [list, setList] = useState<ClassificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchClassifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/documents/classifications");
      if (res.data?.data) {
        setList(res.data.data);
      }
    } catch (err: any) {
      console.error("Gagal memuat klasifikasi:", err);
      setError(err.response?.data?.message || "Gagal memuat daftar klasifikasi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setNewName("");
      setError(null);
      setSuccess(null);
      fetchClassifications();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const res = await api.post("/documents/classifications", {
        name: newName.trim(),
      });

      const created = res.data?.data;
      setSuccess(`Klasifikasi "${created.name}" berhasil ditambahkan.`);
      setNewName("");
      await fetchClassifications();

      if (onClassificationCreated && created) {
        onClassificationCreated(created);
      }
      if (onClassificationsChanged) {
        onClassificationsChanged();
      }

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menambahkan klasifikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: ClassificationItem) => {
    const docCount = item._count?.documents || 0;
    if (docCount > 0) {
      alert(`Klasifikasi "${item.name}" tidak dapat dihapus karena sedang digunakan oleh ${docCount} dokumen.`);
      return;
    }

    if (!confirm(`Hapus klasifikasi "${item.name}"?`)) return;

    try {
      setDeletingId(item.id);
      setError(null);
      setSuccess(null);

      await api.delete(`/documents/classifications/${item.id}`);
      setSuccess(`Klasifikasi "${item.name}" berhasil dihapus.`);
      await fetchClassifications();

      if (onClassificationsChanged) {
        onClassificationsChanged();
      }

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menghapus klasifikasi.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Layers size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Kelola Klasifikasi Surat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambah atau hapus data klasifikasi dokumen secara mandiri
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Tambah Baru */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form onSubmit={handleCreate} className="space-y-3">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Tambah Klasifikasi Baru
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Contoh: Kebendaharaan, Fatwa Khusus, dll."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={submitting}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !newName.trim()}
                className="px-4 py-2.5 bg-primary text-white font-semibold text-sm rounded-xl hover:bg-primary/95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-all shrink-0 shadow-sm shadow-primary/20"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                <span>Tambah</span>
              </button>
            </div>
          </form>

          {/* Feedback message */}
          {error && (
            <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </div>

        {/* List Klasifikasi Terdaftar */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Daftar Klasifikasi ({list.length})
            </span>
            {loading && <Loader2 size={14} className="animate-spin text-slate-400" />}
          </div>

          {loading && list.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 size={24} className="animate-spin" />
              <p className="text-xs">Memuat data klasifikasi...</p>
            </div>
          ) : list.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              Belum ada klasifikasi dokumen.
            </div>
          ) : (
            list.map((item) => {
              const docCount = item._count?.documents || 0;
              const isDeleting = deletingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition-all group"
                >
                  <div className="min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300">
                        {item.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                      <FileText size={12} />
                      <span>
                        {docCount > 0 ? `${docCount} dokumen terkait` : "Belum ada dokumen terkait"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={isDeleting || docCount > 0}
                      title={
                        docCount > 0
                          ? "Tidak dapat dihapus karena digunakan dokumen"
                          : "Hapus klasifikasi"
                      }
                      className={cn(
                        "p-2 rounded-xl transition-all",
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
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

