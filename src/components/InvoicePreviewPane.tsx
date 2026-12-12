import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { FileText, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface InvoicePreviewPaneProps {
  sourceType: 'pdf' | 'image' | 'text' | 'sample';
  fileName: string;
  mimeType: string;
  previewContent: string;
  rawText?: string;
  isSyntheticSample?: boolean;
}

export function InvoicePreviewPane({
  sourceType,
  fileName,
  mimeType,
  previewContent,
  rawText,
  isSyntheticSample,
}: InvoicePreviewPaneProps) {
  const [pdfPages, setPdfPages] = useState<string[]>([]);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const isPdf = sourceType === 'pdf' || mimeType === 'application/pdf';
    if (!isPdf || !previewContent || !previewContent.startsWith('data:')) {
      setPdfPages([]);
      setPdfError(null);
      return;
    }

    let cancelled = false;
    async function renderPdf() {
      setPdfLoading(true);
      setPdfError(null);
      try {
        const base64 = previewContent.split(',')[1];
        const binaryStr = atob(base64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i += 1) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        const loadingTask = pdfjsLib.getDocument({ data: bytes });
        const pdf = await loadingTask.promise;
        const renderedUrls: string[] = [];

        const maxPages = Math.min(pdf.numPages, 8);
        for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) continue;

          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: context, viewport, canvas }).promise;
          renderedUrls.push(canvas.toDataURL('image/png'));
        }

        if (!cancelled && mountedRef.current) {
          setPdfPages(renderedUrls);
        }
      } catch (err) {
        if (!cancelled && mountedRef.current) {
          setPdfError(
            err instanceof Error
              ? `Could not render PDF preview: ${err.message}`
              : 'Could not render PDF preview.'
          );
        }
      } finally {
        if (!cancelled && mountedRef.current) {
          setPdfLoading(false);
        }
      }
    }

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [sourceType, mimeType, previewContent]);

  const isPdf = sourceType === 'pdf' || mimeType === 'application/pdf';
  const isImage =
    sourceType === 'image' ||
    mimeType.startsWith('image/') ||
    previewContent.startsWith('data:image/');

  return (
    <div className="flex flex-col h-full bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="text-sm font-medium text-slate-800 truncate">{fileName}</span>
          {isSyntheticSample && (
            <span className="text-xs text-sky-700 font-medium whitespace-nowrap shrink-0">
              · Synthetic Sample
            </span>
          )}
        </div>
        {(isImage || isPdf) && previewContent && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-600 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-4">
        {isPdf ? (
          pdfLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-sm text-slate-500">
              <div className="w-6 h-6 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mb-2" />
              Rendering PDF document...
            </div>
          ) : pdfError ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
              {pdfError}
            </div>
          ) : pdfPages.length > 0 ? (
            <div className="space-y-4 flex flex-col items-center">
              {pdfPages.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`${fileName} page ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  style={{ width: `${Math.round(zoom * 100)}%` }}
                  className="max-w-none bg-white border border-slate-200 rounded-lg shadow-xs"
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-sm text-slate-500 text-center">
              Binary PDF preview unavailable from compact session history.
            </div>
          )
        ) : isImage && previewContent ? (
          <div className="flex justify-center">
            <img
              src={previewContent}
              alt={fileName}
              referrerPolicy="no-referrer"
              style={{ width: `${Math.round(zoom * 100)}%` }}
              className="max-w-none bg-white border border-slate-200 rounded-lg shadow-xs object-contain"
            />
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            {isSyntheticSample && (
              <div className="mb-3 pb-2 border-b border-slate-100 text-xs font-medium text-sky-700">
                Synthetic Test Invoice Document
              </div>
            )}
            <pre className="font-mono text-xs sm:text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
              {rawText || previewContent || 'No document preview available.'}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
