import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Play,
  Printer,
  Sparkles,
  Square,
} from 'lucide-react';
import { SAMPLE_INVOICES } from '../data/sampleInvoices';
import { downloadSamplePng, printSampleInvoice } from '../lib/sampleFiles';
import {
  ConfidenceScores,
  ExtractedInvoiceData,
  InvoiceRecord,
  SampleInvoiceDefinition,
  ValidationReport,
} from '../types/invoice';
import { StatusBadge } from './StatusBadge';

interface SampleInvoicesViewProps {
  records: InvoiceRecord[];
  geminiConfigured: boolean | null;
  onAddRecords: (newRecords: InvoiceRecord[], openFirstId?: string) => void;
  onSelectRecord: (id: string) => void;
}

const CATEGORY_LABELS: Record<SampleInvoiceDefinition['category'], string> = {
  valid: 'Valid Invoice',
  incorrect_grand_total: 'Incorrect Grand Total',
  incorrect_line_item: 'Incorrect Line Item',
  missing_invoice_number: 'Missing Invoice #',
  invalid_date: 'Invalid Date',
};

export function SampleInvoicesView({
  records,
  geminiConfigured,
  onAddRecords,
  onSelectRecord,
}: SampleInvoicesViewProps) {
  const [filter, setFilter] = useState<'all' | SampleInvoiceDefinition['category']>('all');
  const [expandedId, setExpandedId] = useState<string | null>(SAMPLE_INVOICES[0].sampleId);
  const [runningSampleId, setRunningSampleId] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ done: 0, total: 0 });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortBatchRef = useRef(false);

  const testedBySampleId = new Map<string, InvoiceRecord>();
  for (const r of records) {
    if (r.sampleId) {
      const prev = testedBySampleId.get(r.sampleId);
      if (!prev || r.updatedAt >= prev.updatedAt) {
        testedBySampleId.set(r.sampleId, r);
      }
    }
  }

  const filteredSamples =
    filter === 'all'
      ? SAMPLE_INVOICES
      : SAMPLE_INVOICES.filter((s) => s.category === filter);

  async function extractSingleSample(sample: SampleInvoiceDefinition): Promise<InvoiceRecord> {
    const response = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: sample.documentText,
        fileName: `${sample.sampleId}.txt`,
      }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.error || `Extraction failed (HTTP ${response.status}).`);
    }

    const { extracted, confidence, validation } = payload as {
      extracted: ExtractedInvoiceData;
      confidence: ConfidenceScores;
      validation: ValidationReport;
    };

    const now = new Date().toISOString();
    return {
      id: `sample-run-${sample.sampleId}-${Date.now()}`,
      sourceType: 'sample',
      fileName: `${sample.sampleId} (${sample.title.split('—')[0].trim()})`,
      mimeType: 'text/plain',
      previewContent: sample.documentText,
      rawText: sample.documentText,
      sampleId: sample.sampleId,
      isSyntheticSample: true,
      createdAt: now,
      updatedAt: now,
      extracted,
      confidence,
      validation,
    };
  }

  async function handleRunSingle(sample: SampleInvoiceDefinition) {
    setErrorMessage(null);
    setRunningSampleId(sample.sampleId);
    try {
      const record = await extractSingleSample(sample);
      onAddRecords([record], record.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to extract sample invoice.'
      );
    } finally {
      setRunningSampleId(null);
    }
  }

  async function handleRunAll15() {
    setErrorMessage(null);
    abortBatchRef.current = false;
    setBatchRunning(true);
    setBatchProgress({ done: 0, total: SAMPLE_INVOICES.length });

    try {
      for (let i = 0; i < SAMPLE_INVOICES.length; i += 1) {
        if (abortBatchRef.current) break;
        const sample = SAMPLE_INVOICES[i];
        setRunningSampleId(sample.sampleId);
        const record = await extractSingleSample(sample);
        onAddRecords([record]);
        setBatchProgress({ done: i + 1, total: SAMPLE_INVOICES.length });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Batch paused: ${err.message}`
          : 'Batch extraction encountered an error.'
      );
    } finally {
      setRunningSampleId(null);
      setBatchRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Batch Runner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sample Invoices (Synthetic Test Suite)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            15 synthetic invoices with known ground truth: 10 valid, 2 incorrect grand totals, 1 incorrect line item math, 1 missing invoice number, and 1 invalid date.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {batchRunning ? (
            <button
              type="button"
              onClick={() => {
                abortBatchRef.current = true;
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors whitespace-nowrap"
            >
              <Square className="w-4 h-4" />
              Stop Batch ({batchProgress.done}/{batchProgress.total})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunAll15}
              disabled={runningSampleId !== null}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              Test All 15 via Gemini AI
            </button>
          )}
        </div>
      </div>

      {/* Synthetic Test Data Disclosure */}
      <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-sky-900">
          <span className="font-semibold">Synthetic Test Data Notice:</span> All 15 documents below are synthetic test invoices created for benchmarking extraction and rule validation. You can run real Gemini AI extraction directly or download PNG / printable PDF files to test the file upload pipeline.
        </div>
        <div className="text-xs font-mono tabular-nums font-semibold text-sky-800 whitespace-nowrap shrink-0">
          {testedBySampleId.size} / 15 Tested
        </div>
      </div>

      {geminiConfigured === false && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Gemini API key not configured.</span> Set{' '}
            <code className="font-mono text-xs bg-amber-100 px-1 rounded">GEMINI_API_KEY</code> in{' '}
            <strong>Settings &gt; Secrets</strong> before running AI extraction on these samples.
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm text-red-900">{errorMessage}</div>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg overflow-x-auto">
        {(
          [
            { id: 'all', label: 'All (15)' },
            { id: 'valid', label: 'Valid (10)' },
            { id: 'incorrect_grand_total', label: 'Bad Grand Total (2)' },
            { id: 'incorrect_line_item', label: 'Bad Line Math (1)' },
            { id: 'missing_invoice_number', label: 'Missing Invoice # (1)' },
            { id: 'invalid_date', label: 'Invalid Date (1)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sample Cards */}
      <div className="space-y-3">
        {filteredSamples.map((sample) => {
          const testedRecord = testedBySampleId.get(sample.sampleId);
          const isRunningThis = runningSampleId === sample.sampleId;
          const isExpanded = expandedId === sample.sampleId;

          return (
            <div
              key={sample.sampleId}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                    <span className="font-mono font-semibold text-sky-700">
                      {sample.sampleId.toUpperCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Synthetic Test Data</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      {CATEGORY_LABELS[sample.category]}
                    </span>
                    {testedRecord && (
                      <>
                        <span aria-hidden="true">·</span>
                        <StatusBadge status={testedRecord.validation.status} compact />
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {sample.title}
                  </h3>
                  <p className="text-xs text-slate-600">{sample.expectedIssueSummary}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : sample.sampleId)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isExpanded ? 'Hide Text' : 'Preview'}
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadSamplePng(sample)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    title="Download PNG image to test file upload"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG
                  </button>

                  <button
                    type="button"
                    onClick={() => printSampleInvoice(sample)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    title="Print or save as PDF"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print PDF
                  </button>

                  {testedRecord && (
                    <button
                      type="button"
                      onClick={() => onSelectRecord(testedRecord.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Inspect Result
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRunSingle(sample)}
                    disabled={batchRunning || isRunningThis}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isRunningThis ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Extracting...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Extract with AI
                      </>
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Synthetic Invoice Document Text
                    </div>
                    <pre className="p-3.5 bg-white border border-slate-200 rounded-lg font-mono text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {sample.documentText}
                    </pre>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Expected Ground Truth (Used in Validation Report)
                    </div>
                    <div className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs space-y-1.5 font-mono">
                      <div>Vendor: {sample.groundTruth.vendorName}</div>
                      <div>Invoice #: {sample.groundTruth.invoiceNumber ?? 'null'}</div>
                      <div>Date: {sample.groundTruth.invoiceDate}</div>
                      <div>Due Date: {sample.groundTruth.dueDate ?? 'null'}</div>
                      <div>Currency: {sample.groundTruth.currency}</div>
                      <div>
                        Subtotal: {sample.groundTruth.subtotal?.toFixed(2)} | Tax:{' '}
                        {sample.groundTruth.tax?.toFixed(2)} | Grand Total:{' '}
                        {sample.groundTruth.grandTotal?.toFixed(2)}
                      </div>
                      <div className="pt-1 border-t border-slate-100">
                        Line Items: {sample.groundTruth.lineItems.length}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
