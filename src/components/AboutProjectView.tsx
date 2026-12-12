import { CheckCircle2, Cpu, FileCheck, Lock, ShieldAlert } from 'lucide-react';

export function AboutProjectView() {
  const rules = [
    'Rule A: Quantity × Unit Price = Line Total (±0.02 rounding tolerance)',
    'Rule B: Sum of Line Items = Subtotal (±0.02 rounding tolerance)',
    'Rule C: Subtotal + Tax = Grand Total (±0.02 rounding tolerance)',
    'Rule D: Detect missing or empty invoice numbers',
    'Rule E: Detect missing vendor or merchant names',
    'Rule F: Detect missing or impossible calendar dates (e.g., Feb 30) and chronology conflicts',
    'Rule G: Detect missing or negative financial values and empty line-item arrays',
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          About InvoiceIQ
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          AI-powered invoice and receipt data extraction system with independent deterministic validation.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-5 h-5 text-sky-600" />
          <h2 className="text-base font-semibold text-slate-900">
            System Architecture & Separation of Concerns
          </h2>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          InvoiceIQ separates probabilistic document reading from deterministic financial verification. Uploaded PDFs, images (JPG/PNG), or pasted text are sent to a Node.js Express backend, which invokes Google Gemini AI using a strict JSON response schema. Gemini is explicitly instructed to transcribe printed values verbatim without fixing errors or fabricating missing fields.
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          Once extracted, the JSON payload is validated against a strict Zod schema and audited by an independent JavaScript arithmetic and calendar-date engine. Because the AI model is never allowed to judge its own math, tampered totals, line-item calculation mistakes, missing invoice numbers, and impossible dates are reliably flagged for human review.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Independent Validation Rules
            </h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
            {rules.map((r) => (
              <li key={r} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-sky-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Security & Honesty Guarantees
            </h2>
          </div>
          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>
                <strong>Server-Side API Key:</strong> The Gemini API key is read strictly from <code className="font-mono text-xs bg-slate-100 px-1 rounded">process.env.GEMINI_API_KEY</code> on the server and never sent to browser code or stored in browser storage.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>
                <strong>Zero Fabricated Outputs:</strong> If the Gemini API is unconfigured or returns an error, InvoiceIQ surfaces the real error message instead of generating mock extractions or fake confidence percentages.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>
                <strong>Session Persistence:</strong> Invoice history is stored locally in <code className="font-mono text-xs bg-slate-100 px-1 rounded">sessionStorage</code> and can be cleared or exported to CSV at any time.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
