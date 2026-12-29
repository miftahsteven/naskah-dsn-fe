/**
 * Tampilan poin (daftar bernomor/bullet) seperti Word, KHUSUS template Surat Keluar Universal.
 * Editor dan gaya .letter-body-custom dipakai bersama template lain, karena itu aturan ini
 * memakai kelas tersendiri yang hanya dipasang saat template Universal dipilih.
 */
export const isUniversalTemplate = (id?: string | null) => id === "SK-UNIVERSAL" || id === "universal";

export const UNIVERSAL_LIST_CLASS = "universal-letter-list";

// Chrome membuat <ol> di dalam <p style="text-indent: 30px">, sehingga poin mewarisi alinea paragraf.
export const UNIVERSAL_LIST_CSS = `
  .${UNIVERSAL_LIST_CLASS} ol, .${UNIVERSAL_LIST_CLASS} ul, .${UNIVERSAL_LIST_CLASS} li, .${UNIVERSAL_LIST_CLASS} li p {
    text-indent: 0 !important;
  }
  .${UNIVERSAL_LIST_CLASS} li {
    padding-left: 8px !important;
  }
`;

const caretElement = (): HTMLElement | null => {
  const node = window.getSelection()?.anchorNode;
  return node instanceof HTMLElement ? node : node?.parentElement ?? null;
};

/**
 * Dipanggil saat Enter ditekan (sebelum browser memprosesnya). Enter pada poin kosong mengeluarkan
 * kursor dari daftar; paragraf baru itu diberi alinea yang sama dengan paragraf sebelum daftar,
 * supaya tetap beralinea setelah surat disimpan dan dicetak.
 */
export function keepParagraphIndentAfterList(editor: HTMLElement | null) {
  const item = caretElement()?.closest("li");
  if (!editor || !item || !editor.contains(item) || item.textContent?.trim()) return;

  let list: HTMLElement = item;
  for (let el = item.parentElement; el && el !== editor; el = el.parentElement) {
    if (el.tagName === "OL" || el.tagName === "UL") list = el;
  }
  const wrapper = list.parentElement?.closest<HTMLElement>("p");
  let before = (wrapper && editor.contains(wrapper) ? wrapper : list.previousElementSibling) as HTMLElement | null;
  // HTML tersimpan menyisakan <p></p> kosong di sekitar daftar.
  while (before && before !== wrapper && !before.textContent?.trim() && !before.style.textIndent) {
    before = before.previousElementSibling as HTMLElement | null;
  }
  const indent = before?.style.textIndent;
  if (!indent || parseFloat(indent) === 0) return;

  setTimeout(() => {
    let block = caretElement()?.closest<HTMLElement>("li, div, p");
    if (!block || block === editor || !editor.contains(block) || block.tagName === "LI") return;
    if (block.querySelector("ol, ul")) return;
    if (block.tagName === "DIV") {
      // Ukuran huruf di cetak/PDF diatur per <p>; <div> bawaan Chrome tampil lebih besar.
      const paragraph = document.createElement("p");
      paragraph.append(...Array.from(block.childNodes));
      block.replaceWith(paragraph);
      window.getSelection()?.collapse(paragraph, 0);
      block = paragraph;
    }
    block.style.textIndent = indent;
    block.style.textAlign = "justify";
    block.style.marginBottom = "8px";
    block.style.lineHeight = "1.35";
  }, 0);
}
