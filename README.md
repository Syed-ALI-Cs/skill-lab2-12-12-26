# InvoiceIQ — AI-Powered Invoice and Receipt Data Extraction System

## 1. Project Introduction

**InvoiceIQ** is a full-stack web application designed to automate the extraction, structural validation, and arithmetic verification of invoices and receipts. Built with React, Vite, Node.js, Express, Zod, PDF.js, and the Google Gemini API, InvoiceIQ extracts line items, vendor metadata, dates, and financial totals into structured JSON and independently verifies every calculation in JavaScript before allowing CSV export.

---

## 2. Problem Statement

Manual invoice entry is slow, error-prone, and difficult to audit at scale. Conversely, relying solely on Large Language Models (LLMs) for financial extraction introduces silent risks: generative models can occasionally misread digits, overlook missing identifiers, or accept mathematically inconsistent invoices without raising alerts. Accounting and operations teams require a system that pairs multimodal AI reading with deterministic schema enforcement, independent arithmetic verification, and human-in-the-loop review.

---

## 3. Objectives

1. **Automated Multimodal Extraction**: Read uploaded PDF, JPG, JPEG, and PNG documents as well as pasted raw invoice text using Google Gemini structured output.
2. **Strict Schema Enforcement**: Validate every extracted JSON payload using **Zod** to ensure correct data types, numeric fields, and line-item structure.
3. **Independent Arithmetic & Date Auditing**: Verify line-item multiplication, subtotal summation, grand total addition, missing identifiers, and calendar date validity deterministically in JavaScript—never trusting the AI to audit its own math.
4. **Human-in-the-Loop Review**: Provide a split-screen document preview alongside editable extracted fields with instant re-validation.
5. **Transparent Benchmarking & Export**: Measure field-level extraction accuracy against 15 synthetic ground-truth invoices and export verified records to CSV.

---

## 4. Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express, Multer (in-memory multipart uploads)
- **AI Extraction**: Google Gemini API (`@google/genai` SDK, `gemini-4-hydrogen` with structured JSON `responseSchema`)
- **Schema Validation**: Zod (`ExtractedInvoiceSchema`)
- **PDF Rendering**: PDF.js (`pdfjs-dist`) for multi-page client-side canvas previews
- **Persistence**: Browser `sessionStorage` for invoice history (zero API keys stored client-side)
- **Export**: RFC-4180 compliant CSV generator

---

## 5. System Architecture

