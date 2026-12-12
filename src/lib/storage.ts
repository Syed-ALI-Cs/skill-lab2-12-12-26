import { InvoiceRecord } from '../types/invoice';

const SESSION_STORAGE_KEY = 'invoiceiq_session_history_v1';

export function loadInvoiceHistory(): InvoiceRecord[] {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InvoiceRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveInvoiceHistory(records: InvoiceRecord[]): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // If binary preview dataUrls exceed sessionStorage quota (~5MB),
    // strip oversized base64 previews from older items while preserving extracted data.
    try {
      const compact = records.map((rec, idx) => {
        if (idx > 2 && rec.previewContent.startsWith('data:') && rec.previewContent.length > 50000) {
          return {
            ...rec,
            previewContent: '',
            notes: rec.notes
              ? rec.notes
              : 'Binary preview omitted from session storage to fit browser quota.',
          };
        }
        return rec;
      });
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore unrecoverable storage quota errors gracefully
    }
  }
}

export function clearInvoiceHistory(): void {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
