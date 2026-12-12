import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { exportInvoicesToCsv } from '../lib/csvExport';
import { validateInvoice } from '../lib/validation';
import {
  ExtractedInvoiceData,
  InvoiceLineItem,
  InvoiceRecord,
  ValidationReport,
} from '../types/invoice';
import { InvoicePreviewPane } from './InvoicePreviewPane';
import { StatusBadge } from './StatusBadge';

interface SplitReviewEditorProps {
  record: InvoiceRecord;
  onSave: (updated: InvoiceRecord) => void;
  onBack: () => void;
}

function toInputStr(v: string | null | undefined): string {
  return v ?? '';
}

function toNumStr(v: number | null | undefined): string {
  return v === null || v === undefined ? '' : String(v);
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function SplitReviewEditor({ record, onSave, onBack }: SplitReviewEditorProps) {
  const [draft, setDraft] = useState<ExtractedInvoiceData>(record.extracted);
  const [validation, setValidation] = useState<ValidationReport>(record.validation);
  const [savedToast, setSavedToast] = useState(false);

  // Local string inputs for numbers so decimals like "12." can be typed smoothly
  const [numInputs, setNumInputs] = useState({
    subtotal: toNumStr(record.extracted.subtotal),
    tax: toNumStr(record.extracted.tax),
    grandTotal: toNumStr(record.extracted.grandTotal),
  });

  useEffect(() => {
    setDraft(record.extracted);
    setValidation(record.validation);
    setNumInputs({
      subtotal: toNumStr(record.extracted.subtotal),
      tax: toNumStr(record.extracted.tax),
      grandTotal: toNumStr(record.extracted.grandTotal),
    });
    setSavedToast(false);
  }, [record]);

  function handleTextField(field: keyof Omit<ExtractedInvoiceData, 'subtotal' | 'tax' | 'grandTotal' | 'lineItems'>, val: string) {
    setSavedToast(false);
    setDraft((prev) => ({
      ...prev,
      [field]: val.trim() === '' ? null : val,
    }));
  }

  function handleNumField(field: 'subtotal' | 'tax' | 'grandTotal', raw: string) {
    setSavedToast(false);
    setNumInputs((prev) => ({ ...prev, [field]: raw }));
    setDraft((prev) => ({
      ...prev,
      [field]: parseNullableNumber(raw),
    }));
  }

  function handleLineItemChange(
    index: number,
    field: keyof InvoiceLineItem,
    raw: string
  ) {
    setSavedToast(false);
    setDraft((prev) => {
      const nextItems = prev.lineItems.map((item, i) => {
        if (i !== index) return item;
        if (field === 'description') {
          return { ...item, description: raw === '' ? null : raw };
        }
        return { ...item, [field]: parseNullableNumber(raw) };
      });
      return { ...prev, lineItems: nextItems };
    });
  }

  function addLineItem() {
    setSavedToast(false);
    setDraft((prev) => ({
      ...prev,
      lineItems: [
        ...prev.lineItems,
        { description: '', quantity: 1, unitPrice: 0, lineTotal: 0 },
      ],
    }));
  }

  function removeLineItem(index: number) {
    setSavedToast(false);
    setDraft((prev) => ({
      ...prev,
      lineItems: prev.lineItems.filter((_, i) => i !== index),
    }));
  }

  function handleRerunValidation(): ValidationReport {
    const nextReport = validateInvoice(draft);
    setValidation(nextReport);
    return nextReport;
  }

  function handleSaveChanges() {
    const nextValidation = handleRerunValidation();
    const updatedRecord: InvoiceRecord = {
      ...record,
      updatedAt: new Date().toISOString(),
      extracted: draft,
      validation: nextValidation,
    };
    onSave(updatedRecord);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  const confidenceRows: Array<{ label: string; score: number | null }> = [
    { label: 'Vendor Confidence', score: record.confidence.vendorName },
    { label: 'Invoice Number Confidence', score: record.confidence.invoiceNumber },
    { label: 'Date Confidence', score: record.confidence.invoiceDate },
    { label: 'Subtotal Confidence', score: record.confidence.subtotal },
    { label: 'Tax Confidence', score: record.confidence.tax },
    { label: 'Total Confidence', score: record.confidence.grandTotal },
  ];

  const bannerStyles =
    validation.status === 'valid'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
      : validation.status === 'invalid'
        ? 'bg-red-50 border-red-200 text-red-900'
        : 'bg-amber-50 border-amber-200 text-amber-900';

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base font-bold text-slate-900 truncate">
                {draft.vendorName || record.fileName}
              </h1>
              <StatusBadge status={validation.status} />
            </div>
            <div className="text-xs text-slate-500 mt-0.5 truncate">
              {record.fileName} · Updated {new Date(record.updatedAt).toLocaleString()}
              {record.isSyntheticSample ? ' · Synthetic Test Invoice' : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleRerunValidation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-run Validation
          </button>
          <button
            type="button"
            onClick={() =>
              exportInvoicesToCsv(
                [{ ...record, extracted: draft, validation }],
                `${draft.invoiceNumber || record.id}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleSaveChanges}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {savedToast ? 'Saved & Validated' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Split Screen Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Original Document Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-6 h-[680px]">
          <InvoicePreviewPane
            sourceType={record.sourceType}
            fileName={record.fileName}
            mimeType={record.mimeType}
            previewContent={record.previewContent}
            rawText={record.rawText}
            isSyntheticSample={record.isSyntheticSample}
          />
        </div>

        {/* RIGHT: Validation Report, Confidence Scores & Editable Fields */}
        <div className="xl:col-span-7 space-y-5">
          {/* Status & Human Review Alert */}
          <div className={`p-4 border rounded-xl ${bannerStyles}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {validation.status === 'valid' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : validation.status === 'invalid' ? (
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-semibold">
                    {validation.status === 'valid'
                      ? 'All Zod schema and arithmetic validation rules passed'
                      : validation.status === 'invalid'
                        ? `Validation failed with ${validation.issues.length} issue(s) — Flagged for Human Review`
                        : `Missing or uncertain fields detected (${validation.issues.length}) — Flagged for Human Review`}
                  </div>
                  <div className="text-xs mt-1 opacity-90">
                    Zod Schema: {validation.schemaValid ? 'Valid' : `${validation.schemaErrors.length} schema issue(s)`} ·
                    Arithmetic Tolerance: ±{validation.tolerance.toFixed(2)} ·
                    Independent JS Verification
                  </div>
                </div>
              </div>
              {validation.requiresReview && (
                <span className="text-xs font-semibold px-2.5 py-1 bg-white/80 border border-current/20 rounded-md whitespace-nowrap shrink-0">
                  Human Review Required
                </span>
              )}
            </div>
          </div>

          {/* Mismatch & Error Detection Details */}
          {validation.issues.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Detected Validation Issues & Mismatches ({validation.issues.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Independent JavaScript rules
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {validation.issues.map((issue) => (
                  <div key={issue.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {issue.severity === 'error' ? (
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-slate-900">
                          {issue.rule}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-500">
                        Field: {issue.field}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {issue.explanation}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <div className="text-slate-500">Extracted Value</div>
                        <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                          {issue.extractedValue}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <div className="text-slate-500">Expected Value</div>
                        <div className="font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                          {issue.expectedValue}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <div className="text-slate-500">Difference</div>
                        <div
                          className={`font-mono tabular-nums font-semibold mt-0.5 ${
                            issue.severity === 'error' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {issue.difference}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Extraction Confidence Scores */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Field Extraction Confidence
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {record.confidence.sourceNote}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {confidenceRows.map((row) => (
                <div
                  key={row.label}
                  className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <div className="text-xs text-slate-500">{row.label}</div>
                  <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-900">
                    {row.score !== null ? `${Math.round(row.score * 100)}%` : 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Editable Invoice Header & Financial Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Editable Extracted Fields
              </h2>
              <span className="text-xs text-slate-500">
                Edit values and click Re-run Validation or Save Changes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Vendor Name
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.vendorName)}
                  onChange={(e) => handleTextField('vendorName', e.target.value)}
                  placeholder="Missing (null)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Invoice Number
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.invoiceNumber)}
                  onChange={(e) => handleTextField('invoiceNumber', e.target.value)}
                  placeholder="Missing (null)"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Vendor Address
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.vendorAddress)}
                  onChange={(e) => handleTextField('vendorAddress', e.target.value)}
                  placeholder="Not provided (null)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Invoice Date (YYYY-MM-DD)
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.invoiceDate)}
                  onChange={(e) => handleTextField('invoiceDate', e.target.value)}
                  placeholder="YYYY-MM-DD"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Due Date (YYYY-MM-DD)
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.dueDate)}
                  onChange={(e) => handleTextField('dueDate', e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Currency
                </label>
                <input
                  type="text"
                  value={toInputStr(draft.currency)}
                  onChange={(e) => handleTextField('currency', e.target.value)}
                  placeholder="e.g., USD, EUR, GBP"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subtotal
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={numInputs.subtotal}
                  onChange={(e) => handleNumField('subtotal', e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tax
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={numInputs.tax}
                  onChange={(e) => handleNumField('tax', e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Grand Total
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={numInputs.grandTotal}
                  onChange={(e) => handleNumField('grandTotal', e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {/* Computed Summary vs Extracted */}
            <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-600">JS Computed Line Items Sum: </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {validation.computedLineItemsSum !== null
                    ? validation.computedLineItemsSum.toFixed(2)
                    : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-slate-600">JS Computed Grand Total: </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {validation.computedGrandTotal !== null
                    ? validation.computedGrandTotal.toFixed(2)
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* Editable Line Items Table */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Line Items ({draft.lineItems.length})
                </h3>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Line Item
                </button>
              </div>

              {draft.lineItems.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                  No line items extracted. Click &ldquo;Add Line Item&rdquo; to insert rows manually.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-2 w-20 text-right">Qty</th>
                        <th className="py-2 px-2 w-28 text-right">Unit Price</th>
                        <th className="py-2 px-2 w-28 text-right">Line Total</th>
                        <th className="py-2 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {draft.lineItems.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <input
                              type="text"
                              value={item.description ?? ''}
                              onChange={(e) =>
                                handleLineItemChange(idx, 'description', e.target.value)
                              }
                              placeholder="Item description"
                              className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              step="any"
                              value={item.quantity ?? ''}
                              onChange={(e) =>
                                handleLineItemChange(idx, 'quantity', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-right font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              step="0.01"
                              value={item.unitPrice ?? ''}
                              onChange={(e) =>
                                handleLineItemChange(idx, 'unitPrice', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-right font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              step="0.01"
                              value={item.lineTotal ?? ''}
                              onChange={(e) =>
                                handleLineItemChange(idx, 'lineTotal', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-right font-mono tabular-nums font-semibold border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeLineItem(idx)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                              title="Remove line item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