1. **Upload / Input Layer (`UploadInvoiceView`)**: Validates file MIME types, extensions, and 10 MB size limit on the client; supports drag-and-drop upload or raw text paste.
2. **Server-Side Extraction Proxy (`server.ts` -> `/api/extract`)**:
   - Reads `process.env.GEMINI_API_KEY` securely on the server.
   - Verifies binary magic bytes (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`).
   - Sends document bytes or text to Gemini with `responseMimeType: "application/json"` and a strict `responseSchema`, instructing the model to transcribe numbers and malformed dates verbatim without correcting errors or hallucinating missing fields.
3. **Validation Engine (`src/lib/validation.ts`)**:
   - Runs **Zod** schema checks (`ExtractedInvoiceSchema.safeParse`).
   - Runs **7 deterministic JavaScript rules (Rules A–G)** with a `±0.02` decimal rounding tolerance.
4. **Review & Reporting UI**:
   - **Dashboard**: Aggregates processed counts, status distribution, and triggered rule frequency.
   - **Split-Screen Review (`SplitReviewEditor`)**: Pairs `InvoicePreviewPane` (PDF.js canvas / image / text) with editable form fields, mismatch explanations (extracted vs. expected vs. difference), and honest `N/A` confidence display when token logprobs are unavailable.
   - **Validation Report**: Calculates `Field accuracy = (Correctly extracted fields / Total expected fields) × 100` against the 15 synthetic sample ground truths.

---

## 6. Features

- **Drag-and-Drop & Text Upload**: Supports PDF, JPG, JPEG, PNG (up to 10 MB) and pasted invoice text.
- **Structured JSON Extraction**: Extracts vendor name/address, invoice number, invoice/due dates, currency, subtotal, tax, grand total, and line items.
- **Independent Rule-Based Validation**:
  - **Rule A**: `Quantity × Unit Price = Line Total`
  - **Rule B**: `Sum of Line Items = Subtotal`
  - **Rule C**: `Subtotal + Tax = Grand Total`
  - **Rule D**: Missing invoice number detection
  - **Rule E**: Missing vendor name detection
  - **Rule F**: Calendar date validity (rejects impossible dates like `2026-02-30`) and due-date chronology
  - **Rule G**: Missing or negative financial values and empty line items
- **Color-Coded Error & Review Detection**: Green (Valid), Red (Calculation/Schema Error), Yellow (Missing/Uncertain Info), with exact mismatch diffs and `Human Review Required` flags.
- **Split-Screen Editor**: Edit any extracted field or line item, save changes, and re-run validation instantaneously.
- **15 Synthetic Sample Invoices**: 10 valid invoices, 2 incorrect grand totals, 1 incorrect line-item calculation, 1 missing invoice number, and 1 invalid date—with PNG download, printable PDF view, and batch Gemini testing.
- **CSV Export**: Exports invoice headers, validation status, issue summaries, and serialized line-item details.

---

## 7. Installation Instructions

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY="your_api_key_here"

# 3. Start development server (Express + Vite on port 3000)
npm run dev

# 4. Build for production
npm run build
```

---

## 8. API Configuration

- `GEMINI_API_KEY`: Required server-side environment variable used exclusively inside `server.ts`. Never expose this key in `VITE_*` variables or browser storage.
- `PORT`: Optional server port (defaults to `3000`).
- `GET /api/health`: Returns server status and whether `GEMINI_API_KEY` is configured (`{ ok: true, geminiConfigured: boolean }`).
- `POST /api/extract`: Accepts `multipart/form-data` (`file`) or `application/json` (`{ text }`), returning `{ extracted, confidence, validation }`.

---

## 9. Testing Instructions

1. **Test Sample Suite**: Navigate to **Sample Invoices** and click **Test All 15 via Gemini AI** (or test individual samples).
2. **Inspect Accuracy Report**: Open **Validation Reports** to inspect real field-level accuracy computed against ground truth (`Correctly extracted fields / Total expected fields × 100`) and confirm that the 5 defective synthetic invoices are flagged appropriately.
3. **Test File Upload**: Download any sample as a PNG via its **PNG** button (or print to PDF via **Print PDF**), then upload it on the **Upload Invoice** page.
4. **Test Split-Screen Correction**: Open an invoice marked **Calculation / Schema Error**, fix the incorrect total or missing invoice number in the right pane, click **Save Changes**, and verify the status updates to **Valid Invoice**.
5. **Test CSV Export**: Click **Export CSV** from the Dashboard, Processed Invoices, or Review screen and open the downloaded `.csv` file.

---

## 10. Limitations

- **Session-Only History**: Processed invoices are stored in browser `sessionStorage` and do not persist across browser restarts or different devices.
- **Confidence Scores**: Because standard structured-output responses do not expose calibrated per-field token logprobs, InvoiceIQ displays `N/A` for field confidence rather than fabricating scores.
- **Multi-Currency Line Items**: Assumes a single currency per invoice and uses a fixed `±0.02` rounding tolerance.
- **API Dependency**: Real extraction requires a valid `GEMINI_API_KEY`; no offline OCR fallback or mock extraction is substituted when the API is unavailable.

---

## 11. Future Enhancements

- Persistent cloud database storage (PostgreSQL or Firestore) with user authentication.
- Multi-page table extraction enhancements and batch ZIP upload processing.
- Webhook and ERP/accounting integrations (QuickBooks, Xero, NetSuite).
- Per-field logprob calibration when supported by structured-output endpoints.
