import { z } from 'zod';
import {
  ExtractedInvoiceData,
  InvoiceRecord,
  SampleAccuracyReport,
  SampleInvoiceDefinition,
  ValidationIssue,
  ValidationReport,
  ValidationStatus,
} from '../types/invoice';

export const ROUNDING_TOLERANCE = 0.02;

const finiteNullableNumber = z
  .number({ error: 'Must be a valid number or null' })
  .finite('Number must be finite')
  .nullable();

export const InvoiceLineItemSchema = z.object({
  description: z.string().nullable(),
  quantity: finiteNullableNumber,
  unitPrice: finiteNullableNumber,
  lineTotal: finiteNullableNumber,
});

export const ExtractedInvoiceSchema = z.object({
  vendorName: z.string().nullable(),
  vendorAddress: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  invoiceDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  currency: z.string().nullable(),
  subtotal: finiteNullableNumber,
  tax: finiteNullableNumber,
  grandTotal: finiteNullableNumber,
  lineItems: z.array(InvoiceLineItemSchema),
});

export function isValidCalendarDate(dateStr: string | null | undefined): {
  valid: boolean;
  parsed?: Date;
  reason?: string;
} {
  if (!dateStr || dateStr.trim() === '') {
    return { valid: false, reason: 'Date is missing' };
  }

  const trimmed = dateStr.trim();

  // Check strict YYYY-MM-DD first
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month < 1 || month > 12) {
      return { valid: false, reason: `Month ${month} is out of valid range (01-12)` };
    }
    if (day < 1 || day > 31) {
      return { valid: false, reason: `Day ${day} is out of valid range (01-31)` };
    }
    const d = new Date(Date.UTC(year, month - 1, day));
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== month - 1 ||
      d.getUTCDate() !== day
    ) {
      return {
        valid: false,
        reason: `${trimmed} is not a real calendar date (e.g., invalid day for that month)`,
      };
    }
    if (year < 1990 || year > 2100) {
      return { valid: false, reason: `Year ${year} is outside expected invoice range` };
    }
    return { valid: true, parsed: d };
  }

  // Try MM/DD/YYYY or DD/MM/YYYY unambiguous numeric check if non-ISO
  const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    // If both exceed 12 or second > 31, clearly invalid
    if (first > 12 && second > 12) {
      return { valid: false, reason: `Invalid month/day combination in "${trimmed}"` };
    }
    const month = first <= 12 ? first : second;
    const day = first <= 12 ? second : first;
    const d = new Date(Date.UTC(year, month - 1, day));
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== month - 1 ||
      d.getUTCDate() !== day
    ) {
      return { valid: false, reason: `"${trimmed}" does not represent a valid calendar date` };
    }
    return { valid: true, parsed: d };
  }

  // Named month format e.g. "March 15, 2026" or "15 Mar 2026"
  if (/[a-zA-Z]{3,}/.test(trimmed)) {
    const parsedTime = Date.parse(trimmed);
    if (!Number.isNaN(parsedTime)) {
      const d = new Date(parsedTime);
      if (d.getUTCFullYear() >= 1990 && d.getUTCFullYear() <= 2100) {
        return { valid: true, parsed: d };
      }
    }
  }

  return { valid: false, reason: `Unrecognized or malformed date format "${trimmed}"` };
}

function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function formatNum(n: number | null | undefined, currency?: string | null): string {
  if (n === null || n === undefined || Number.isNaN(n)) return 'null';
  const cur = currency && currency.trim() ? `${currency.trim()} ` : '';
  return `${cur}${n.toFixed(2)}`;
}

