import { useMemo } from 'react';
import { Calculator, CheckCircle2, FileWarning, FlaskConical } from 'lucide-react';
import { SAMPLE_INVOICES } from '../data/sampleInvoices';
import { computeSampleAccuracyReport } from '../lib/validation';
import { InvoiceRecord } from '../types/invoice';
import { StatusBadge } from './StatusBadge';

interface ValidationReportViewProps {
  records: InvoiceRecord[];
  onNavigateSamples: () => void;
  onSelectRecord: (id: string) => void;
}

export function ValidationReportView({
  records,
  onNavigateSamples,
  onSelectRecord,
}: ValidationReportViewProps) {
  const report = useMemo(
    () => computeSampleAccuracyReport(records, SAMPLE_INVOICES),
    [records]
  );

  // Map sampleId -> record id for quick navigation
  const recordIdBySample = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of records) {
      if (r.sampleId) map.set(r.sampleId, r.id);
    }
    return map;
  }, [records]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Validation & Field Accuracy Report
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Measures Gemini extraction accuracy strictly against known ground-truth fields from tested synthetic sample invoices.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateSamples}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
        >
          <FlaskConical className="w-4 h-4" />
          Go to Sample Invoices
        </button>
      </div>

      {/* Formula Transparency Card */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Calculator className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-sky-950">
              Transparent Field Accuracy Formula
            </div>
            <div className="text-xs sm:text-sm font-mono text-sky-900 mt-1">
              Field accuracy = (Correctly extracted fields / Total expected fields) × 100
            </div>
            <div className="text-xs text-sky-800 mt-1">
              Evaluated across 9 ground-truth fields per tested sample: Vendor Name, Address, Invoice #, Invoice Date, Due Date, Currency, Subtotal, Tax, and Grand Total.
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs text-sky-700 font-medium">Measured Accuracy</div>
          <div className="text-3xl font-bold font-mono tabular-nums text-sky-950">
            {report.totalTested > 0 ? `${report.fieldAccuracyPercent.toFixed(1)}%` : 'N/A'}
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Invoices Tested</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {report.totalTested} <span className="text-sm font-normal text-slate-400">/ 15</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Expected Fields</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {report.totalExpectedFields}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Correctly Extracted</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {report.correctlyExtractedFields}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Incorrectly Extracted</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
            {report.incorrectlyExtractedFields}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Missing Fields</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {report.missingFields}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Validation Errors</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {report.validationErrorsDetected}
          </div>
        </div>
      </div>

      {/* Per-Sample Ground Truth Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Sample-by-Sample Ground Truth Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifies both field extraction fidelity and whether independent JS validation flagged the expected errors.
          </p>
        </div>

        {report.totalTested === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-sm font-semibold text-slate-900">
              No synthetic samples tested yet
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Accuracy metrics are never fabricated. Run one or all 15 synthetic sample invoices through Gemini AI in the Sample Invoices tab to generate live ground-truth measurements.
            </p>
            <button
              type="button"
              onClick={onNavigateSamples}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors"
            >
              <FlaskConical className="w-4 h-4" />
              Run Sample Invoices
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Sample</th>
                  <th className="py-3 px-4 text-right">Matched Fields</th>
                  <th className="py-3 px-4">Expected Rule Status</th>
                  <th className="py-3 px-4">Detected Rule Status</th>
                  <th className="py-3 px-4">Field Mismatches</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {report.perInvoiceResults.map((row) => {
                  const recId = recordIdBySample.get(row.sampleId);
                  const statusMatched = row.detectedStatus === row.expectedStatus;
                  return (
                    <tr
                      key={row.sampleId}
                      onClick={() => recId && onSelectRecord(recId)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{row.title}</div>
                        <div className="text-xs font-mono text-slate-500">{row.sampleId}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {row.matchedFields} / {row.totalFields}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={row.expectedStatus} compact />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={row.detectedStatus} compact />
                          {statusMatched ? (
                            <span title="Matched expected validation outcome" className="inline-flex">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </span>
                          ) : (
                            <span title="Validation outcome differed from ground truth" className="inline-flex">
                              <FileWarning className="w-3.5 h-3.5 text-amber-600" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {row.fieldMismatches.length === 0 ? (
                          <span className="text-emerald-700 font-medium">Exact match (0 mismatches)</span>
                        ) : (
                          <div className="space-y-1">
                            {row.fieldMismatches.map((m, i) => (
                              <div key={i} className="font-mono">
                                <span className="font-semibold text-slate-800">{m.field}:</span>{' '}
                                expected <span className="text-emerald-700">{m.expected}</span>, got{' '}
                                <span className="text-red-700">{m.extracted}</span>
                              </div>
                            ))}
                          </div>
                        )}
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
