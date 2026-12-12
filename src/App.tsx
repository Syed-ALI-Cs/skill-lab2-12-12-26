import { useEffect, useState } from 'react';
import {
  BarChart3,
  FileCheck2,
  FileSpreadsheet,
  FlaskConical,
  Info,
  LayoutDashboard,
  Menu,
  UploadCloud,
  X,
} from 'lucide-react';
import { AboutProjectView } from './components/AboutProjectView';
import { DashboardView } from './components/DashboardView';
import { ProcessedInvoicesView } from './components/ProcessedInvoicesView';
import { SampleInvoicesView } from './components/SampleInvoicesView';
import { SplitReviewEditor } from './components/SplitReviewEditor';
import { UploadInvoiceView } from './components/UploadInvoiceView';
import { ValidationReportView } from './components/ValidationReportView';
import {
  clearInvoiceHistory,
  loadInvoiceHistory,
  saveInvoiceHistory,
} from './lib/storage';
import { InvoiceRecord } from './types/invoice';

type NavTab =
  | 'dashboard'
  | 'upload'
  | 'processed'
  | 'reports'
  | 'samples'
  | 'about';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Invoice', icon: UploadCloud },
  { id: 'processed', label: 'Processed Invoices', icon: FileSpreadsheet },
  { id: 'reports', label: 'Validation Reports', icon: BarChart3 },
  { id: 'samples', label: 'Sample Invoices', icon: FlaskConical },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [records, setRecords] = useState<InvoiceRecord[]>(() => loadInvoiceHistory());
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    saveInvoiceHistory(records);
  }, [records]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && typeof data?.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) setGeminiConfigured(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedRecord =
    selectedRecordId !== null
      ? records.find((r) => r.id === selectedRecordId) ?? null
      : null;

  function handleAddExtractedRecord(record: InvoiceRecord) {
    setRecords((prev) => [record, ...prev]);
    setSelectedRecordId(record.id);
    setActiveTab('processed');
  }

  function handleAddMultipleRecords(newRecords: InvoiceRecord[], openFirstId?: string) {
    setRecords((prev) => {
      // Replace existing record for same sampleId to keep session clean
      const incomingSampleIds = new Set(
        newRecords.map((r) => r.sampleId).filter(Boolean)
      );
      const filteredPrev = prev.filter(
        (r) => !r.sampleId || !incomingSampleIds.has(r.sampleId)
      );
      return [...newRecords, ...filteredPrev];
    });

    if (openFirstId) {
      setSelectedRecordId(openFirstId);
      setActiveTab('processed');
    }
  }

  function handleSaveEditedRecord(updated: InvoiceRecord) {
    setRecords((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r))
    );
  }

  function handleDeleteRecord(id: string) {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecordId === id) {
      setSelectedRecordId(null);
    }
  }

  function handleClearAll() {
    clearInvoiceHistory();
    setRecords([]);
    setSelectedRecordId(null);
  }

  function navigateTo(tab: NavTab) {
    setActiveTab(tab);
    setSelectedRecordId(null);
    setMobileNavOpen(false);
  }

  function openRecord(id: string) {
    setSelectedRecordId(id);
    setActiveTab('processed');
    setMobileNavOpen(false);
  }

  const activeNavLabel =
    NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center text-white shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              InvoiceIQ
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-sky-600' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'processed' && records.length > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {records.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-sky-50/50 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-800">Extraction Pipeline</div>
          <div>Gemini Structured JSON + Zod + Independent JS Arithmetic Rules</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-900">InvoiceIQ</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeNavLabel}</span>
              {selectedRecord && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="font-mono text-xs text-sky-700 truncate">
                    {selectedRecord.extracted.invoiceNumber || selectedRecord.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              New Extraction
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {selectedRecord ? (
            <SplitReviewEditor
              record={selectedRecord}
              onSave={handleSaveEditedRecord}
              onBack={() => setSelectedRecordId(null)}
            />
          ) : activeTab === 'dashboard' ? (
            <DashboardView
              records={records}
              onNavigate={navigateTo}
              onSelectRecord={openRecord}
            />
          ) : activeTab === 'upload' ? (
            <UploadInvoiceView
              geminiConfigured={geminiConfigured}
              onExtracted={handleAddExtractedRecord}
            />
          ) : activeTab === 'processed' ? (
            <ProcessedInvoicesView
              records={records}
              onSelectRecord={openRecord}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearAll}
              onNavigateUpload={() => navigateTo('upload')}
            />
          ) : activeTab === 'reports' ? (
            <ValidationReportView
              records={records}
              onNavigateSamples={() => navigateTo('samples')}
              onSelectRecord={openRecord}
            />
          ) : activeTab === 'samples' ? (
            <SampleInvoicesView
              records={records}
              geminiConfigured={geminiConfigured}
              onAddRecords={handleAddMultipleRecords}
              onSelectRecord={openRecord}
            />
          ) : (
            <AboutProjectView />
          )}
        </main>
      </div>
    </div>
  );
}