export function validateInvoice(rawData: unknown): ValidationReport {
  const issues: ValidationIssue[] = [];
  const schemaErrors: string[] = [];

  const parsedResult = ExtractedInvoiceSchema.safeParse(rawData);
  if (!parsedResult.success) {
    for (const issue of parsedResult.error.issues) {
      const pathStr = issue.path.join('.') || 'root';
      const msg = `${pathStr}: ${issue.message}`;
      schemaErrors.push(msg);
      issues.push({
        id: `schema-${pathStr}-${issues.length}`,
        code: 'SCHEMA_ERROR',
        rule: 'Zod JSON Schema Validation',
        severity: 'error',
        field: pathStr,
        extractedValue: 'Invalid type / structure',
        expectedValue: issue.message,
        difference: 'N/A',
        explanation: `Schema validation failed at "${pathStr}": ${issue.message}.`,
      });
    }

    return {
      status: 'invalid',
      requiresReview: true,
      schemaValid: false,
      schemaErrors,
      issues,
      computedLineItemsSum: null,
      computedGrandTotal: null,
      tolerance: ROUNDING_TOLERANCE,
    };
  }

  const data: ExtractedInvoiceData = parsedResult.data;
  const currency = data.currency;

  // D. Detect missing invoice numbers
  if (!data.invoiceNumber || data.invoiceNumber.trim() === '') {
    schemaErrors.push('invoiceNumber: Missing invoice number');
    issues.push({
      id: 'missing-invoice-number',
      code: 'MISSING_INVOICE_NUMBER',
      rule: 'Rule D: Required Invoice Number',
      severity: 'warning',
      field: 'invoiceNumber',
      extractedValue: 'null (missing)',
      expectedValue: 'Non-empty invoice identifier',
      difference: 'N/A',
      explanation: 'Invoice number was not found or is empty on the document.',
    });
  }

  // E. Detect missing vendor names
  if (!data.vendorName || data.vendorName.trim() === '') {
    schemaErrors.push('vendorName: Missing vendor name');
    issues.push({
      id: 'missing-vendor-name',
      code: 'MISSING_VENDOR_NAME',
      rule: 'Rule E: Required Vendor Name',
      severity: 'warning',
      field: 'vendorName',
      extractedValue: 'null (missing)',
      expectedValue: 'Non-empty vendor or merchant name',
      difference: 'N/A',
      explanation: 'Vendor name was not found or is empty on the document.',
    });
  }

  // F. Detect invalid or missing dates
  const invoiceDateCheck = isValidCalendarDate(data.invoiceDate);
  if (!data.invoiceDate || data.invoiceDate.trim() === '') {
    schemaErrors.push('invoiceDate: Missing invoice date');
    issues.push({
      id: 'missing-invoice-date',
      code: 'MISSING_DATE',
      rule: 'Rule F: Valid Invoice Date',
      severity: 'warning',
      field: 'invoiceDate',
      extractedValue: 'null (missing)',
      expectedValue: 'Valid calendar date (YYYY-MM-DD)',
      difference: 'N/A',
      explanation: 'Invoice issue date is missing.',
    });
  } else if (!invoiceDateCheck.valid) {
    schemaErrors.push(`invoiceDate: ${invoiceDateCheck.reason}`);
    issues.push({
      id: 'invalid-invoice-date',
      code: 'INVALID_DATE',
      rule: 'Rule F: Valid Calendar Date',
      severity: 'error',
      field: 'invoiceDate',
      extractedValue: data.invoiceDate,
      expectedValue: 'Valid calendar date (YYYY-MM-DD)',
      difference: 'Invalid date',
      explanation: invoiceDateCheck.reason || 'Invoice date is not a valid calendar date.',
    });
  }

  if (data.dueDate && data.dueDate.trim() !== '') {
    const dueDateCheck = isValidCalendarDate(data.dueDate);
    if (!dueDateCheck.valid) {
      schemaErrors.push(`dueDate: ${dueDateCheck.reason}`);
      issues.push({
        id: 'invalid-due-date',
        code: 'INVALID_DATE',
        rule: 'Rule F: Valid Due Date',
        severity: 'error',
        field: 'dueDate',
        extractedValue: data.dueDate,
        expectedValue: 'Valid calendar date (YYYY-MM-DD)',
        difference: 'Invalid date',
        explanation: dueDateCheck.reason || 'Due date is not a valid calendar date.',
      });
    } else if (
      invoiceDateCheck.valid &&
      invoiceDateCheck.parsed &&
      dueDateCheck.parsed &&
      dueDateCheck.parsed.getTime() < invoiceDateCheck.parsed.getTime()
    ) {
      issues.push({
        id: 'due-before-invoice-date',
        code: 'INVALID_DATE',
        rule: 'Rule F: Date Chronology',
        severity: 'warning',
        field: 'dueDate',
        extractedValue: data.dueDate,
        expectedValue: `>= ${data.invoiceDate}`,
        difference: 'Chronology conflict',
        explanation: `Due date (${data.dueDate}) precedes the invoice date (${data.invoiceDate}).`,
      });
    }
  }

  // G. Detect missing or negative financial values
  if (data.subtotal === null) {
    schemaErrors.push('subtotal: Missing subtotal');
    issues.push({
      id: 'missing-subtotal',
      code: 'MISSING_FINANCIAL',
      rule: 'Rule G: Required Financial Field',
      severity: 'warning',
      field: 'subtotal',
      extractedValue: 'null (missing)',
      expectedValue: 'Numeric subtotal',
      difference: 'N/A',
      explanation: 'Subtotal amount is missing from the extracted data.',
    });
  } else if (data.subtotal < 0) {
    issues.push({
      id: 'negative-subtotal',
      code: 'NEGATIVE_VALUE',
      rule: 'Rule G: Non-negative Financial Value',
      severity: 'error',
      field: 'subtotal',
      extractedValue: formatNum(data.subtotal, currency),
      expectedValue: '>= 0.00',
      difference: formatNum(data.subtotal, currency),
      explanation: 'Subtotal cannot be negative on a standard invoice.',
    });
  }

  if (data.tax === null) {
    issues.push({
      id: 'missing-tax',
      code: 'MISSING_FINANCIAL',
      rule: 'Rule G: Tax Field Completeness',
      severity: 'warning',
      field: 'tax',
      extractedValue: 'null (missing)',
      expectedValue: 'Numeric tax amount (0.00 if tax-exempt)',
      difference: 'N/A',
      explanation: 'Tax amount was not explicitly found; treated as 0.00 during total verification if subtotal equals grand total.',
    });
  } else if (data.tax < 0) {
    issues.push({
      id: 'negative-tax',
      code: 'NEGATIVE_VALUE',
      rule: 'Rule G: Non-negative Tax Value',
      severity: 'error',
      field: 'tax',
      extractedValue: formatNum(data.tax, currency),
      expectedValue: '>= 0.00',
      difference: formatNum(data.tax, currency),
      explanation: 'Tax amount cannot be negative.',
    });
  }

  if (data.grandTotal === null) {
    schemaErrors.push('grandTotal: Missing grand total');
    issues.push({
      id: 'missing-grand-total',
      code: 'MISSING_FINANCIAL',
      rule: 'Rule G: Required Grand Total',
      severity: 'warning',
      field: 'grandTotal',
      extractedValue: 'null (missing)',
      expectedValue: 'Numeric grand total',
      difference: 'N/A',
      explanation: 'Grand total amount is missing from the extracted data.',
    });
  } else if (data.grandTotal < 0) {
    issues.push({
      id: 'negative-grand-total',
      code: 'NEGATIVE_VALUE',
      rule: 'Rule G: Non-negative Grand Total',
      severity: 'error',
      field: 'grandTotal',
      extractedValue: formatNum(data.grandTotal, currency),
      expectedValue: '>= 0.00',
      difference: formatNum(data.grandTotal, currency),
      explanation: 'Grand total cannot be negative on a standard invoice.',
    });
  }

  if (!data.lineItems || data.lineItems.length === 0) {
    issues.push({
      id: 'empty-line-items',
      code: 'EMPTY_LINE_ITEMS',
      rule: 'Rule G: Line Items Presence',
      severity: 'warning',
      field: 'lineItems',
      extractedValue: '0 items',
      expectedValue: 'At least 1 line item',
      difference: 'N/A',
      explanation: 'No line items were extracted from this document.',
    });
  }

  // A. Quantity × Unit Price = Line Total
  let computedLineItemsSum: number | null = null;
  let runningLineSum = 0;
  let hasNumericLineTotals = false;

  data.lineItems.forEach((item, index) => {
    const rowLabel = `lineItems[${index}] (${item.description || 'Unnamed item'})`;

    if (item.quantity !== null && item.quantity < 0) {
      issues.push({
        id: `line-neg-qty-${index}`,
        code: 'NEGATIVE_VALUE',
        rule: 'Rule G: Non-negative Quantity',
        severity: 'error',
        field: `${rowLabel}.quantity`,
        extractedValue: String(item.quantity),
        expectedValue: '>= 0',
        difference: String(item.quantity),
        explanation: `Line item #${index + 1} has a negative quantity.`,
      });
    }

    if (
      item.quantity !== null &&
      item.unitPrice !== null &&
      item.lineTotal !== null
    ) {
      const expectedLineTotal = roundMoney(item.quantity * item.unitPrice);
      const diff = roundMoney(item.lineTotal - expectedLineTotal);
      if (Math.abs(diff) > ROUNDING_TOLERANCE) {
        issues.push({
          id: `line-math-${index}`,
          code: 'LINE_ITEM_MATH',
          rule: 'Rule A: Quantity × Unit Price = Line Total',
          severity: 'error',
          field: `lineItems[${index}].lineTotal`,
          extractedValue: formatNum(item.lineTotal, currency),
          expectedValue: formatNum(expectedLineTotal, currency),
          difference: `${diff > 0 ? '+' : ''}${formatNum(diff, currency)}`,
          explanation: `Line #${index + 1} ("${item.description || 'Item'}") states ${item.quantity} × ${formatNum(item.unitPrice, currency)} = ${formatNum(item.lineTotal, currency)}, but the true product is ${formatNum(expectedLineTotal, currency)}.`,
        });
      }
      runningLineSum += item.lineTotal;
      hasNumericLineTotals = true;
    } else if (item.lineTotal !== null) {
      runningLineSum += item.lineTotal;
      hasNumericLineTotals = true;
      issues.push({
        id: `line-incomplete-${index}`,
        code: 'MISSING_FINANCIAL',
        rule: 'Rule A: Line Item Completeness',
        severity: 'warning',
        field: `lineItems[${index}]`,
        extractedValue: `qty=${item.quantity ?? 'null'}, unit=${item.unitPrice ?? 'null'}`,
        expectedValue: 'Numeric quantity and unit price',
        difference: 'N/A',
        explanation: `Line #${index + 1} is missing quantity or unit price, so Rule A multiplication could not be verified.`,
      });
    } else {
      issues.push({
        id: `line-missing-total-${index}`,
        code: 'MISSING_FINANCIAL',
        rule: 'Rule A: Line Total Presence',
        severity: 'warning',
        field: `lineItems[${index}].lineTotal`,
        extractedValue: 'null',
        expectedValue: 'Numeric line total',
        difference: 'N/A',
        explanation: `Line #${index + 1} is missing its line total.`,
      });
    }
  });

  if (hasNumericLineTotals) {
    computedLineItemsSum = roundMoney(runningLineSum);
  }

  // B. Sum of Line Items = Subtotal
  if (computedLineItemsSum !== null && data.subtotal !== null) {
    const subtotalDiff = roundMoney(data.subtotal - computedLineItemsSum);
    if (Math.abs(subtotalDiff) > ROUNDING_TOLERANCE) {
      issues.push({
        id: 'subtotal-mismatch',
        code: 'SUBTOTAL_MISMATCH',
        rule: 'Rule B: Sum of Line Items = Subtotal',
        severity: 'error',
        field: 'subtotal',
        extractedValue: formatNum(data.subtotal, currency),
        expectedValue: formatNum(computedLineItemsSum, currency),
        difference: `${subtotalDiff > 0 ? '+' : ''}${formatNum(subtotalDiff, currency)}`,
        explanation: `Extracted subtotal (${formatNum(data.subtotal, currency)}) does not match the sum of line item totals (${formatNum(computedLineItemsSum, currency)}).`,
      });
    }
  }

  // C. Subtotal + Tax = Grand Total
  let computedGrandTotal: number | null = null;
  if (data.subtotal !== null) {
    const effectiveTax = data.tax ?? 0;
    computedGrandTotal = roundMoney(data.subtotal + effectiveTax);

    if (data.grandTotal !== null) {
      const grandDiff = roundMoney(data.grandTotal - computedGrandTotal);
      if (Math.abs(grandDiff) > ROUNDING_TOLERANCE) {
        issues.push({
          id: 'grand-total-mismatch',
          code: 'GRAND_TOTAL_MISMATCH',
          rule: 'Rule C: Subtotal + Tax = Grand Total',
          severity: 'error',
          field: 'grandTotal',
          extractedValue: formatNum(data.grandTotal, currency),
          expectedValue: formatNum(computedGrandTotal, currency),
          difference: `${grandDiff > 0 ? '+' : ''}${formatNum(grandDiff, currency)}`,
          explanation: `Subtotal (${formatNum(data.subtotal, currency)}) + Tax (${formatNum(effectiveTax, currency)}) equals ${formatNum(computedGrandTotal, currency)}, which differs from extracted grand total ${formatNum(data.grandTotal, currency)}.`,
        });
      }
    }
  }

  const hasError = issues.some((i) => i.severity === 'error');
  const hasWarning = issues.some((i) => i.severity === 'warning');

  const status: ValidationStatus = hasError
    ? 'invalid'
    : hasWarning
      ? 'needs_review'
      : 'valid';

  return {
    status,
    requiresReview: status !== 'valid',
    schemaValid: schemaErrors.length === 0,
    schemaErrors,
    issues,
    computedLineItemsSum,
    computedGrandTotal,
    tolerance: ROUNDING_TOLERANCE,
  };
}

