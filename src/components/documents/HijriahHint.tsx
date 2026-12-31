import { AlertCircle } from "lucide-react";
import { isHijriahMismatch, toHijriah } from "@/lib/hijriah";

interface HijriahHintProps {
  value: string;
  isoDate: string;
  onUse: (value: string) => void;
}

/** Keterangan di bawah kolom Tanggal (Hijriah): ejaan bebas, tanggal dicocokkan dengan kalender. */
export default function HijriahHint({ value, isoDate, onUse }: HijriahHintProps) {
  const correct = toHijriah(isoDate, value);
  if (!correct || !isHijriahMismatch(value, isoDate)) {
    return <p className="text-[10px] text-slate-400 ml-1 mt-1">Dihitung otomatis. Ejaan nama bulan boleh diubah.</p>;
  }
  return (
    <p className="text-[10px] text-amber-600 font-semibold ml-1 flex flex-wrap items-center gap-1 mt-1">
      <AlertCircle size={10} />
      Menurut kalender: {correct}
      <button type="button" onClick={() => onUse(correct)} className="underline font-bold cursor-pointer">
        Gunakan
      </button>
    </p>
  );
}
