import { useMemo, useState } from 'react';
import { Download, Search, Trash2, UploadCloud } from 'lucide-react';
import { exportInvoicesToCsv } from '../lib/csvExport';
import { InvoiceRecord, ValidationStatus } from '../types/invoice';
import { StatusBadge } from './StatusBadge';

interface ProcessedInvoicesViewProps {
  records: InvoiceRecord[];
  onSelectRecord: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onNavigateUpload: () => void;
}

export function ProcessedInvoicesView({
  records,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  onNavigateUpload,
}: ProcessedInvoicesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ValidationStatus>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'all' && rec.validation.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const vendor = (rec.extracted.vendorName ?? '').toLowerCase();
      const invNum = (rec.extracted.invoiceNumber ?? '').toLowerCase();
      const file = rec.fileName.toLowerCase();
      return vendor.includes(q) || invNum.includes(q) || file.includes(q);
    });
  }, [records, search, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: records.length,
      valid: records.filter((r) => r.validation.status === 'valid').length,
      invalid: records.filter((r) => r.validation.status === 'invalid').length,
      needs_review: records.filter((r) => r.validation.status === 'needs_review').length,
    };
  }, [records]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Processed Invoices
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review extracted invoices stored in your current browser session, inspect flagged errors, or export CSV.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {records.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Clear Session
            </button>
          )}
          <button
            type="button"
            onClick={() => exportInvoicesToCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by vendor, invoice #, or filename..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'valid', label: `Valid (${counts.valid})` },
              { id: 'invalid', label: `Errors (${counts.invalid})` },
              { id: 'needs_review', label: `Needs Review (${counts.needs_review})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-sm font-semibold text-slate-900">No processed invoices in session</h3>
            <p className="text-sm text-slate-500 mt-1">
              Upload a PDF or image invoice to extract structured data and verify calculations.
            </p>
            <button
              type="button"
              onClick={onNavigateUpload}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors"
            >
              <UploadCloud className="w-4 h-4" />
              Upload Invoice
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No invoices match the current search or status filter.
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
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Issues</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((rec) => {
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
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {ext.vendorName || <span className="text-amber-700">Missing</span>}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">
                          {rec.fileName}
                          {rec.isSyntheticSample ? ' · Synthetic' : ''}
                        </div>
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
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {rec.validation.issues.length}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRecord(rec.id);
                            }}
                            className="text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap"
                          >
                            Review & Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteRecord(rec.id);
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                            title="Delete from session"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
