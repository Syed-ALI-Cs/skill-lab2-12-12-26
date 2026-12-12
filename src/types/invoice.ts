export interface InvoiceLineItem {
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface ExtractedInvoiceData {
  vendorName: string | null;
  vendorAddress: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  currency: string | null;
  subtotal: number | null;
  tax: number | null;
  grandTotal: number | null;
  lineItems: InvoiceLineItem[];
}

export interface ConfidenceScores {
  vendorName: number | null;
  invoiceNumber: number | null;
  invoiceDate: number | null;
  subtotal: number | null;
  tax: number | null;
  grandTotal: number | null;
  sourceNote: string;
}

export type ValidationStatus = 'valid' | 'invalid' | 'needs_review';

export type MismatchSeverity = 'error' | 'warning';

export interface ValidationIssue {
  id: string;
  code:
    | 'LINE_ITEM_MATH'
    | 'SUBTOTAL_MISMATCH'
    | 'GRAND_TOTAL_MISMATCH'
    | 'MISSING_INVOICE_NUMBER'
    | 'MISSING_VENDOR_NAME'
    | 'INVALID_DATE'
    | 'MISSING_DATE'
    | 'MISSING_FINANCIAL'
    | 'NEGATIVE_VALUE'
    | 'EMPTY_LINE_ITEMS'
    | 'SCHEMA_ERROR';
  rule: string;
  severity: MismatchSeverity;
  field: string;
  extractedValue: string;
  expectedValue: string;
  difference: string;
  explanation: string;
}

export interface ValidationReport {
  status: ValidationStatus;
  requiresReview: boolean;
  schemaValid: boolean;
  schemaErrors: string[];
  issues: ValidationIssue[];
  computedLineItemsSum: number | null;
  computedGrandTotal: number | null;
  tolerance: number;
}

export interface InvoiceRecord {
  id: string;
  sourceType: 'pdf' | 'image' | 'text' | 'sample';
  fileName: string;
  mimeType: string;
  /** Data URL or plain text preview for split-screen review */
  previewContent: string;
  rawText?: string;
  sampleId?: string;
  isSyntheticSample: boolean;
  createdAt: string;
  updatedAt: string;
  extracted: ExtractedInvoiceData;
  confidence: ConfidenceScores;
  validation: ValidationReport;
  notes?: string;
}

export interface SampleInvoiceDefinition {
  sampleId: string;
  title: string;
  category:
    | 'valid'
    | 'incorrect_grand_total'
    | 'incorrect_line_item'
    | 'missing_invoice_number'
    | 'invalid_date';
  expectedIssueSummary: string;
  documentText: string;
  groundTruth: ExtractedInvoiceData;
}

export interface SampleAccuracyReport {
  totalTested: number;
  fieldsPerInvoice: number;
  totalExpectedFields: number;
  correctlyExtractedFields: number;
  incorrectlyExtractedFields: number;
  missingFields: number;
  validationErrorsDetected: number;
  fieldAccuracyPercent: number;
  perInvoiceResults: Array<{
    sampleId: string;
    title: string;
    category: SampleInvoiceDefinition['category'];
    matchedFields: number;
    totalFields: number;
    detectedStatus: ValidationStatus;
    expectedStatus: ValidationStatus;
    fieldMismatches: Array<{
      field: string;
      expected: string;
      extracted: string;
    }>;
  }>;
}
