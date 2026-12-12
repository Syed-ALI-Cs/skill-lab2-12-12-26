import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { validateInvoice } from './src/lib/validation.ts';
import type { ConfidenceScores, ExtractedInvoiceData } from './src/types/invoice.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
  },
});

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function detectMimeFromMagicBytes(buffer: Buffer, declaredMime: string, fileName: string): string | null {
  if (buffer.length < 4) return null;

  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // Reject mismatch if extension/mime is invalid
  const ext = path.extname(fileName).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(declaredMime) && ['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)) {
    return null; // Failed magic byte check for claimed binary format
  }

  return null;
}

const invoiceResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    vendorName: {
      type: Type.STRING,
      nullable: true,
      description: 'Legal or merchant name of the vendor issuing the invoice or receipt, or null if absent.',
    },
    vendorAddress: {
      type: Type.STRING,
      nullable: true,
      description: 'Full mailing address of the vendor if present, or null.',
    },
    invoiceNumber: {
      type: Type.STRING,
      nullable: true,
      description: 'Invoice or receipt identifier/number exactly as printed, or null if missing.',
    },
    invoiceDate: {
      type: Type.STRING,
      nullable: true,
      description:
        'Invoice issue date normalized to YYYY-MM-DD if valid and unambiguous; if malformed/invalid on the document, preserve exact printed string; null if missing.',
    },
    dueDate: {
      type: Type.STRING,
      nullable: true,
      description:
        'Payment due date normalized to YYYY-MM-DD if valid and unambiguous; if malformed/invalid, preserve exact printed string; null if missing.',
    },
    currency: {
      type: Type.STRING,
      nullable: true,
      description: '3-letter ISO currency code such as USD, EUR, GBP, INR, CAD, or null if not stated.',
    },
    subtotal: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Printed subtotal before tax as a number, or null if not present.',
    },
    tax: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Printed tax amount as a number, or null if not present.',
    },
    grandTotal: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Printed grand total / total amount due as a number, or null if not present.',
    },
    lineItems: {
      type: Type.ARRAY,
      description: 'List of itemized lines extracted from the invoice or receipt.',
      items: {
        type: Type.OBJECT,
        properties: {
          description: {
            type: Type.STRING,
            nullable: true,
            description: 'Description of product or service.',
          },
          quantity: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Numeric quantity, or null if absent.',
          },
          unitPrice: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Unit price as a number, or null if absent.',
          },
          lineTotal: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Printed line total amount as a number, or null if absent.',
          },
        },
        required: ['description', 'quantity', 'unitPrice', 'lineTotal'],
      },
    },
  },
  required: [
    'vendorName',
    'vendorAddress',
    'invoiceNumber',
    'invoiceDate',
    'dueDate',
    'currency',
    'subtotal',
    'tax',
    'grandTotal',
    'lineItems',
  ],
};

const EXTRACTION_SYSTEM_INSTRUCTION = `You are a strict, high-precision invoice and receipt data extraction engine.
Rules:
1. Extract ONLY facts explicitly visible in the provided invoice, receipt, or text.
2. NEVER hallucinate, guess, or invent missing fields. Return null for any unavailable or unreadable field.
3. NEVER recalculate, correct, or "fix" numbers printed on the document. If a line item total, subtotal, or grand total has a math mistake on the document, extract the exact printed numbers verbatim so downstream arithmetic validators can detect the error.
4. Normalize valid dates to YYYY-MM-DD when unambiguous. However, if the printed date is impossible or malformed (e.g., 2026-02-30, 2026-13-45, or 99/99/2026), preserve the exact printed date string verbatim without altering it.
5. Return currency as a 3-letter code (e.g., USD, EUR, GBP, INR) when identifiable from currency symbols or text, or null if unclear.
6. Return pure JSON matching the response schema.`;

function parseGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Configured Gemini extraction model was not found or is currently unavailable.',
    };
  }
  return {
    status: 502,
    message: `Gemini extraction failed: ${raw.slice(0, 240)}`,
  };
}

