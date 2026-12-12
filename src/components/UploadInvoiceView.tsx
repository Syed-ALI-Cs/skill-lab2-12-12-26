import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, FileUp, Loader2, Sparkles, Type as TypeIcon, X } from 'lucide-react';
import { InvoicePreviewPane } from './InvoicePreviewPane';
import { ConfidenceScores, ExtractedInvoiceData, InvoiceRecord, ValidationReport } from '../types/invoice';

interface UploadInvoiceViewProps {
  geminiConfigured: boolean | null;
  onExtracted: (record: InvoiceRecord) => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);
const ALLOWED_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

export function UploadInvoiceView({ geminiConfigured, onExtracted }: UploadInvoiceViewProps) {
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [pastedText, setPastedText] = useState<string>('');
  const [textDocName, setTextDocName] = useState<string>('pasted-invoice.txt');
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function validateAndStageFile(file: File) {
    setErrorMessage(null);

    if (file.size === 0) {
      setErrorMessage('The selected file is empty (0 bytes). Please choose a valid invoice or receipt.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage(
        `File "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(2)} MB, which exceeds the 10 MB limit.`
      );
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_MIME_TYPES.has(file.type) && !ALLOWED_EXTENSIONS.has(ext)) {
      setErrorMessage(
        `Unsupported file format (${file.type || ext || 'unknown'}). Please upload a PDF, JPG, JPEG, or PNG file.`
      );
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read the file locally for preview.');
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      validateAndStageFile(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndStageFile(file);
    }
  }

  function clearFile() {
    setSelectedFile(null);
    setPreviewUrl('');
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleExtract() {
    setErrorMessage(null);

    if (mode === 'file' && !selectedFile) {
      setErrorMessage('Please select or drop an invoice PDF or image first.');
      return;
    }
    if (mode === 'text' && !pastedText.trim()) {
      setErrorMessage('Please paste invoice or receipt text before extracting.');
      return;
    }

    setIsExtracting(true);
    try {
      let response: Response;
      if (mode === 'file' && selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        response = await fetch('/api/extract', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: pastedText.trim(),
            fileName: textDocName.trim() || 'pasted-invoice.txt',
          }),
        });
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || `Extraction request failed (HTTP ${response.status}).`);
      }

      const { extracted, confidence, validation } = payload as {
        extracted: ExtractedInvoiceData;
        confidence: ConfidenceScores;
        validation: ValidationReport;
      };

      const now = new Date().toISOString();
      const isPdf = selectedFile?.type === 'application/pdf' || selectedFile?.name.toLowerCase().endsWith('.pdf');

      const record: InvoiceRecord = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sourceType: mode === 'text' ? 'text' : isPdf ? 'pdf' : 'image',
        fileName:
          mode === 'file' && selectedFile
            ? selectedFile.name
            : textDocName.trim() || 'pasted-invoice.txt',
        mimeType: mode === 'file' && selectedFile ? selectedFile.type : 'text/plain',
        previewContent: mode === 'file' ? previewUrl : pastedText.trim(),
        rawText: mode === 'text' ? pastedText.trim() : undefined,
        isSyntheticSample: false,
        createdAt: now,
        updatedAt: now,
        extracted,
        confidence,
        validation,
      };

      onExtracted(record);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unexpected error while extracting invoice data.'
      );
    } finally {
      setIsExtracting(false);
    }
  }

  const isFilePdf =
    selectedFile?.type === 'application/pdf' ||
    selectedFile?.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Upload & Extract Invoice
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a PDF, JPG, JPEG, or PNG invoice — or paste raw text — for structured Gemini AI extraction and arithmetic verification.
          </p>
        </div>

        {/* Input Mode Switch */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('file');
              setErrorMessage(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'file'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            Upload File
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('text');
              setErrorMessage(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'text'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TypeIcon className="w-3.5 h-3.5" />
            Paste Text
          </button>
        </div>
      </div>

      {geminiConfigured === false && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Server Gemini API key is not set.</span>{' '}
            Add <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code> in{' '}
            <strong>Settings &gt; Secrets</strong> to run live AI extraction. InvoiceIQ never fabricates fallback extraction outputs.
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm text-red-900 flex-1">{errorMessage}</div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-red-500 hover:text-red-700"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Input Control */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          {mode === 'file' ? (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-sky-500 bg-sky-50'
                    : 'border-slate-300 hover:border-sky-400 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center mx-auto text-sky-600">
                  <FileUp className="w-6 h-6" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                  Drag and drop your invoice or receipt
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  or click to browse from your computer
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  Accepted: PDF, JPG, JPEG, PNG · Max 10 MB
                </p>
              </div>

              {selectedFile && (
                <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-lg flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {selectedFile.name}
                    </div>
                    <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                      {(selectedFile.size / 1024).toFixed(1)} KB · {selectedFile.type || 'document'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearFile}
                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-white transition-colors"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Document Label
                </label>
                <input
                  type="text"
                  value={textDocName}
                  onChange={(e) => setTextDocName(e.target.value)}
                  placeholder="e.g., acme-invoice-jan.txt"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="flex-1 flex flex-col">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Raw Invoice or Receipt Text
                </label>
                <textarea
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  rows={12}
                  placeholder="Paste vendor name, invoice number, dates, line items, subtotal, tax, and grand total..."
                  className="w-full flex-1 px-3 py-2.5 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <button
              type="button"
              onClick={handleExtract}
              disabled={isExtracting || (mode === 'file' ? !selectedFile : !pastedText.trim())}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extracting with Gemini AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Extract Data
                </>
              )}
            </button>
            <p className="text-xs text-slate-500 text-center">
              Extraction runs securely on the Node.js server; Zod & arithmetic rules run immediately after.
            </p>
          </div>
        </div>

        {/* Right: Pre-extraction Live Preview */}
        <div className="lg:col-span-7 min-h-[460px]">
          {mode === 'file' && selectedFile && previewUrl ? (
            <InvoicePreviewPane
              sourceType={isFilePdf ? 'pdf' : 'image'}
              fileName={selectedFile.name}
              mimeType={selectedFile.type}
              previewContent={previewUrl}
            />
          ) : mode === 'text' && pastedText.trim() ? (
            <InvoicePreviewPane
              sourceType="text"
              fileName={textDocName || 'pasted-invoice.txt'}
              mimeType="text/plain"
              previewContent={pastedText}
              rawText={pastedText}
            />
          ) : (
            <div className="h-full min-h-[460px] bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                <FileUp className="w-6 h-6" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                Document Preview Area
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm">
                Select a PDF or image file on the left, or paste invoice text, to inspect your document before running AI extraction.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
