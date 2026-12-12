import { SampleInvoiceDefinition } from '../types/invoice';

export const SAMPLE_INVOICES: SampleInvoiceDefinition[] = [
  // 1-10: VALID INVOICES
  {
    sampleId: 'sample-01',
    title: 'Northstar Cloud Systems — SaaS Infrastructure',
    category: 'valid',
    expectedIssueSummary: 'Valid invoice — all math, dates, and required fields pass.',
    documentText: `NORTHSTAR CLOUD SYSTEMS INC.
450 Mission Street, Suite 1200, San Francisco, CA 94105

INVOICE
Invoice Number: INV-2026-1041
Invoice Date: 2026-01-14
Due Date: 2026-02-13
Currency: USD

Bill To: Acme Operations Lab

Description                          Qty    Unit Price    Line Total
--------------------------------------------------------------------
Managed Kubernetes Cluster (Nodes)    4      $220.00       $880.00
Object Storage Tier (TB)              12     $18.50        $222.00
Dedicated VPC Ingress Gateway         1      $150.00       $150.00

Subtotal:   $1,252.00
Tax (8.5%): $106.42
Grand Total: $1,358.42`,
    groundTruth: {
      vendorName: 'Northstar Cloud Systems Inc.',
      vendorAddress: '450 Mission Street, Suite 1200, San Francisco, CA 94105',
      invoiceNumber: 'INV-2026-1041',
      invoiceDate: '2026-01-14',
      dueDate: '2026-02-13',
      currency: 'USD',
      subtotal: 1252.0,
      tax: 106.42,
      grandTotal: 1358.42,
      lineItems: [
        { description: 'Managed Kubernetes Cluster (Nodes)', quantity: 4, unitPrice: 220.0, lineTotal: 880.0 },
        { description: 'Object Storage Tier (TB)', quantity: 12, unitPrice: 18.5, lineTotal: 222.0 },
        { description: 'Dedicated VPC Ingress Gateway', quantity: 1, unitPrice: 150.0, lineTotal: 150.0 },
      ],
    },
  },
  {
    sampleId: 'sample-02',
    title: 'Harborview Office Supply — Stationery & Equipment',
    category: 'valid',
    expectedIssueSummary: 'Valid invoice — exact decimal calculations.',
    documentText: `HARBORVIEW OFFICE SUPPLY CO.
88 Harbor Way, Seattle, WA 98101

TAX INVOICE #HOS-88412
Issued: 2026-01-22
Payment Due: 2026-02-21
Currency: USD

Items:
1. Ergonomic Task Chair | Qty: 3 | Unit Price: $249.00 | Total: $747.00
2. Recycled Copy Paper (Case) | Qty: 5 | Unit Price: $42.50 | Total: $212.50
3. USB-C Multiport Dock | Qty: 2 | Unit Price: $79.75 | Total: $159.50

Subtotal: $1,119.00
Sales Tax: $89.52
Total Due: $1,208.52`,
    groundTruth: {
      vendorName: 'Harborview Office Supply Co.',
      vendorAddress: '88 Harbor Way, Seattle, WA 98101',
      invoiceNumber: 'HOS-88412',
      invoiceDate: '2026-01-22',
      dueDate: '2026-02-21',
      currency: 'USD',
      subtotal: 1119.0,
      tax: 89.52,
      grandTotal: 1208.52,
      lineItems: [
        { description: 'Ergonomic Task Chair', quantity: 3, unitPrice: 249.0, lineTotal: 747.0 },
        { description: 'Recycled Copy Paper (Case)', quantity: 5, unitPrice: 42.5, lineTotal: 212.5 },
        { description: 'USB-C Multiport Dock', quantity: 2, unitPrice: 79.75, lineTotal: 159.5 },
      ],
    },
  },
  {
    sampleId: 'sample-03',
    title: 'Brightline Print Studio — Marketing Collateral',
    category: 'valid',
    expectedIssueSummary: 'Valid invoice — 3 line items and VAT verified.',
    documentText: `BRIGHTLINE PRINT STUDIO LTD
14 Clerkenwell Road, London EC1M 5PS, UK

INVOICE
No: BPS-2026-019
Date: 2026-02-03
Due Date: 2026-03-05
Currency: GBP

Line Items:
- Matte Brochures (500 pack) | Qty 2 | £140.00 each | £280.00
- Pull-Up Exhibition Banner | Qty 3 | £95.00 each | £285.00

Subtotal: £565.00
VAT (20%): £113.00
Grand Total: £678.00`,
    groundTruth: {
      vendorName: 'Brightline Print Studio Ltd',
      vendorAddress: '14 Clerkenwell Road, London EC1M 5PS, UK',
      invoiceNumber: 'BPS-2026-019',
      invoiceDate: '2026-02-03',
      dueDate: '2026-03-05',
      currency: 'GBP',
      subtotal: 565.0,
      tax: 113.0,
      grandTotal: 678.0,
      lineItems: [
        { description: 'Matte Brochures (500 pack)', quantity: 2, unitPrice: 140.0, lineTotal: 280.0 },
        { description: 'Pull-Up Exhibition Banner', quantity: 3, unitPrice: 95.0, lineTotal: 285.0 },
      ],
    },
  },
  {
    sampleId: 'sample-04',
    title: 'Alpen Logistics GmbH — Freight & Customs',
    category: 'valid',
    expectedIssueSummary: 'Valid EUR invoice — freight and customs line items match.',
    documentText: `Alpen Logistics GmbH
Industriestrasse 22, 80339 Munich, Germany

Rechnung / Invoice: ALG-77301
Invoice Date: 2026-02-10
Due Date: 2026-03-10
Currency: EUR

1. Air Freight Express (Pallet) | Qty: 2 | Unit Price: 410.00 EUR | Line Total: 820.00 EUR
2. Customs Clearance Service | Qty: 1 | Unit Price: 95.00 EUR | Line Total: 95.00 EUR

Subtotal: 915.00 EUR
Tax (19%): 173.85 EUR
Grand Total: 1088.85 EUR`,
    groundTruth: {
      vendorName: 'Alpen Logistics GmbH',
      vendorAddress: 'Industriestrasse 22, 80339 Munich, Germany',
      invoiceNumber: 'ALG-77301',
      invoiceDate: '2026-02-10',
      dueDate: '2026-03-10',
      currency: 'EUR',
      subtotal: 915.0,
      tax: 173.85,
      grandTotal: 1088.85,
      lineItems: [
        { description: 'Air Freight Express (Pallet)', quantity: 2, unitPrice: 410.0, lineTotal: 820.0 },
        { description: 'Customs Clearance Service', quantity: 1, unitPrice: 95.0, lineTotal: 95.0 },
      ],
    },
  },
  {
    sampleId: 'sample-05',
    title: 'Cedar Creek Catering — Corporate Lunch Receipt',
    category: 'valid',
    expectedIssueSummary: 'Valid retail receipt with zero-variance totals.',
    documentText: `CEDAR CREEK CATERING & CAFE
210 Oakwood Blvd, Austin, TX 78701

RECEIPT #CCC-4490
Date: 2026-02-18
Due Date: 2026-02-18
Currency: USD

Assorted Sandwich Platter   2 x $64.00   $128.00
Artisan Salad Bowl          3 x $28.00    $84.00
Sparkling Water Case        2 x $19.50    $39.00

Subtotal: $251.00
Tax: $20.71
Grand Total: $271.71`,
    groundTruth: {
      vendorName: 'Cedar Creek Catering & Cafe',
      vendorAddress: '210 Oakwood Blvd, Austin, TX 78701',
      invoiceNumber: 'CCC-4490',
      invoiceDate: '2026-02-18',
      dueDate: '2026-02-18',
      currency: 'USD',
      subtotal: 251.0,
      tax: 20.71,
      grandTotal: 271.71,
      lineItems: [
        { description: 'Assorted Sandwich Platter', quantity: 2, unitPrice: 64.0, lineTotal: 128.0 },
        { description: 'Artisan Salad Bowl', quantity: 3, unitPrice: 28.0, lineTotal: 84.0 },
        { description: 'Sparkling Water Case', quantity: 2, unitPrice: 19.5, lineTotal: 39.0 },
      ],
    },
  },
  {
    sampleId: 'sample-06',
    title: 'Vanguard Security Audit — Advisory Retainer',
    category: 'valid',
    expectedIssueSummary: 'Valid consulting invoice — hourly rates verified.',
    documentText: `VANGUARD SECURITY AUDIT LLC
1200 Avenue of the Americas, New York, NY 10036

Invoice Number: VSA-2026-308
Invoice Date: 2026-03-01
Due Date: 2026-03-31
Currency: USD

Services Rendered:
- Penetration Testing (Hours): Qty 16 | Rate $185.00 | Amount $2,960.00
- Compliance Gap Report: Qty 1 | Rate $650.00 | Amount $650.00

Subtotal: $3,610.00
Tax: $0.00
Grand Total: $3,610.00`,
    groundTruth: {
      vendorName: 'Vanguard Security Audit LLC',
      vendorAddress: '1200 Avenue of the Americas, New York, NY 10036',
      invoiceNumber: 'VSA-2026-308',
      invoiceDate: '2026-03-01',
      dueDate: '2026-03-31',
      currency: 'USD',
      subtotal: 3610.0,
      tax: 0.0,
      grandTotal: 3610.0,
      lineItems: [
        { description: 'Penetration Testing (Hours)', quantity: 16, unitPrice: 185.0, lineTotal: 2960.0 },
        { description: 'Compliance Gap Report', quantity: 1, unitPrice: 650.0, lineTotal: 650.0 },
      ],
    },
  },
  {
    sampleId: 'sample-07',
    title: 'MapleLeaf Hardware — Workstation Peripherals',
    category: 'valid',
    expectedIssueSummary: 'Valid CAD invoice — HST and line totals match.',
    documentText: `MAPLELEAF HARDWARE INC.
77 King Street West, Toronto, ON M5X 1A9

INVOICE: MLH-5520
Invoice Date: 2026-03-09
Due Date: 2026-04-08
Currency: CAD

1. 27-inch 4K IPS Monitor | Qty: 2 | Unit: $460.00 | Total: $920.00
2. Mechanical Keyboard | Qty: 4 | Unit: $115.00 | Total: $460.00
3. Braided DisplayPort Cable | Qty: 4 | Unit: $17.50 | Total: $70.00

Subtotal: $1,450.00
Tax (13% HST): $188.50
Grand Total: $1,638.50`,
    groundTruth: {
      vendorName: 'MapleLeaf Hardware Inc.',
      vendorAddress: '77 King Street West, Toronto, ON M5X 1A9',
      invoiceNumber: 'MLH-5520',
      invoiceDate: '2026-03-09',
      dueDate: '2026-04-08',
      currency: 'CAD',
      subtotal: 1450.0,
      tax: 188.5,
      grandTotal: 1638.5,
      lineItems: [
        { description: '27-inch 4K IPS Monitor', quantity: 2, unitPrice: 460.0, lineTotal: 920.0 },
        { description: 'Mechanical Keyboard', quantity: 4, unitPrice: 115.0, lineTotal: 460.0 },
        { description: 'Braided DisplayPort Cable', quantity: 4, unitPrice: 17.5, lineTotal: 70.0 },
      ],
    },
  },
  {
    sampleId: 'sample-08',
    title: 'Solstice Energy Utilities — Monthly Commercial Power',
    category: 'valid',
    expectedIssueSummary: 'Valid utility bill — metered usage and tax accurate.',
    documentText: `SOLSTICE ENERGY UTILITIES
500 Grid Parkway, Denver, CO 80202

UTILITY STATEMENT
Invoice #: SEU-99012
Bill Date: 2026-03-15
Due Date: 2026-04-05
Currency: USD

Commercial Electricity (kWh) | Qty: 2400 | Unit Price: $0.14 | Line Total: $336.00
Peak Demand Facility Fee     | Qty: 1    | Unit Price: $48.00 | Line Total: $48.00

Subtotal: $384.00
Tax: $23.04
Grand Total: $407.04`,
    groundTruth: {
      vendorName: 'Solstice Energy Utilities',
      vendorAddress: '500 Grid Parkway, Denver, CO 80202',
      invoiceNumber: 'SEU-99012',
      invoiceDate: '2026-03-15',
      dueDate: '2026-04-05',
      currency: 'USD',
      subtotal: 384.0,
      tax: 23.04,
      grandTotal: 407.04,
      lineItems: [
        { description: 'Commercial Electricity (kWh)', quantity: 2400, unitPrice: 0.14, lineTotal: 336.0 },
        { description: 'Peak Demand Facility Fee', quantity: 1, unitPrice: 48.0, lineTotal: 48.0 },
      ],
    },
  },
  {
    sampleId: 'sample-09',
    title: 'ClearWater Facility Maintenance — Janitorial Contract',
    category: 'valid',
    expectedIssueSummary: 'Valid service invoice — all arithmetic consistent.',
    documentText: `CLEARWATER FACILITY MAINTENANCE
312 Pine Street, Portland, OR 97204

Invoice Number: CWF-2026-077
Invoice Date: 2026-03-20
Due Date: 2026-04-19
Currency: USD

Weekly Deep Cleaning Visits | Qty: 4 | Unit Price: $195.00 | Total: $780.00
Sanitizer & Paper Refill Kit | Qty: 2 | Unit Price: $55.00  | Total: $110.00

Subtotal: $890.00
Tax: $0.00
Grand Total: $890.00`,
    groundTruth: {
      vendorName: 'ClearWater Facility Maintenance',
      vendorAddress: '312 Pine Street, Portland, OR 97204',
      invoiceNumber: 'CWF-2026-077',
      invoiceDate: '2026-03-20',
      dueDate: '2026-04-19',
      currency: 'USD',
      subtotal: 890.0,
      tax: 0.0,
      grandTotal: 890.0,
      lineItems: [
        { description: 'Weekly Deep Cleaning Visits', quantity: 4, unitPrice: 195.0, lineTotal: 780.0 },
        { description: 'Sanitizer & Paper Refill Kit', quantity: 2, unitPrice: 55.0, lineTotal: 110.0 },
      ],
    },
  },
  {
    sampleId: 'sample-10',
    title: 'Vertex Lab Instruments — Calibration & Sensors',
    category: 'valid',
    expectedIssueSummary: 'Valid technical invoice — calibrated sensor items match.',
    documentText: `VERTEX LAB INSTRUMENTS CORP.
950 Innovation Drive, Boston, MA 02110

INVOICE #VLI-6104
Date: 2026-04-02
Due Date: 2026-05-02
Currency: USD

Optical pH Probe (Model X2)   | Qty: 3 | Unit Price: $310.00 | Line Total: $930.00
ISO-17025 Calibration Service | Qty: 1 | Unit Price: $175.00 | Line Total: $175.00

Subtotal: $1,105.00
Tax (6.25%): $69.06
Grand Total: $1,174.06`,
    groundTruth: {
      vendorName: 'Vertex Lab Instruments Corp.',
      vendorAddress: '950 Innovation Drive, Boston, MA 02110',
      invoiceNumber: 'VLI-6104',
      invoiceDate: '2026-04-02',
      dueDate: '2026-05-02',
      currency: 'USD',
      subtotal: 1105.0,
      tax: 69.06,
      grandTotal: 1174.06,
      lineItems: [
        { description: 'Optical pH Probe (Model X2)', quantity: 3, unitPrice: 310.0, lineTotal: 930.0 },
        { description: 'ISO-17025 Calibration Service', quantity: 1, unitPrice: 175.0, lineTotal: 175.0 },
      ],
    },
  },

  // 11-12: 2 INVOICES WITH INCORRECT GRAND TOTALS
  {
    sampleId: 'sample-11',
    title: 'Summit AV Rentals — Incorrect Grand Total (#1)',
    category: 'incorrect_grand_total',
    expectedIssueSummary: 'Error: Subtotal ($1,200.00) + Tax ($96.00) = $1,296.00, printed Grand Total is $1,396.00 (+$100.00 overcharge).',
    documentText: `SUMMIT AV RENTALS LLC
640 Broadway, Suite 400, Chicago, IL 60601

INVOICE
Invoice Number: SAV-2026-512
Invoice Date: 2026-04-08
Due Date: 2026-05-08
Currency: USD

4K Laser Projector Rental (Days) | Qty: 2 | Unit Price: $450.00 | Line Total: $900.00
Wireless Lav Mic Kit             | Qty: 3 | Unit Price: $100.00 | Line Total: $300.00

Subtotal: $1,200.00
Tax (8%): $96.00
Grand Total: $1,396.00`,
    groundTruth: {
      vendorName: 'Summit AV Rentals LLC',
      vendorAddress: '640 Broadway, Suite 400, Chicago, IL 60601',
      invoiceNumber: 'SAV-2026-512',
      invoiceDate: '2026-04-08',
      dueDate: '2026-05-08',
      currency: 'USD',
      subtotal: 1200.0,
      tax: 96.0,
      grandTotal: 1396.0,
      lineItems: [
        { description: '4K Laser Projector Rental (Days)', quantity: 2, unitPrice: 450.0, lineTotal: 900.0 },
        { description: 'Wireless Lav Mic Kit', quantity: 3, unitPrice: 100.0, lineTotal: 300.0 },
      ],
    },
  },
  {
    sampleId: 'sample-12',
    title: 'BlueRidge Packaging — Incorrect Grand Total (#2)',
    category: 'incorrect_grand_total',
    expectedIssueSummary: 'Error: Subtotal ($740.00) + Tax ($51.80) = $791.80, printed Grand Total is $761.80 (-$30.00 under-stated).',
    documentText: `BLUERIDGE PACKAGING SUPPLY
18 Industrial Park Rd, Charlotte, NC 28208

INVOICE #BRP-3319
Invoice Date: 2026-04-12
Due Date: 2026-05-12
Currency: USD

Corrugated Shipping Boxes (50pk) | Qty: 6 | Unit Price: $85.00 | Line Total: $510.00
Heavy-Duty Packing Tape (Case)   | Qty: 5 | Unit Price: $46.00 | Line Total: $230.00

Subtotal: $740.00
Tax (7%): $51.80
Grand Total: $761.80`,
    groundTruth: {
      vendorName: 'BlueRidge Packaging Supply',
      vendorAddress: '18 Industrial Park Rd, Charlotte, NC 28208',
      invoiceNumber: 'BRP-3319',
      invoiceDate: '2026-04-12',
      dueDate: '2026-05-12',
      currency: 'USD',
      subtotal: 740.0,
      tax: 51.8,
      grandTotal: 761.8,
      lineItems: [
        { description: 'Corrugated Shipping Boxes (50pk)', quantity: 6, unitPrice: 85.0, lineTotal: 510.0 },
        { description: 'Heavy-Duty Packing Tape (Case)', quantity: 5, unitPrice: 46.0, lineTotal: 230.0 },
      ],
    },
  },

  // 13: 1 INVOICE WITH INCORRECT LINE ITEM CALCULATION
  {
    sampleId: 'sample-13',
    title: 'Metro Courier Express — Incorrect Line Item Math',
    category: 'incorrect_line_item',
    expectedIssueSummary: 'Error: Line 1 states 5 × $45.00 = $275.00 (expected $225.00, +$50.00 mismatch), inflating subtotal & total.',
    documentText: `METRO COURIER EXPRESS INC.
99 Canal Street, New York, NY 10002

INVOICE
Invoice No: MCE-9042
Invoice Date: 2026-04-16
Due Date: 2026-05-16
Currency: USD

Same-Day Priority Parcel | Qty: 5 | Unit Price: $45.00 | Line Total: $275.00
After-Hours Dispatch Fee | Qty: 2 | Unit Price: $30.00 | Line Total: $60.00

Subtotal: $335.00
Tax: $26.80
Grand Total: $361.80`,
    groundTruth: {
      vendorName: 'Metro Courier Express Inc.',
      vendorAddress: '99 Canal Street, New York, NY 10002',
      invoiceNumber: 'MCE-9042',
      invoiceDate: '2026-04-16',
      dueDate: '2026-05-16',
      currency: 'USD',
      subtotal: 335.0,
      tax: 26.8,
      grandTotal: 361.8,
      lineItems: [
        { description: 'Same-Day Priority Parcel', quantity: 5, unitPrice: 45.0, lineTotal: 275.0 },
        { description: 'After-Hours Dispatch Fee', quantity: 2, unitPrice: 30.0, lineTotal: 60.0 },
      ],
    },
  },

  // 14: 1 INVOICE WITH MISSING INVOICE NUMBER
  {
    sampleId: 'sample-14',
    title: 'Pinnacle Translation — Missing Invoice Number',
    category: 'missing_invoice_number',
    expectedIssueSummary: 'Warning (Needs Review): Invoice number is omitted from the document.',
    documentText: `PINNACLE TRANSLATION PARTNERS
410 Boylston Street, Boston, MA 02116

STATEMENT OF SERVICES
Invoice Number:
Invoice Date: 2026-04-20
Due Date: 2026-05-20
Currency: USD

Technical Manual Localization (Pages) | Qty: 10 | Unit Price: $52.00 | Line Total: $520.00
Glossary Review & QA                  | Qty: 1  | Unit Price: $120.00 | Line Total: $120.00

Subtotal: $640.00
Tax: $0.00
Grand Total: $640.00`,
    groundTruth: {
      vendorName: 'Pinnacle Translation Partners',
      vendorAddress: '410 Boylston Street, Boston, MA 02116',
      invoiceNumber: null,
      invoiceDate: '2026-04-20',
      dueDate: '2026-05-20',
      currency: 'USD',
      subtotal: 640.0,
      tax: 0.0,
      grandTotal: 640.0,
      lineItems: [
        { description: 'Technical Manual Localization (Pages)', quantity: 10, unitPrice: 52.0, lineTotal: 520.0 },
        { description: 'Glossary Review & QA', quantity: 1, unitPrice: 120.0, lineTotal: 120.0 },
      ],
    },
  },

  // 15: 1 INVOICE WITH INVALID DATE
  {
    sampleId: 'sample-15',
    title: 'Redwood Cloud Backup — Invalid Calendar Date',
    category: 'invalid_date',
    expectedIssueSummary: 'Error: Invoice Date "2026-02-30" is an impossible calendar date.',
    documentText: `REDWOOD CLOUD BACKUP INC.
700 Castro Street, Mountain View, CA 94041

INVOICE
Invoice Number: RCB-2026-881
Invoice Date: 2026-02-30
Due Date: 2026-03-30
Currency: USD

Automated Snapshot Storage (TB) | Qty: 5 | Unit Price: $40.00 | Line Total: $200.00
Encrypted Offsite Vault         | Qty: 1 | Unit Price: $75.00 | Line Total: $75.00

Subtotal: $275.00
Tax: $22.00
Grand Total: $297.00`,
    groundTruth: {
      vendorName: 'Redwood Cloud Backup Inc.',
      vendorAddress: '700 Castro Street, Mountain View, CA 94041',
      invoiceNumber: 'RCB-2026-881',
      invoiceDate: '2026-02-30',
      dueDate: '2026-03-30',
      currency: 'USD',
      subtotal: 275.0,
      tax: 22.0,
      grandTotal: 297.0,
      lineItems: [
        { description: 'Automated Snapshot Storage (TB)', quantity: 5, unitPrice: 40.0, lineTotal: 200.0 },
        { description: 'Encrypted Offsite Vault', quantity: 1, unitPrice: 75.0, lineTotal: 75.0 },
      ],
    },
  },
];
