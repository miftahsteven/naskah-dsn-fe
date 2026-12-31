"use client";

import React from "react";
import { X, ExternalLink, Download, FileText, Loader2, Printer, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import api, { getBaseUrl } from "@/lib/api";
import { getAssetUrl, getBasePath, cleanJobTitle } from "@/lib/utils";
import { resolveCertBlanko } from "@/lib/cert-ks";
import { useAuthStore } from "@/stores/auth.store";
import { downloadOfficialPdf, OFFICIAL_PDF_ERROR } from "@/lib/official-pdf";
import {
  loadEvidencePdfImages,
  generateAttachmentPagesHtml,
  openPrintWindow,
  ATTACHMENT_CSS,
  AttachmentImage,
  normalizeTeamListToOrderedList,
} from "@/lib/pdf-preview";

const HTML_PDF_PRIMARY_COLOR = '#2563eb';

interface DocumentReaderProps {
  title: string;
  fileUrl: string;
  docId?: string;
  isOpen: boolean;
  onClose: () => void;
}

const DocumentReader: React.FC<DocumentReaderProps> = ({ title, fileUrl, docId, isOpen, onClose }) => {
  const [htmlContent, setHtmlContent] = React.useState<string | null>(null);
  const [htmlContentWithSignatures, setHtmlContentWithSignatures] = React.useState<string | null>(null);
  const [attachmentPages, setAttachmentPages] = React.useState<AttachmentImage[]>([]);

  React.useEffect(() => {
    if (!isOpen) {
      setAttachmentPages([]);
    }
  }, [isOpen]);

  const [kopSuratBase64, setKopSuratBase64] = React.useState<string>("");
  const [bismillahBase64, setBismillahBase64] = React.useState<string>("");
  const [logoBase64, setLogoBase64] = React.useState<string>("");
  const [wqaUkasBase64, setWqaUkasBase64] = React.useState<string>("");
  const [certBgBase64, setCertBgBase64] = React.useState<string>("");
  const [kwitansiBgBase64, setKwitansiBgBase64] = React.useState<string>("");
  const [stempelBase64, setStempelBase64] = React.useState<string>("");
  const [bismillahCertBase64, setBismillahCertBase64] = React.useState<string>("");
  const [logoCertBase64, setLogoCertBase64] = React.useState<string>("");

  React.useEffect(() => {
    const toDataURL = (url: string): Promise<string> =>
      fetch(getAssetUrl(url))
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.blob();
        })
        .then(
          (blob) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            })
        );

    toDataURL("/images/kop-surat.png")
      .then(b64 => setKopSuratBase64(b64))
      .catch(err => console.warn("Failed to convert kop-surat to base64", err));
    toDataURL("/images/bismillah.svg")
      .then(b64 => setBismillahBase64(b64))
      .catch(err => console.warn("Failed to convert bismillah to base64", err));
    toDataURL("/images/logo-dsn.png")
      .then(b64 => setLogoBase64(b64))
      .catch(err => console.warn("Failed to convert logo to base64", err));
    toDataURL("/images/wqa-ukas.png")
      .then(b64 => setWqaUkasBase64(b64))
      .catch(err => console.warn("Failed to convert wqa-ukas to base64", err));
    toDataURL("/images/cert-ks-rs-bg.jpg")
      .then(b64 => setCertBgBase64(b64))
      .catch(err => console.warn("Failed to convert cert-ks-rs-bg to base64", err));
    toDataURL("/images/kwitansi-bg.jpg")
      .then(b64 => setKwitansiBgBase64(b64))
      .catch(err => console.warn("Failed to convert kwitansi-bg to base64", err));
    toDataURL("/images/stempel-dsn.png")
      .then(b64 => setStempelBase64(b64))
      .catch(err => console.warn("Failed to convert stempel-dsn to base64", err));
    toDataURL("/images/bismillah-cert.png")
      .then(b64 => setBismillahCertBase64(b64))
      .catch(err => console.warn("Failed to convert bismillah-cert to base64", err));
    toDataURL("/images/logo-dsn-cert.png")
      .then(b64 => setLogoCertBase64(b64))
      .catch(err => console.warn("Failed to convert logo-dsn-cert to base64", err));
  }, []);

  // Safely check properties to avoid errors when closed with empty props
  const safeFileUrl = fileUrl || "";
  const safeTitle = title || "";

  const BASE_URL = getBaseUrl();
  const builtUrl = safeFileUrl.startsWith("http://") || safeFileUrl.startsWith("https://")
    ? safeFileUrl
    : `${BASE_URL}/${safeFileUrl.startsWith("/") ? safeFileUrl.slice(1) : safeFileUrl}`;
  const [resolvedUrl, setResolvedUrl] = React.useState<string | null>(null);
  const [resolvedMimeType, setResolvedMimeType] = React.useState<string | null>(null);
  const fullUrl = resolvedUrl || builtUrl;

  const storeToken = useAuthStore((state) => state.accessToken);
  const token = storeToken || (typeof window !== 'undefined' ? (localStorage.getItem('accessToken') || (() => {
    try {
      return JSON.parse(localStorage.getItem('auth-storage') || '{}')?.state?.accessToken;
    } catch {
      return null;
    }
  })()) : null);

  const storeRefreshToken = useAuthStore((state) => state.refreshToken);
  const refreshToken = storeRefreshToken || (typeof window !== 'undefined' ? (localStorage.getItem('refreshToken') || (() => {
    try {
      return JSON.parse(localStorage.getItem('auth-storage') || '{}')?.state?.refreshToken;
    } catch {
      return null;
    }
  })()) : null);

  const isDetailEndpoint = builtUrl.includes('/api/documents/') && !builtUrl.endsWith('/download');
  const directUrl = isDetailEndpoint ? resolvedUrl : fullUrl;
  const effectiveUrl = directUrl || fullUrl;
  const lowerUrl = (safeFileUrl || '').toLowerCase();
  const lowerEffective = (effectiveUrl || '').toLowerCase();
  const lowerTitle = (safeTitle || '').toLowerCase();

  const isDocx = resolvedMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    || resolvedMimeType === 'application/msword'
    || lowerUrl.endsWith('.docx') || lowerUrl.endsWith('.doc')
    || lowerUrl.includes('.docx') || lowerUrl.includes('.doc')
    || lowerEffective.includes('.docx') || lowerEffective.includes('.doc')
    || lowerTitle.endsWith('.docx') || lowerTitle.endsWith('.doc')
    || lowerTitle.includes('.docx') || lowerTitle.includes('.doc');

  const isPdf = !isDocx && (
    resolvedMimeType === 'application/pdf'
    || lowerUrl.endsWith('.pdf')
    || lowerUrl.includes('.pdf')
    || lowerEffective.includes('.pdf')
    || lowerTitle.endsWith('.pdf')
    || lowerTitle.includes('.pdf')
  );

  const imageRegex = /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i;
  const isImage = !isDocx && !isPdf && (
    imageRegex.test(lowerUrl)
    || imageRegex.test(lowerEffective)
    || imageRegex.test(lowerTitle)
    || (resolvedMimeType?.startsWith('image/') ?? false)
  );

  const isHtml = !isDocx && !isPdf && !isImage && (
    resolvedMimeType === 'text/html'
    || lowerUrl.endsWith('.html') || lowerUrl.endsWith('.htm')
    || lowerEffective.includes('.html') || lowerEffective.includes('.htm')
    || lowerTitle.endsWith('.html') || lowerTitle.endsWith('.htm')
    || Boolean(docId)
    || safeFileUrl.includes('/api/documents/')
  );

  const isLocalhost = (effectiveUrl || '').includes('localhost') || (effectiveUrl || '').includes('127.0.0.1');

  let fullUrlWithToken = effectiveUrl;
  if (token && effectiveUrl && (effectiveUrl.startsWith("http://") || effectiveUrl.startsWith("https://"))) {
    const separator = effectiveUrl.includes('?') ? '&' : '?';
    fullUrlWithToken = `${effectiveUrl}${separator}token=${encodeURIComponent(token)}`;
    if (refreshToken) {
      fullUrlWithToken += `&refreshToken=${encodeURIComponent(refreshToken)}`;
    }
  }

  const appendQueryParam = (url: string, key: string, value: string) => {
    if (!url) return url;
    return `${url}${url.includes('?') ? '&' : '?'}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
  };

  const downloadFileName = isHtml
    ? `${safeTitle.replace(/[/\\?%*:|"<>]/g, '_').replace(/\.(html?|htm)$/i, '') || 'document'}.pdf`
    : safeTitle || 'document';

  const downloadUrl = isHtml ? appendQueryParam(fullUrlWithToken, 'pdf', '1') : fullUrlWithToken;
  const htmlPreviewUrl = isHtml ? appendQueryParam(fullUrlWithToken, 'preview', 'html') : fullUrlWithToken;

  const handleDownload = async (downloadUrl: string, filename: string) => {
    // PDF resmi Tilaka hanya untuk versi surat terbaru; server mencocokkan berkas yang sedang dibuka.
    const opened = safeFileUrl.match(/\/api\/documents\/([^/?#]+)(?:\/versions\/([^/?#]+))?(?:\/download)?(?:[?#].*)?$/);
    const officialDocId = opened?.[1] || docId;
    if (officialDocId) {
      try {
        if (await downloadOfficialPdf(officialDocId, filename, opened ? { versionId: opened[2] } : { fileUrl: safeFileUrl })) return;
      } catch (err) {
        console.error('Gagal mengunduh PDF resmi:', err);
        alert(OFFICIAL_PDF_ERROR);
        return;
      }
    }

    if (isHtml) {
      // Revert download process to enter print preview mode first so user can adjust page margins, scale, etc. before printing or saving as PDF
      const contentToPrint = htmlContentWithSignatures || htmlContent;
      if (contentToPrint) {
        const attachmentHtml = generateAttachmentPagesHtml(attachmentPages);
        openPrintWindow(contentToPrint, filename, attachmentHtml);
        return;
      }
    }

    try {
      const res = await api.get(downloadUrl, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Gagal mendownload berkas:', err);
      alert('Gagal mendownload berkas');
    }
  };

  const [blobUrl, setBlobUrl] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState<number>(100);
  const [rotation, setRotation] = React.useState<number>(0);

  const [docxReady, setDocxReady] = React.useState<boolean>(false);
  const [docxLoading, setDocxLoading] = React.useState<boolean>(false);
  const [docxError, setDocxError] = React.useState<string | null>(null);
  const docxContainerRef = React.useRef<HTMLDivElement>(null);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);
  const handlePrint = () => {
    if (isDocx && htmlContent) {
      const iframe = document.getElementById('docx-iframe') as HTMLIFrameElement;
      iframe?.contentWindow?.print();
      return;
    }
    if (isDocx && docxContainerRef.current) {
      window.print();
      return;
    }
    if (isHtml) {
      const contentToPrint = htmlContentWithSignatures || htmlContent;
      if (contentToPrint) {
        const attachmentHtml = generateAttachmentPagesHtml(attachmentPages);
        openPrintWindow(contentToPrint, downloadFileName, attachmentHtml);
        return;
      }
    }
    window.open(blobUrl || fullUrlWithToken, '_blank')?.print();
  };
  const [signatureRows, setSignatureRows] = React.useState<Array<{
    id: string;
    userId: string;
    fullName: string;
    jobTitle: string;
    signedAt: string;
    payload: string;
  }>>([]);
  const [signatureQrMap, setSignatureQrMap] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let cancelled = false;
    async function resolveDocFileUrl() {
      // Do not attempt to resolve if it is already a direct version download URL
      if (!builtUrl || !builtUrl.includes('/api/documents/') || builtUrl.includes('/versions/')) return;

      try {
        const detailUrl = builtUrl.replace(/\/download$/, '');
        const res = await api.get(detailUrl);
        if (cancelled) return;
        const json = res.data;

        const version = json?.data?.versions?.[0];
        const resolved = version?.fileUrl || json?.data?.fileUrl;
        const mimeType = version?.mimeType || json?.data?.mimeType;
        if (resolved) setResolvedUrl(resolved);
        if (mimeType) setResolvedMimeType(mimeType);
      } catch (err) {
        console.warn('Failed to resolve document detail to version URL:', err);
      }
    }
    resolveDocFileUrl();
    return () => { cancelled = true; };
  }, [builtUrl]);

  React.useEffect(() => {
    let cancelled = false;
    if (!builtUrl || !builtUrl.includes('/api/documents/')) return undefined;

    async function loadDocumentSignatures() {
      try {
        const detailUrl = builtUrl.replace(/\/download$/, '');
        const res = await api.get(detailUrl);
        if (cancelled) return;
        const json = res.data;

        const signatures = json?.data?.signatures || [];
        const workflowInstances = json?.data?.workflowInstances || json?.data?.workflow || [];
        const instancesList = Array.isArray(workflowInstances) ? workflowInstances : [workflowInstances];
        
        // Find penandatangan userIds from workflow steps
        const penandatanganUserIds: string[] = [];
        instancesList.forEach((wf: any) => {
          (wf?.steps || []).forEach((st: any) => {
            if (!st.roleId || st.roleId === 'PENANDATANGAN' || st.role === 'PENANDATANGAN') {
              if (st.userId) penandatanganUserIds.push(String(st.userId));
            }
          });
        });

        const basePath = getBasePath();
        const origin = typeof window !== 'undefined' && window.location.origin
          ? window.location.origin
          : 'https://amanah.dsnmui.or.id';
        const docIdentifier = docId || json?.data?.id || '';

        const rows: any[] = [];

        signatures
          .filter((s: any) => s.signedAt && (penandatanganUserIds.length === 0 || penandatanganUserIds.includes(String(s.userId))))
          .forEach((s: any) => {
            rows.push({
              id: String(s.id),
              userId: String(s.userId),
              fullName: s.user?.fullName || 'Penandatangan',
              jobTitle: cleanJobTitle(s.user?.jobTitle) || 'Penandatangan',
              signedAt: new Date(s.signedAt).toLocaleString('id-ID', {
                timeZone: 'Asia/Jakarta',
                dateStyle: 'long',
                timeStyle: 'short',
              }),
              payload: `${origin}${basePath}/verify/document/${s.documentId || docIdentifier}`,
            });
          });

        // Also check approved workflow steps as fallback signatures (PENANDATANGAN only)
        instancesList.forEach((wf: any) => {
          (wf?.steps || []).forEach((st: any) => {
            const isPenandatangan = !st.roleId || st.roleId === 'PENANDATANGAN' || st.role === 'PENANDATANGAN';
            if ((st.status === 'APPROVED' || st.status === 'SIGNED') && st.userId && isPenandatangan) {
              const exists = rows.some(r => r.userId === String(st.userId));
              if (!exists) {
                const signedDate = st.actionedAt || st.updatedAt || new Date();
                rows.push({
                  id: String(st.id),
                  userId: String(st.userId),
                  fullName: st.user?.fullName || 'Penandatangan',
                  jobTitle: cleanJobTitle(st.user?.jobTitle) || 'Penandatangan',
                  signedAt: new Date(signedDate).toLocaleString('id-ID', {
                    timeZone: 'Asia/Jakarta',
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }),
                  payload: `${origin}${basePath}/verify/document/${docIdentifier}`,
                });
              }
            }
          });
        });

        setSignatureRows(rows);

        const evidenceFiles = json?.data?.evidenceFiles || [];
        if (evidenceFiles.length > 0) {
          const mapped = evidenceFiles.map((f: any) => ({
            ...f,
            name: f.name || f.fileName || 'Lampiran.pdf',
            fileUrl: f.fileUrl || (f.id ? `${BASE_URL}/api/documents/${docIdentifier}/evidence/files/${f.id}/download` : undefined)
          }));
          loadEvidencePdfImages(mapped)
            .then((images) => {
              if (!cancelled) setAttachmentPages(images);
            })
            .catch((err) => {
              console.warn('Failed to load document attachments for viewer:', err);
              if (!cancelled) setAttachmentPages([]);
            });
        } else {
          setAttachmentPages([]);
        }
      } catch (err) {
        console.warn('Failed to load document signatures for viewer:', err);
      }
    }

    loadDocumentSignatures();
    return () => { cancelled = true; };
  }, [builtUrl, token]);

  React.useEffect(() => {
    if (!signatureRows.length) {
      setSignatureQrMap({});
      return undefined;
    }

    let cancelled = false;
    async function generateSignatureQrs() {
      try {
        const qrcode = await import('qrcode');
        const results = await Promise.all(signatureRows.map((row) =>
          qrcode.toDataURL(row.payload, {
            margin: 1,
            width: 180,
            color: { dark: '#0f172a', light: '#ffffff' },
          })
        ));

        if (cancelled) return;

        const qrMap: Record<string, string> = {};
        signatureRows.forEach((row, index) => {
          qrMap[row.id] = results[index];
        });
        setSignatureQrMap(qrMap);
      } catch (err) {
        console.warn('Failed to generate signature QR codes:', err);
      }
    }

    generateSignatureQrs();
    return () => { cancelled = true; };
  }, [signatureRows]);

  React.useEffect(() => {
    if (!isHtml || !htmlContent) {
      setHtmlContentWithSignatures(null);
      return;
    }

    let baseContent = htmlContent;
    if (baseContent.includes("Nama Tim") && !baseContent.includes("<ol")) {
      baseContent = baseContent.replace(
        /(<td[^>]*>\s*Nama\s+Tim\s*<\/td>\s*<td[^>]*>\s*:\s*<\/td>\s*<td[^>]*>)([\s\S]*?)(<\/td>)/gi,
        (_match, prefix, content, suffix) => prefix + normalizeTeamListToOrderedList(content) + suffix
      );
    }

    if (baseContent.includes('qr-signature-img') || baseContent.includes('alt="QR Signature"')) {
      let cleaned = baseContent.replace(/margin:\s*-12px\s+0\s+4px\s+0/gi, 'margin: 4px 0 4px 0');
      cleaned = cleaned.replace(/margin:\s*-?\d+px\s+0\s+\d+px\s+0\s*!important/gi, 'margin: 4px 0 4px 0 !important');
      setHtmlContentWithSignatures(cleaned);
      return;
    }

    if (!signatureRows.length || Object.keys(signatureQrMap).length !== signatureRows.length) {
      setHtmlContentWithSignatures(baseContent);
      return;
    }

    let enhanced = baseContent;
    if (!/<!doctype html>/i.test(enhanced)) enhanced = `<!doctype html>\n${enhanced}`;

    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Parse metadata from HTML
    let templateVariables: any = {};
    let penandatanganSteps: any[] = [];
    let metaData: any = {};
    const metaMatch = enhanced.match(/<script id="template-metadata" type="application\/json">\s*([\s\S]*?)\s*<\/script>/);
    if (metaMatch) {
      try {
        const meta = JSON.parse(metaMatch[1] || '{}');
        metaData = meta;
        templateVariables = meta.templateVariables || {};
        penandatanganSteps = (meta.steps || []).filter((st: any) => st.role === 'PENANDATANGAN');
      } catch (e) {
        console.warn("Failed to parse template metadata in reader:", e);
      }
    }

    const isUniversal = Boolean(
      metaData?.selectedTemplate === 'SK-UNIVERSAL' ||
      metaData?.selectedTemplate === 'universal' ||
      enhanced.includes('SK-UNIVERSAL') ||
      enhanced.includes('universal-letter-editor-content')
    );

    // Closing index (Demikian / Wassalamu'alaikum): signatures are strictly located after the letter closing
    const closingIndex = Math.min(
      enhanced.toLowerCase().indexOf('wassalamu') !== -1 ? enhanced.toLowerCase().indexOf('wassalamu') : Infinity,
      enhanced.toLowerCase().indexOf('demikian') !== -1 ? enhanced.toLowerCase().indexOf('demikian') : Infinity
    );

    // 1. Inject QR code into matching signature boxes in letter HTML
    signatureRows.forEach((row, rowIndex) => {
      const qrDataUrl = signatureQrMap[row.id];
      if (!qrDataUrl) return;

      const userLower = ((row.fullName || '') + ' ' + (row.jobTitle || '')).toLowerCase();
      const isWasik = userLower.includes('wasik') || (row.jobTitle || '').toLowerCase().includes('kepala sekretariat');
      const isExplicitApprover = metaData?.approverList?.some((a: any) => a.userId === row.userId);
      const isPenandatanganInList = metaData?.penandatanganList && metaData.penandatanganList.length > 0
        ? metaData.penandatanganList.some((p: any) => p.userId === row.userId)
        : (penandatanganSteps.length > 0 ? penandatanganSteps.some((st: any) => st.userId === row.userId) : true);

      // On SK-UNIVERSAL (and official outgoing letters): Pak Abdul Wasik is an approver, NOT a signer on the letter.
      // His barcode and name must NOT appear on the letter.
      if (isUniversal && (isWasik || isExplicitApprover || !isPenandatanganInList)) {
        return;
      }

      const signerIndex = penandatanganSteps.length > 0
        ? penandatanganSteps.findIndex((st: any) => st.userId === row.userId)
        : rowIndex;

      if (isUniversal && penandatanganSteps.length > 0 && signerIndex === -1) {
        return;
      }
      const isNameMatch = (userName: string, targetName: string) => {
        if (!userName || !targetName) return false;
        const cleanTokens = (str: string) => str
          .toLowerCase()
          .replace(/\b(dr|kh|prof|drs|h|lc|phd|ma|sh|mag|msi|ir|se|ag|mb|mba)\b\.?/gi, '')
          .replace(/[^a-z0-9]/g, ' ')
          .trim()
          .split(/\s+/)
          .filter(t => t.length >= 3);
        const uTokens = cleanTokens(userName);
        const tTokens = cleanTokens(targetName);
        if (uTokens.length === 0 || tTokens.length === 0) return false;
        return uTokens.some(ut => tTokens.includes(ut));
      };

      const targetKetua = templateVariables?.namaKetua || templateVariables?.namaKiri;
      const targetSekretaris = templateVariables?.namaSekretaris || templateVariables?.namaKanan;
      const targetSingle = templateVariables?.namaPenandatangan;

      const isUserKetua = Boolean(
        (targetKetua && isNameMatch(row.fullName || '', targetKetua)) ||
        userLower.includes('cholil') || userLower.includes('nafis') || userLower.includes('adiwarman') || userLower.includes('hasanuddin') ||
        (/ketua|ketum/i.test(row.jobTitle || '') && !/wakil|sekretaris/i.test(row.jobTitle || ''))
      );

      const isUserSekretaris = Boolean(
        (targetSekretaris && isNameMatch(row.fullName || '', targetSekretaris)) ||
        userLower.includes('amirsyah') || userLower.includes('tambunan') || userLower.includes('asrori') || userLower.includes('anwar abbas') ||
        (/sekretaris|sekjen/i.test(row.jobTitle || '') && !/wakil\s*ketua/i.test(row.jobTitle || ''))
      );

      const isUserSingle = Boolean(targetSingle && isNameMatch(row.fullName || '', targetSingle));

      // Build comprehensive candidates list for matching
      const candidates: string[] = [];
      if (row.fullName) {
        candidates.push(row.fullName);
        const cleanName = row.fullName
          .replace(/\b(Dr|K\.?H|Prof|Drs|H|Lc|Ph\.?D|M\.?A|S\.?H|M\.?Si|Ir|M\.?Ag|S\.?Ag|S\.?E)\b\.?/gi, '')
          .replace(/[\s,.]+/g, ' ')
          .trim();
        if (cleanName && cleanName.length >= 3) {
          candidates.push(cleanName);
        }
      }

      // ONLY add designated role target names if this signer actually matches that role
      if (isUserKetua) {
        if (targetKetua) candidates.push(targetKetua);
        candidates.push("CHOLIL NAFIS");
        candidates.push("ADIWARMAN");
        candidates.push("HASANUDDIN");
      } else if (isUserSekretaris) {
        if (targetSekretaris) candidates.push(targetSekretaris);
        candidates.push("AMIRSYAH TAMBUNAN");
        candidates.push("ASRORI KARNI");
        candidates.push("ANWAR ABBAS");
      } else if (isUserSingle) {
        if (targetSingle) candidates.push(targetSingle);
      }

      let bestMatch: { m: RegExpExecArray, cand: string, score: number, index: number } | null = null;

      for (const cand of candidates) {
        const tokens = cand
          .split(/[\s,.]+/)
          .filter((t: string) => t.length >= 3 && !/^(dr|kh|prof|drs|h|lc|phd|ma|sh|mag|msi|ir|se|ag)$/i.test(t));
        if (tokens.length > 0) {
          const patternStr = tokens.map((t: string) => escapeRegExp(t)).join('[\\s\\S]{0,80}?');
          const nameRegex = new RegExp(patternStr, 'gi');
          let m: RegExpExecArray | null;

          while ((m = nameRegex.exec(enhanced)) !== null) {
            const prefix = enhanced.substring(0, m.index);
            
            if (prefix.lastIndexOf('<script') > prefix.lastIndexOf('</script>') ||
                prefix.lastIndexOf('<style') > prefix.lastIndexOf('</style>')) {
              continue;
            }

            const wideSlice = prefix.slice(Math.max(0, prefix.length - 600));
            const closeSlice = prefix.slice(Math.max(0, prefix.length - 200));

            let score = 0;
            // Signatures are strictly located after the letter closing (Demikian / Wassalamu'alaikum)
            if (closingIndex !== Infinity && m.index < closingIndex) score -= 200;
            if (/Lampiran\s+[0-9I|IVX]+/i.test(prefix)) score -= 100;
            if (/Wakil\s*(?:Ketua|Sekretaris)\s*:/i.test(wideSlice)) score -= 100;
            if (/:\s*(<[^>]+>\s*)*$/.test(closeSlice) || /:\s*$/.test(prefix.trim())) score -= 100;
            if (/<li[^>]*>/i.test(closeSlice) && !/<\/li>/i.test(closeSlice)) score -= 50;
            if (/<blockquote/i.test(closeSlice) && !/<\/blockquote>/i.test(closeSlice)) score -= 50;

            if (/(?:Ketua|Sekretaris|Direktur|Pimpinan|Kepala|Menyetujui|Mengetahui|Ketum|Sekjen)/i.test(wideSlice)) score += 30;
            if (/(?:<br\s*\/?>\s*){2,}/i.test(wideSlice)) score += 15;
            if (/margin-bottom:\s*\d{2,}px/i.test(wideSlice)) score += 25;
            if (/<div[^>]*style="[^"]*height:\s*\d{2,}px/i.test(wideSlice)) score += 25;
            if (/<!--\s*QR_CODE_TTE_PLACEHOLDER\s*-->/i.test(wideSlice)) score += 30;

            if (row.jobTitle) {
              const rRegex = new RegExp(escapeRegExp(row.jobTitle), 'i');
              if (rRegex.test(wideSlice)) score += 20;
            }

            if (!bestMatch || score > bestMatch.score) {
              bestMatch = { m, cand, score, index: m.index };
            }
          }
        }
      }

      const qrImageHtml = `<div style="text-align:left; margin:4px 0 4px 0; line-height:1; display:block; position:relative; width:60px; height:60px;"><img src="${qrDataUrl}" alt="QR Signature" class="qr-signature-img" style="width:60px !important; height:60px !important; min-width:60px !important; min-height:60px !important; object-fit:contain !important; display:block !important; position:absolute; top:0; left:0; z-index:1;" /><img src="${BASE_URL}/images/logo-dsn.png" alt="Logo" style="width:16px !important; height:16px !important; position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); z-index:2; background:#fff; border-radius:50%; padding:2px; object-fit:contain; border:1px solid #1F3F23;" /></div>`;

      if (bestMatch && bestMatch.score > 0) {
        // Strict guard: signature match must NOT be located before letter closing
        if (closingIndex !== Infinity && bestMatch.m.index < closingIndex) {
          return;
        }

        const matchIndex = bestMatch.m.index;
        const prefix = enhanced.substring(0, matchIndex);

        const lastOpenTagIndex = prefix.lastIndexOf('<');
        let targetIndex = matchIndex;
        if (lastOpenTagIndex !== -1) {
          const tagSub = prefix.substring(lastOpenTagIndex);
          if (/^<(div|p|u|b|strong|span)[^>]*>/i.test(tagSub)) {
            targetIndex = lastOpenTagIndex;
          }
        }

        const realPrefix = enhanced.substring(0, targetIndex);
        let suffix = enhanced.substring(targetIndex);
        suffix = suffix.replace(/^([^>]+style="[^"]*)(?:margin-top|padding-top):\s*\d+px;?/i, "$1margin-top: 2px;");

        const sliceLen = Math.min(600, realPrefix.length);
        const prefixBase = realPrefix.slice(0, realPrefix.length - sliceLen);
        const lastSlice = realPrefix.slice(realPrefix.length - sliceLen);

        if (lastSlice.includes('qr-signature-img')) {
          return;
        }

        if (/(<div[^>]*style="[^"]*height:\s*\d+px[^"]*"[^>]*>\s*<\/div>)/gi.test(lastSlice)) {
          const updatedSlice = lastSlice.replace(/(<div[^>]*style="[^"]*height:\s*\d+px[^"]*"[^>]*>\s*<\/div>)/gi, qrImageHtml);
          enhanced = prefixBase + updatedSlice + suffix;
        } else if (/<!--\s*QR_CODE_TTE_PLACEHOLDER\s*-->/gi.test(lastSlice)) {
          const updatedSlice = lastSlice.replace(/<!--\s*QR_CODE_TTE_PLACEHOLDER\s*-->/gi, qrImageHtml);
          enhanced = prefixBase + updatedSlice + suffix;
        } else if (/margin-bottom:\s*\d+px/i.test(lastSlice)) {
          const updatedSlice = lastSlice.replace(/margin-bottom:\s*\d+px/gi, 'margin-bottom: 4px');
          enhanced = prefixBase + updatedSlice + qrImageHtml + suffix;
        } else {
          const lastBrMatches = [...lastSlice.matchAll(/(?:<br\s*\/?>\s*){2,}/gi)];
          if (lastBrMatches.length > 0) {
            const lastBrMatch = lastBrMatches[lastBrMatches.length - 1];
            if (lastBrMatch && typeof lastBrMatch.index === 'number') {
              const bPrefix = lastSlice.substring(0, lastBrMatch.index);
              const bSuffix = lastSlice.substring(lastBrMatch.index + lastBrMatch[0].length);
              const updatedSlice = bPrefix + qrImageHtml + bSuffix;
              enhanced = prefixBase + updatedSlice + suffix;
            }
          }
          // Do not fallback to blind prepending before arbitrary paragraph text
        }
      } else {
        // Safe Role-based Fallback: Only inject if signer matches Ketua, Sekretaris, or Single
        if (!isUserKetua && !isUserSekretaris && !isUserSingle) {
          return;
        }

        const isKetua = isUserKetua && !isUserSekretaris;
        const targetRole = isKetua
          ? '(?:Ketua|Menyetujui|Ketum)'
          : (isUserSekretaris ? '(?:Sekretaris|Mengetahui|Sekjen)' : '(?:Ketua|Direktur|Pimpinan|Kepala|Menyetujui|Bendahara)');

        const lampiranMatch = enhanced.match(/Lampiran\s+[0-9I|IVX]+/i);
        const lampiranIndex = lampiranMatch ? lampiranMatch.index : -1;
        const searchContent = lampiranIndex !== -1 ? enhanced.substring(0, lampiranIndex) : enhanced;

        const roleRegex = new RegExp(`(${targetRole}\\s*,?\\s*(?:<[^>]+>|\\s)*?)(?:<div[^>]*style="[^"]*height:[^"]*"[^>]*>\\s*<\\/div>|(?:<br\\s*\\/?>\\s*){2,})`, 'i');
        const roleMatch = roleRegex.exec(searchContent);
        if (roleMatch) {
          const idx = roleMatch.index;
          const matchLen = roleMatch[0].length;
          const p = enhanced.substring(0, idx);
          const s = enhanced.substring(idx + matchLen);
          enhanced = p + roleMatch[1] + qrImageHtml + s;
        }
      }
    });

    // Inject CSS rules to scale down large logo images in the letterhead and guarantee QR code display
    const imageStyle = `
      <style id="amanah-kop-styles">
        @page {
          size: A4;
          margin-top: 10mm !important;
          margin-bottom: 12mm !important;
          margin-left: 10mm !important;
          margin-right: 10mm !important;
        }
        .letter-body-wrapper {
          margin-left: 15mm !important;
          margin-right: 10mm !important;
        }
        .kop-surat img:not(.kop-surat-img):not([alt*="Kop Surat"]):not([alt*="Bismillah"]):not([src*="bismillah"]):not(.bismillah-img), 
        td img:not(.qr-signature-img):not(.kop-surat-img):not([alt*="Kop Surat"]):not([alt*="Bismillah"]):not([src*="bismillah"]):not(.bismillah-img) {
          max-width: 75px !important;
          max-height: 90px !important;
          height: auto !important;
          width: auto !important;
          display: inline-block !important;
          vertical-align: middle !important;
        }
        .kop-surat-img, img[alt*="Kop Surat"] {
          width: 100% !important;
          max-width: 100% !important;
          height: auto !important;
          display: block !important;
          margin: 0 auto !important;
        }
        img[src*="bismillah"], img[alt*="Bismillah"], .bismillah-img {
          width: 260px !important;
          max-width: 45% !important;
          height: auto !important;
          max-height: 48px !important;
          display: block !important;
          margin: 8px auto 14px auto !important;
          object-fit: contain !important;
          filter: brightness(0) !important;
        }
        img.qr-signature-img {
          width: 60px !important;
          height: 60px !important;
          max-width: 60px !important;
          max-height: 60px !important;
          min-width: 60px !important;
          min-height: 60px !important;
          display: inline-block !important;
          object-fit: contain !important;
        }
        div[style*="width: 60px"][style*="height: 60px"],
        div[style*="width: 70px"][style*="height: 70px"] {
          margin: 4px 0 4px 0 !important;
          width: 60px !important;
          height: 60px !important;
        }
        /* Signature table spacing */
        table[style*="margin-top: 14px"],
        table[style*="margin-top: 15px"],
        table[style*="margin-top: 24px"],
        table[style*="margin-top: 30px"] {
          margin-top: 4px !important;
          page-break-inside: avoid !important;
        }
        /* Master Print Layout Table */
        table.master-page-table {
          width: 100% !important;
          border-collapse: collapse !important;
          border: none !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        table.master-page-table > tbody > tr > td {
          padding: 0 !important;
          border: none !important;
          vertical-align: top !important;
        }
        table.master-page-table > tfoot > tr > td {
          height: 10mm !important;
          padding: 0 !important;
          border: none !important;
        }
        /* Eliminate unwanted horizontal lines / borders on page break sections */
        hr { display: none !important; }
        div[style*="border-top: 1px solid #000000"],
        div[style*="border-top:1px solid #000000"],
        div[style*="border-top: 1px solid black"],
        div[style*="border-top:1px solid black"],
        div[style*="border-top: 1px solid #000"],
        div[style*="border-top:1px solid #000"] {
          border-top: none !important;
          padding-top: 0 !important;
        }
        /* Official TTE Footer */
        @media screen {
          body {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
          }
          .master-page-table {
            max-width: 794px !important;
            width: 100% !important;
            margin: 0 auto !important;
            padding: 10mm 10mm 12mm 10mm !important;
            background: #ffffff !important;
            box-shadow: 0 2px 10px rgba(0,0,0,0.06);
            box-sizing: border-box !important;
            order: 1 !important;
          }
          .amanah-letter-footer {
            display: table !important;
            order: 2 !important;
            width: 100% !important;
            max-width: 794px !important;
            margin: 16px auto 20px auto !important;
            padding: 0 10mm !important;
            box-sizing: border-box !important;
          }
        }
        @media print {
          .master-page-table {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
          }
          tfoot {
            display: table-footer-group !important;
          }
          .amanah-letter-footer {
            display: table !important;
            position: fixed !important;
            bottom: 4mm !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            background: #ffffff !important;
            z-index: 99999 !important;
          }
        }
      </style>
    `;
    if (!enhanced.includes('certificate-sheet') && !enhanced.includes('cert-page') && !enhanced.includes('kwitansi-card')) {
      if (enhanced.includes('</head>')) {
        enhanced = enhanced.replace('</head>', `${imageStyle}\n</head>`);
      } else {
        enhanced = `<head>${imageStyle}</head>${enhanced}`;
      }
    }

    if (attachmentPages.length > 0) {
      const attHtml = generateAttachmentPagesHtml(attachmentPages);
      const injection = `\n<style>${ATTACHMENT_CSS}</style>\n${attHtml}\n`;
      if (enhanced.includes('</body>')) {
        enhanced = enhanced.replace('</body>', `${injection}</body>`);
      } else {
        enhanced = `${enhanced}${injection}`;
      }
    }

    setHtmlContentWithSignatures(enhanced);
  }, [isHtml, htmlContent, signatureRows, signatureQrMap, attachmentPages]);

  const [renderError, setRenderError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen && isHtml) {
      setHtmlContent(null);
      setRenderError(null);

      // Extract document ID from docId prop or builtUrl API path
      const extractedDocId = docId 
        || builtUrl.match(/\/api\/documents\/([^/?]+)/)?.[1];

      const targetFetchUrl = (extractedDocId && !extractedDocId.startsWith('file-')) 
        ? `${BASE_URL}/api/documents/${encodeURIComponent(extractedDocId)}/render`
        : htmlPreviewUrl;

      if (!targetFetchUrl) return;

      api.get(targetFetchUrl, { responseType: 'text' })
        .then(res => {
          let text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
          if (text.trim().startsWith('{') && text.includes('"error"')) {
            try {
              const errObj = JSON.parse(text);
              if (errObj.message) {
                setRenderError(errObj.message);
                return;
              }
            } catch (_) {}
          }
          const FOOTER_HTML = `<table class="amanah-letter-footer" style="width: 100%; border-collapse: collapse; font-family: Arial, sans-serif;">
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

          let processed = text;
          if (kopSuratBase64) {
            processed = processed.replace(/src=["'][^"']*kop-surat\.png["']/gi, `src="${kopSuratBase64}" class="kop-surat-img"`);
            processed = processed.replace(/(\\?\${HEADER_HTML}|\${HEADER_HTML})/g, `<div style="text-align: center; margin-bottom: 4px; margin-left: 0; margin-right: 0; padding-top: 0;">
    <img src="${kopSuratBase64}" alt="Kop Surat DSN-MUI" class="kop-surat-img" style="width: 100%; max-width: 100%; height: auto; display: block; margin: 0 auto;" />
  </div>
  <div style="text-align: center; margin-top: 8px; margin-bottom: 14px;">
    <img src="${bismillahBase64 || getAssetUrl('/images/bismillah.svg')}" alt="Bismillah" style="width: 260px; max-width: 45%; height: auto; max-height: 48px; object-fit: contain; filter: brightness(0); display: block; margin: 8px auto 14px auto;" />
  </div>`);
          }
          processed = processed.replace(/border-top:\s*1px\s*solid\s*#000000;?/gi, 'border-top: none;');
          processed = processed.replace(/border-top:\s*1px\s*solid\s*black;?/gi, 'border-top: none;');
          processed = processed.replace(/border-top:\s*1px\s*solid\s*#000;?/gi, 'border-top: none;');
          processed = processed.replace(/<table class="amanah-letter-footer"[\s\S]*?<\/table>/gi, '');
          processed = processed.replace(/(\\?\${FOOTER_HTML}|\${FOOTER_HTML})/g, '');
          if (bismillahBase64) {
            processed = processed.replace(/src=["'][^"']*bismillah\.svg["']/gi, `src="${bismillahBase64}"`);
          }
          if (logoBase64) {
            processed = processed.replace(/src=["'][^"']*logo-dsn\.png["']/gi, `src="${logoBase64}"`);
          }
          if (wqaUkasBase64) {
            processed = processed.replace(/src=["'][^"']*wqa-ukas\.png["']/gi, `src="${wqaUkasBase64}"`);
          }
          processed = processed.replace(/(<img[^>]*(?:bismillah|Bismillah)[^>]*style=["'])([^"']*)(["'])/gi, (match, p1, p2, p3) => {
            let cleanStyle = p2.replace(/height:\s*[^;]+;?/gi, '').replace(/max-height:\s*[^;]+;?/gi, '').replace(/width:\s*[^;]+;?/gi, '').replace(/max-width:\s*[^;]+;?/gi, '').trim();
            return `${p1}${cleanStyle ? cleanStyle + '; ' : ''}width: 260px; max-width: 45%; height: auto; max-height: 48px; margin: 8px auto 14px auto;${p3}`;
          });
          processed = processed.replace(
            /(<!--\s*SALAM\s*PENUTUP\s*-->[\s\S]*?<p[^>]*>)\s*[Aa]ssalamu([’'‘`]?alaikum\s+Warahmatullah\s+Wabarakatuh[\.,]?)\s*(<\/p>)/gi,
            '$1Wassalamu’alaikum Warahmatullah Wabarakatuh.$3'
          );
          processed = processed.replace(
            /(<p[^>]*>)\s*[Aa]ssalamu([’'‘`]?alaikum\s+Warahmatullah\s+Wabarakatuh)\.\s*(<\/p>)/gi,
            '$1Wassalamu’alaikum Warahmatullah Wabarakatuh.$3'
          );
          processed = processed.replace(/font-size:\s*11pt/gi, 'font-size: 10.5pt');

          const isKwitansi = processed.includes('kwitansi-card') || /kwitansi-bg/i.test(processed);
          if (isKwitansi) {
            if (kwitansiBgBase64) {
              processed = processed
                .replace(/(\\?\${KWITANSI_BG}|\${KWITANSI_BG})/g, kwitansiBgBase64)
                .replace(/url\(['"]?[^'"]*kwitansi-bg\.jpg['"]?\)/gi, `url('${kwitansiBgBase64}')`)
                .replace(/src=["'][^"']*kwitansi-bg\.jpg["']/gi, 'src="' + kwitansiBgBase64 + '"');
            } else {
              processed = processed.replace(/\/images\/kwitansi-bg\.jpg/g, getAssetUrl('/images/kwitansi-bg.jpg'));
            }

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
      background: #f1f5f9 !important;
    }
    .kwitansi-card {
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
      border-radius: 4px !important;
    }
  }
  @media print {
    @page {
      size: 240mm 106mm !important;
      margin: 0 !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: transparent !important;
    }
    .kwitansi-card {
      box-shadow: none !important;
      border-radius: 0 !important;
    }
  }
</style>
<script>
  function autoFitKwitansi() {
    const card = document.querySelector('.kwitansi-card');
    if (!card) return;
    const cardW = 907.09; // 240mm at 96dpi
    const cardH = 400.63; // 106mm at 96dpi
    const padding = 28;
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
</script>
`;
            if (processed.includes('</head>')) {
              processed = processed.replace('</head>', `${kwitansiFitInjection}\n</head>`);
            } else {
              processed = `${kwitansiFitInjection}\n${processed}`;
            }

            setHtmlContent(processed);
            return;
          }

          const isCert = processed.includes('certificate-sheet') || processed.includes('cert-page') || /size:\s*A4\s*landscape/i.test(processed);
          if (isCert) {
            processed = resolveCertBlanko(processed);
            if (certBgBase64) {
              processed = processed
                .replace(/(\\?\${CERT_KS_RS_BG}|\${CERT_KS_RS_BG})/g, certBgBase64)
                .replace(/url\(['"]?[^'"]*cert-ks-rs-bg\.jpg['"]?\)/gi, `url('${certBgBase64}')`)
                .replace(/src=["'][^"']*cert-ks-rs-bg\.jpg["']/gi, 'src="' + certBgBase64 + '"');
            } else {
              processed = processed.replace(/\/images\/cert-ks-rs-bg\.jpg/g, getAssetUrl('/images/cert-ks-rs-bg.jpg'));
            }
            if (bismillahCertBase64) {
              processed = processed.replace(/src=["'][^"']*bismillah-cert\.png["']/gi, `src="${bismillahCertBase64}"`);
            } else {
              processed = processed.replace(/\/images\/bismillah-cert\.png/g, getAssetUrl('/images/bismillah-cert.png'));
            }
            if (logoCertBase64) {
              processed = processed.replace(/src=["'][^"']*logo-dsn-cert\.png["']/gi, `src="${logoCertBase64}"`);
            } else {
              processed = processed.replace(/\/images\/logo-dsn-cert\.png/g, getAssetUrl('/images/logo-dsn-cert.png'));
            }
            // Ensure stempel is removed from certificate
            processed = processed
              .replace(/src=["'][^"']*stempel-dsn\.png["']/gi, '')
              .replace(/<img[^>]*stempel-dsn[^>]*>/gi, '');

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
      margin: 0 auto !important;
      transform-origin: center center !important;
      box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.06) !important;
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
    const certW = 1122.52; // 297mm at 96dpi
    const certH = 793.70;  // 210mm at 96dpi
    const padding = 28;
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
</script>
`;
            if (processed.includes('</head>')) {
              processed = processed.replace('</head>', `${certFitInjection}\n</head>`);
            } else {
              processed = `${certFitInjection}\n${processed}`;
            }

            setHtmlContent(processed);
            return;
          }

          // Extract body content and wrap in master-page-table
          let headPart = '';
          let bodyInner = processed;
          if (processed.includes('<body')) {
            const headEnd = processed.indexOf('<body');
            headPart = processed.substring(0, headEnd);
            const bodyStart = processed.indexOf('>', headEnd) + 1;
            const bodyEnd = processed.lastIndexOf('</body>');
            bodyInner = processed.substring(bodyStart, bodyEnd !== -1 ? bodyEnd : undefined);
          }

          if (bodyInner.includes('master-page-table')) {
            bodyInner = bodyInner
              .replace(/<table class="master-page-table"[\s\S]*?<tbody>\s*<tr>\s*<td>/gi, '')
              .replace(/<\/td>\s*<\/tr>\s*<\/tbody>\s*<tfoot>[\s\S]*?<\/tfoot>\s*<\/table>/gi, '');
          }

          // Auto-wrap body in letter-body-wrapper if not already present
          if (!bodyInner.includes('letter-body-wrapper')) {
            const bismillahEndRegex = /(<img[^>]*(?:bismillah|Bismillah)[^>]*>[\s\S]*?<\/div>)/i;
            const bismillahMatch = bismillahEndRegex.exec(bodyInner);
            if (bismillahMatch) {
              const cutIndex = bismillahMatch.index + bismillahMatch[0].length;
              const headerPart = bodyInner.substring(0, cutIndex);
              const restPart = bodyInner.substring(cutIndex);
              bodyInner = `${headerPart}\n<div class="letter-body-wrapper" style="margin-left: 15mm; margin-right: 10mm;">\n${restPart}\n</div>`;
            }
          }

          const wrappedBody = `
          ${FOOTER_HTML}
          <table class="master-page-table">
            <tbody>
              <tr>
                <td>
                  ${bodyInner}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td>
                  <div style="height: 10mm;"></div>
                </td>
              </tr>
            </tfoot>
          </table>
          `;

          if (headPart) {
            processed = `${headPart}<body>\n${wrappedBody}\n</body>\n</html>`;
          } else {
            processed = `${wrappedBody}`;
          }

          setHtmlContent(processed);
        })
        .catch(err => {
          console.error("Failed to load HTML:", err);
          setRenderError(err?.response?.data?.message || err?.message || "Gagal memuat pratinjau dokumen");
        });
    }
  }, [isOpen, isHtml, htmlPreviewUrl, docId, builtUrl, BASE_URL, token, kopSuratBase64, bismillahBase64, logoBase64, wqaUkasBase64]);

  // Render DOCX in-browser using docx-preview (native Word layout) with mammoth HTML fallback
  React.useEffect(() => {
    if (!(isOpen && isDocx && directUrl)) return undefined;

    let cancelled = false;
    setDocxLoading(true);
    setDocxError(null);
    setDocxReady(false);
    setHtmlContent(null);

    api.get(directUrl, { responseType: 'arraybuffer' })
      .then((res) => {
        return res.data;
      })
      .then(async (arrayBuffer) => {
        if (cancelled) return;

        // 1. Try docx-preview for high-fidelity native Word styling
        try {
          const docx = await import('docx-preview');
          if (docxContainerRef.current) {
            docxContainerRef.current.innerHTML = '';
            await docx.renderAsync(arrayBuffer, docxContainerRef.current, undefined, {
              className: 'docx-preview-root',
              inWrapper: true,
              ignoreWidth: false,
              ignoreHeight: false,
              breakPages: true,
              renderHeaders: true,
              renderFooters: true,
            });
            if (cancelled) return;
            setDocxReady(true);
            setDocxLoading(false);
            return;
          }
        } catch (err) {
          console.warn('docx-preview failed, attempting mammoth fallback:', err);
        }

        // 2. Fallback to mammoth for converting DOCX to HTML
        try {
          const mammoth = await import('mammoth');
          const result = await mammoth.convertToHtml({ arrayBuffer });
          if (cancelled) return;
          const styledMammothHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                  line-height: 1.6;
                  color: #1e293b;
                  background-color: #f8fafc;
                  padding: 30px 16px;
                  margin: 0;
                }
                .docx-container {
                  background: #ffffff;
                  max-width: 850px;
                  margin: 0 auto;
                  padding: 48px;
                  border-radius: 12px;
                  box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.08);
                  border: 1px solid #e2e8f0;
                  min-height: 800px;
                }
                h1, h2, h3, h4, h5, h6 { color: #0f172a; margin-top: 1.5em; margin-bottom: 0.5em; font-weight: 700; }
                p { margin-top: 0; margin-bottom: 1em; }
                table { border-collapse: collapse; width: 100%; margin: 1.5em 0; font-size: 13px; }
                th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
                th { background-color: #f1f5f9; font-weight: 600; }
                img { max-width: 100%; height: auto; }
                ul, ol { padding-left: 24px; margin-bottom: 1em; }
              </style>
            </head>
            <body>
              <div class="docx-container">
                ${result.value}
              </div>
            </body>
            </html>
          `;
          setHtmlContent(styledMammothHtml);
          setDocxReady(true);
          setDocxLoading(false);
        } catch (err2: any) {
          if (cancelled) return;
          console.error('All DOCX conversions failed:', err2);
          setDocxError(err2.message || 'Gagal memproses dokumen Word');
          setDocxLoading(false);
        }
      })
      .catch((fetchErr: any) => {
        if (cancelled) return;
        console.error('Failed to fetch DOCX for preview:', fetchErr);
        setDocxError(fetchErr.message || 'Gagal mengunduh file untuk pratinjau');
        setDocxLoading(false);
      });

    return () => {
      cancelled = true;
      setDocxReady(false);
      setDocxLoading(false);
      setDocxError(null);
      setHtmlContent(null);
    };
  }, [isOpen, isDocx, directUrl, token]);

  // Fetch PDF as blob when protected by auth or to avoid CORS issues; create object URL for object/iframe
  React.useEffect(() => {
    if (!(isOpen && isPdf && directUrl)) return undefined;

    let cancelled = false;
    let objectUrl: string | null = null;

    setBlobUrl(null);

    api.get(directUrl, { responseType: 'blob' })
      .then(res => {
        if (cancelled) return;
        const blob = res.data;
        const pdfBlob = blob instanceof Blob ? blob : new Blob([blob], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(objectUrl);
      })
      .catch(err => {
        console.warn("Failed to load PDF blob, native viewer will use direct URL fallback:", err);
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setBlobUrl(null);
    };
  }, [isOpen, isPdf, directUrl, token]);

  if (!isOpen) return null;

  // Use Google Docs viewer or Microsoft Office Online Viewer for Office documents
  // Note: These public viewer APIs require the file URL to be publicly accessible from the internet.
  const viewerUrl = isDocx
    ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fullUrlWithToken)}`
    : fullUrlWithToken;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-0 sm:p-4 md:p-8">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      {/* Reader Container */}
      <div className="relative w-full h-full max-w-6xl bg-white dark:bg-slate-950 rounded-none sm:rounded-[32px] flex flex-col shadow-2xl animate-in zoom-in-95 duration-500 overflow-hidden">

        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 z-10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <FileText size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate pr-4">{title}</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Document Reader — Amanah Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isImage && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl mr-1">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut size={16} />
                </button>
                <span className="text-[11px] font-bold px-1.5 text-slate-700 dark:text-slate-200">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
                  title="Putar Gambar"
                >
                  <RotateCw size={16} />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="p-2.5 text-slate-400 hover:text-primary hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
              title="Cetak Dokumen"
            >
              <Printer size={18} />
            </button>
            <a
              href={blobUrl || fullUrlWithToken}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 text-slate-400 hover:text-primary hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
              title="Buka di tab baru"
            >
              <ExternalLink size={18} />
            </a>
            <button
              type="button"
              onClick={() => handleDownload(downloadUrl, downloadFileName)}
              className="p-2.5 text-slate-400 hover:text-primary hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
              title={isHtml ? 'Cetak / Unduh PDF (Buka Mode Print)' : 'Download file'}
            >
              <Download size={18} />
            </button>
            <div className="w-px h-6 bg-slate-100 dark:bg-slate-800 mx-1" />
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-900 relative">
          {signatureRows.length > 0 && (
            <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 z-10">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Penandatangan</p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">QR Code Tanda Tangan</h3>
                </div>
                <span className="text-[11px] font-medium text-slate-400">Ditampilkan di viewer</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {signatureRows.map((row) => (
                  <div key={row.id} className="flex items-center gap-3 p-3 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                      {signatureQrMap[row.id] ? (
                        <img src={signatureQrMap[row.id]} alt="QR Code" className="w-full h-full object-contain" />
                      ) : (
                        <div className="text-[10px] text-slate-400">Loading QR...</div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{row.fullName}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{cleanJobTitle(row.jobTitle)}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{row.signedAt}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {isDocx ? (
            <div className="w-full h-full relative z-10 bg-slate-100 dark:bg-slate-900 flex flex-col min-h-[65vh] overflow-hidden">
              {docxLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 z-20">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={36} className="animate-spin text-emerald-600" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Menyiapkan pratinjau dokumen Word (DOCX)...
                    </p>
                  </div>
                </div>
              )}

              {docxError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-slate-900 z-10">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                    <FileText size={32} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Pratinjau DOCX</h3>
                  <p className="text-xs text-slate-500 max-w-sm mb-6">{docxError}</p>
                  <button
                    onClick={() => handleDownload(downloadUrl, downloadFileName)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-xs font-bold rounded-xl shadow-md hover:opacity-90"
                  >
                    <Download size={16} /> Unduh File Dokumen
                  </button>
                </div>
              ) : htmlContent ? (
                <iframe
                  id="docx-iframe"
                  srcDoc={htmlContent}
                  className="w-full h-full border-none bg-white flex-1"
                  title={safeTitle}
                />
              ) : (
                <div
                  ref={docxContainerRef}
                  className="w-full h-full overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-200 dark:bg-slate-800"
                />
              )}
            </div>
          ) : (
            <>
              {((isHtml && htmlContent === null && !renderError) || (isDetailEndpoint && !directUrl)) && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-300 pointer-events-none">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={32} className="animate-spin text-primary/30" />
                    <p className="text-xs font-bold uppercase tracking-widest opacity-50">Memuat berkas amanah...</p>
                  </div>
                </div>
              )}
              {renderError && isHtml && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-slate-900 z-20">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                    <FileText size={32} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Pratinjau Dokumen</h3>
                  <p className="text-xs text-slate-500 max-w-sm mb-6">{renderError}</p>
                  <button
                    type="button"
                    onClick={() => handleDownload(downloadUrl, downloadFileName)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-xs font-bold rounded-xl shadow-md hover:opacity-90"
                  >
                    <Download size={16} /> Unduh File Dokumen
                  </button>
                </div>
              )}
              {isPdf ? (
                <div className="w-full h-full relative z-10 bg-white flex flex-col min-h-[65vh]">
                  {!blobUrl && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 z-20">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 size={36} className="animate-spin text-emerald-600" />
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Memuat pratinjau PDF...
                        </p>
                      </div>
                    </div>
                  )}
                  <object
                    data={blobUrl || fullUrlWithToken}
                    type="application/pdf"
                    className="w-full h-full border-none rounded-b-none sm:rounded-b-[32px] bg-white min-h-[65vh]"
                  >
                    <iframe
                      src={blobUrl || fullUrlWithToken}
                      className="w-full h-full border-none rounded-b-none sm:rounded-b-[32px] bg-white min-h-[65vh]"
                      title={safeTitle}
                    >
                      <div className="p-8 text-center space-y-3">
                        <p className="text-xs text-slate-500">
                          Browser tidak dapat menampilkan pratinjau PDF langsung.
                        </p>
                        <a
                          href={fullUrlWithToken}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow"
                        >
                          <ExternalLink size={14} /> Buka Berkas di Tab Baru
                        </a>
                      </div>
                    </iframe>
                  </object>
                </div>
              ) : isImage ? (
                <div className="w-full h-full overflow-auto flex items-center justify-center p-4 sm:p-6 bg-slate-900/5 dark:bg-slate-950/40">
                  <img
                    src={blobUrl || fullUrlWithToken}
                    alt={safeTitle}
                    style={{
                      transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                      transition: 'transform 0.2s ease',
                    }}
                    className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 bg-white"
                  />
                </div>
              ) : (
                <iframe
                  key={htmlContentWithSignatures || htmlContent || 'loading'}
                  id="document-iframe"
                  src={isHtml ? undefined : viewerUrl}
                  srcDoc={isHtml ? (htmlContentWithSignatures || htmlContent || "") : undefined}
                  className="w-full h-full border-none relative z-10 bg-white"
                  title={title}
                />
              )}
            </>
          )}
        </div>

        {/* Footer / Info */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center shrink-0">
          <p className="text-[10px] text-slate-400 font-medium">Hanya untuk keperluan internal DSN-MUI Amanah.</p>
          <div className="flex items-center gap-1.5 overflow-hidden">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tight">Verified Protocol</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentReader;
