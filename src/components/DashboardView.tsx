import { ArrowRight, Download, FileCheck2, FileSearch, FileWarning, Layers, UploadCloud } from 'lucide-react';
import { exportInvoicesToCsv } from '../lib/csvExport';
import { InvoiceRecord } from '../types/invoice';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  records: InvoiceRecord[];
  onNavigate: (tab: 'upload' | 'processed' | 'reports' | 'samples') => void;
  onSelectRecord: (id: string) => void;
}

export function DashboardView({
  records,
  onNavigate,
  onSelectRecord,
}: DashboardViewProps) {
  const total = records.length;
  const validCount = records.filter((r) => r.validation.status === 'valid').length;
  const invalidCount = records.filter((r) => r.validation.status === 'invalid').length;
  const reviewCount = records.filter((r) => r.validation.requiresReview).length;
  const needsReviewOnlyCount = records.filter((r) => r.validation.status === 'needs_review').length;

  const successRate = total > 0 ? ((validCount / total) * 100).toFixed(1) : null;

  // Rule frequency breakdown across processed invoices
  const issueCounts = new Map<string, number>();
  for (const rec of records) {
    for (const issue of rec.validation.issues) {
      issueCounts.set(issue.rule, (issueCounts.get(issue.rule) ?? 0) + 1);
    }
  }
  const topRules = Array.from(issueCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxRuleCount = topRules.length > 0 ? Math.max(...topRules.map((r) => r[1])) : 1;

  const recentRecords = records.slice(0, 6);

  // Donut / Stacked horizontal bar percentages
  const validPct = total > 0 ? (validCount / total) * 100 : 0;
  const reviewPct = total > 0 ? (needsReviewOnlyCount / total) * 100 : 0;
  const invalidPct = total > 0 ? (invalidCount / total) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Extraction & Validation Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor Gemini structured extraction, independent math checks, and invoices flagged for review.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => exportInvoicesToCsv(records)}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Invoice
          </button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Processed</span>
            <Layers className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {total}
          </div>
          <div className="mt-1 text-xs text-slate-500">Session invoice records</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Valid Invoices</span>
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {validCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Passed schema & math rules</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Invalid Invoices</span>
            <FileWarning className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-3 text-3xl font-bold font-mono tabular-nums text-red-700">
            {invalidCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Calculation or date errors</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Requiring Review</span>
            <FileSearch className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3 text-3xl font-bold font-mono tabular-nums text-amber-700">
            {reviewCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Flagged for human check</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pass Rate</span>
            <span className="text-xs font-mono text-sky-700">JS Rules</span>
          </div>
          <div className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {successRate !== null ? `${successRate}%` : 'N/A'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {total > 0 ? `${validCount} of ${total} fully valid` : 'Process an invoice to calculate'}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Validation Status Distribution Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Validation Status Distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Proportion of valid, review-flagged, and calculation-error documents.
            </p>
          </div>

          {total === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No invoices processed yet. Upload a document or test the 15 synthetic samples.
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {/* Segmented proportional bar */}
              <div className="h-5 w-full bg-slate-100 rounded-lg overflow-hidden flex">
                {validPct > 0 && (
                  <div
                    style={{ width: `${validPct}%` }}
                    className="bg-emerald-500 h-full transition-all"
                    title={`Valid: ${validCount}`}
                  />
                )}
                {reviewPct > 0 && (
                  <div
                    style={{ width: `${reviewPct}%` }}
                    className="bg-amber-400 h-full transition-all"
                    title={`Needs Review: ${needsReviewOnlyCount}`}
                  />
                )}
                {invalidPct > 0 && (
                  <div
                    style={{ width: `${invalidPct}%` }}
                    className="bg-red-500 h-full transition-all"
                    title={`Invalid: ${invalidCount}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Valid</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-emerald-700">
                      {validCount}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      ({validPct.toFixed(0)}%)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Missing / Warning</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-amber-700">
                      {needsReviewOnlyCount}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      ({reviewPct.toFixed(0)}%)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Calculation Error</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-red-700">
                      {invalidCount}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      ({invalidPct.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rule Findings Horizontal Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Detected Validation Findings by Rule
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Frequency of independent JavaScript rule checks triggered across processed invoices.
            </p>
          </div>

          {topRules.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {total === 0
                ? 'Process documents to inspect triggered validation rules.'
                : 'Zero validation issues detected across all processed invoices.'}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {topRules.map(([ruleName, count]) => {
                const widthPct = Math.max(8, Math.round((count / maxRuleCount) * 100));
                return (
                  <div key={ruleName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium truncate pr-3">{ruleName}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold shrink-0">
                        {count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-sky-600 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Invoices Table or Empty Onboarding */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Processed Invoices</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any invoice to inspect side-by-side preview and edit extracted fields.
            </p>
          </div>
          {records.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('processed')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
            >
              View all ({records.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentRecords.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <h3 className="text-sm font-semibold text-slate-900">No invoices processed yet</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Upload a PDF or image invoice, paste raw receipt text, or run our 15 synthetic test invoices through Gemini AI.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                Upload First Invoice
              </button>
              <button
                type="button"
                onClick={() => onNavigate('samples')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors"
              >
                Explore 15 Sample Invoices
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                  <th className="py-3 px-4 text-right">Tax</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4">Validation</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentRecords.map((rec) => {
                  const ext = rec.extracted;
                  const cur = ext.currency ? `${ext.currency} ` : '';
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => onSelectRecord(rec.id)}
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">
                        {ext.invoiceNumber || <span className="text-amber-700">Missing</span>}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {ext.vendorName || <span className="text-amber-700">Missing</span>}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {ext.invoiceDate || 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {ext.subtotal !== null ? `${cur}${ext.subtotal.toFixed(2)}` : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {ext.tax !== null ? `${cur}${ext.tax.toFixed(2)}` : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {ext.grandTotal !== null ? `${cur}${ext.grandTotal.toFixed(2)}` : 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={rec.validation.status} compact />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRecord(rec.id);
                          }}
                          className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