function normalizeStr(val: string | null | undefined): string {
  return (val ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function numbersMatch(a: number | null | undefined, b: number | null | undefined): boolean {
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  return Math.abs(a - b) <= ROUNDING_TOLERANCE;
}

/**
 * Transparent accuracy calculator comparing extracted records against
 * known ground-truth values from synthetic sample invoices.
 *
 * Tracked fields per invoice (9):
 * 1. vendorName
 * 2. vendorAddress
 * 3. invoiceNumber
 * 4. invoiceDate
 * 5. dueDate
 * 6. currency
 * 7. subtotal
 * 8. tax
 * 9. grandTotal
 */
export function computeSampleAccuracyReport(
  records: InvoiceRecord[],
  samples: SampleInvoiceDefinition[]
): SampleAccuracyReport {
  const sampleMap = new Map(samples.map((s) => [s.sampleId, s]));
  const sampleRecords = records.filter((r) => r.sampleId && sampleMap.has(r.sampleId));

  // Deduplicate by sampleId taking most recent update
  const latestBySample = new Map<string, InvoiceRecord>();
  for (const rec of sampleRecords) {
    if (!rec.sampleId) continue;
    const prev = latestBySample.get(rec.sampleId);
    if (!prev || rec.updatedAt >= prev.updatedAt) {
      latestBySample.set(rec.sampleId, rec);
    }
  }

  const trackedFields: Array<keyof Omit<ExtractedInvoiceData, 'lineItems'>> = [
    'vendorName',
    'vendorAddress',
    'invoiceNumber',
    'invoiceDate',
    'dueDate',
    'currency',
    'subtotal',
    'tax',
    'grandTotal',
  ];

  let totalExpectedFields = 0;
  let correctlyExtractedFields = 0;
  let incorrectlyExtractedFields = 0;
  let missingFields = 0;
  let validationErrorsDetected = 0;

  const perInvoiceResults: SampleAccuracyReport['perInvoiceResults'] = [];

  for (const rec of latestBySample.values()) {
    const sample = sampleMap.get(rec.sampleId!)!;
    const gt = sample.groundTruth;
    const ext = rec.extracted;
    const expectedValidation = validateInvoice(gt);

    let matched = 0;
    const fieldMismatches: Array<{ field: string; expected: string; extracted: string }> = [];

    for (const field of trackedFields) {
      totalExpectedFields += 1;
      const expectedVal = gt[field];
      const extractedVal = ext[field];

      const isNumericField = field === 'subtotal' || field === 'tax' || field === 'grandTotal';
      let isMatch = false;

      if (isNumericField) {
        isMatch = numbersMatch(expectedVal as number | null, extractedVal as number | null);
      } else {
        isMatch = normalizeStr(expectedVal as string | null) === normalizeStr(extractedVal as string | null);
      }

      if (isMatch) {
        matched += 1;
        correctlyExtractedFields += 1;
      } else {
        if (extractedVal === null || extractedVal === '') {
          missingFields += 1;
        } else {
          incorrectlyExtractedFields += 1;
        }
        fieldMismatches.push({
          field,
          expected: expectedVal === null ? 'null' : String(expectedVal),
          extracted: extractedVal === null ? 'null' : String(extractedVal),
        });
      }
    }

    validationErrorsDetected += rec.validation.issues.length;

    perInvoiceResults.push({
      sampleId: sample.sampleId,
      title: sample.title,
      category: sample.category,
      matchedFields: matched,
      totalFields: trackedFields.length,
      detectedStatus: rec.validation.status,
      expectedStatus: expectedValidation.status,
      fieldMismatches,
    });
  }

  const fieldAccuracyPercent =
    totalExpectedFields > 0
      ? Math.round((correctlyExtractedFields / totalExpectedFields) * 1000) / 10
      : 0;

  return {
    totalTested: latestBySample.size,
    fieldsPerInvoice: trackedFields.length,
    totalExpectedFields,
    correctlyExtractedFields,
    incorrectlyExtractedFields,
    missingFields,
    validationErrorsDetected,
    fieldAccuracyPercent,
    perInvoiceResults,
  };
}