async function runExtractionWithRetry(
  ai: GoogleGenAI,
  parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>
) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: invoiceResponseSchema,
          seed: 42,
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient = msg.includes('503') || msg.includes('timeout') || msg.includes('econnreset');
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600));
    }
  }
  throw lastErr;
}

function buildUnavailableConfidence(): ConfidenceScores {
  return {
    vendorName: null,
    invoiceNumber: null,
    invoiceDate: null,
    subtotal: null,
    tax: null,
    grandTotal: null,
    sourceNote: 'N/A — Per-field token logprobs are not returned by this structured endpoint.',
  };
}

function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const configured = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      geminiConfigured: configured,
      model: 'gemini-4-hydrogen',
    });
  });

  app.post(
    '/api/extract',
    (req: Request, res: Response, next: NextFunction) => {
      const contentType = req.headers['content-type'] || '';
      if (contentType.includes('multipart/form-data')) {
        upload.single('file')(req, res, (err: unknown) => {
          if (err) {
            if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                error: 'File exceeds the 10 MB maximum upload limit.',
              });
            }
            return res.status(400).json({
              error: err instanceof Error ? err.message : 'Invalid file upload.',
            });
          }
          return next();
        });
      } else {
        return next();
      }
    },
    async (req: Request, res: Response) => {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run AI extraction.',
        });
      }

      try {
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

        if (req.file) {
          if (!req.file.buffer || req.file.buffer.length === 0) {
            return res.status(400).json({
              error: 'Uploaded file is empty (0 bytes). Please upload a valid invoice PDF or image.',
            });
          }

          const verifiedMime = detectMimeFromMagicBytes(
            req.file.buffer,
            req.file.mimetype,
            req.file.originalname
          );

          if (!verifiedMime) {
            return res.status(400).json({
              error:
                'Unsupported or corrupted file format. Only valid PDF, JPG, JPEG, and PNG documents are accepted.',
            });
          }

          parts.push({
            inlineData: {
              mimeType: verifiedMime === 'image/jpg' ? 'image/jpeg' : verifiedMime,
              data: req.file.buffer.toString('base64'),
            },
          });
          parts.push({
            text: `Extract all invoice or receipt fields from this uploaded document (${req.file.originalname}). Return null for missing fields and preserve printed numbers verbatim.`,
          });
        } else {
          const textInput = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
          if (!textInput) {
            return res.status(400).json({
              error: 'No file or invoice text was provided. Upload a PDF/image or paste invoice text.',
            });
          }
          if (textInput.length > 150000) {
            return res.status(400).json({
              error: 'Pasted invoice text exceeds the 150,000 character limit.',
            });
          }

          parts.push({
            text: `Extract all invoice or receipt fields from the following document text. Return null for missing fields and preserve printed numbers and dates verbatim.\n\n---\n${textInput}\n---`,
          });
        }

        const response = await runExtractionWithRetry(ai, parts);
        const rawJsonText = response.text?.trim();

        if (!rawJsonText) {
          return res.status(502).json({
            error: 'Gemini returned an empty response for this document. Verify the document is readable.',
          });
        }

        let parsedData: ExtractedInvoiceData;
        try {
          parsedData = JSON.parse(rawJsonText) as ExtractedInvoiceData;
        } catch {
          return res.status(502).json({
            error: 'Gemini returned malformed JSON that could not be parsed.',
            rawPreview: rawJsonText.slice(0, 300),
          });
        }

        const validation = validateInvoice(parsedData);
        const confidence = buildUnavailableConfidence();

        return res.json({
          extracted: parsedData,
          confidence,
          validation,
        });
      } catch (err) {
        const mapped = parseGeminiError(err);
        return res.status(mapped.status).json({
          error: mapped.message,
        });
      }
    }
  );

  return app;
}

async function startServer() {
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`InvoiceIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
