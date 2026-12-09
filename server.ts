import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_OPENROUTER_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  reasoning_details?: unknown;
}

function getOpenRouterConfig(): { apiKey: string; model: string } | null {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') {
    return null;
  }
  const model = (process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL).trim() || DEFAULT_OPENROUTER_MODEL;
  return { apiKey, model };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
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

function sanitizeHistory(rawHistory: unknown): ChatTurn[] {
  if (!Array.isArray(rawHistory)) return [];
  const clean: ChatTurn[] = [];
  for (const entry of rawHistory.slice(-10)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    if (obj.role !== 'user' && obj.role !== 'assistant') continue;
    if (typeof obj.content !== 'string' || !obj.content.trim()) continue;
    const turn: ChatTurn = {
      role: obj.role,
      content: obj.content.trim().slice(0, 4000),
    };
    if (obj.role === 'assistant' && obj.reasoning_details !== undefined) {
      turn.reasoning_details = obj.reasoning_details;
    }
    clean.push(turn);
  }
  return clean;
}

async function askWithOpenRouter(
  apiKey: string,
  model: string,
  systemInstruction: string,
  history: ChatTurn[],
  question: string
): Promise<{ answer: string; reasoning_details?: unknown }> {
  const messages: Array<Record<string, unknown>> = [
    { role: 'system', content: systemInstruction },
    ...history.map((turn) =>
      turn.role === 'assistant' && turn.reasoning_details !== undefined
        ? {
            role: 'assistant',
            content: turn.content,
            reasoning_details: turn.reasoning_details,
          }
        : {
            role: turn.role,
            content: turn.content,
          }
    ),
    { role: 'user', content: question },
  ];

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
      'X-Title': 'AI Decision Intelligence',
    },
    body: JSON.stringify({
      model,
      messages,
      reasoning: { enabled: true },
      temperature: 0.3,
      max_tokens: 900,
    }),
    signal: AbortSignal.timeout(45000),
  });

  const payload = (await response.json().catch(() => null)) as {
    error?: { message?: string; code?: number };
    choices?: Array<{ message?: { content?: string; reasoning_details?: unknown } }>;
  } | null;

  if (!response.ok) {
    const msg = payload?.error?.message || `OpenRouter request failed with status ${response.status}.`;
    const err = new Error(msg) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  const msg = payload?.choices?.[0]?.message;
  return {
    answer: (msg?.content ?? '').trim(),
    reasoning_details: msg?.reasoning_details,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant', async (req, res) => {
    try {
      const body = req.body as {
        question?: unknown;
        context?: unknown;
        history?: unknown;
      };

      if (typeof body?.question !== 'string' || !body.question.trim()) {
        res.status(400).json({ error: 'Please provide a question for the AI Assistant.' });
        return;
      }

      const trimmedQuestion = body.question.trim().slice(0, 2000);
      const safeContext =
        body.context && typeof body.context === 'object' && !Array.isArray(body.context)
          ? (body.context as Record<string, unknown>)
          : {};
      const history = sanitizeHistory(body.history);

      const openRouter = getOpenRouterConfig();
      const gemini = openRouter ? null : getGeminiClient();

      if (!openRouter && !gemini) {
        res.status(503).json({
          error:
            'OPENROUTER_API_KEY is not configured. Please add your OpenRouter API key in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = [
        'You are the AI Decision Intelligence executive business analyst.',
        'Answer user questions concisely and quantitatively using ONLY the live workspace metrics provided in the JSON snapshot below.',
        'Format currency values cleanly in INR (₹) or the metric units supplied in context, highlight key variances, and end with 1-2 actionable executive recommendations.',
        'Keep responses under 200 words unless a detailed breakdown is requested. Never fabricate numbers not present in context.',
        `\nLive Workspace Snapshot (JSON):\n${JSON.stringify(safeContext, null, 2)}`,
      ].join(' ');

      let answer = '';
      let reasoning_details: unknown;

      if (openRouter) {
        const result = await askWithOpenRouter(
          openRouter.apiKey,
          openRouter.model,
          systemInstruction,
          history,
          trimmedQuestion
        );
        answer = result.answer;
        reasoning_details = result.reasoning_details;
      } else if (gemini) {
        const transcript = [
          ...history.map((h) => `${h.role === 'user' ? 'Executive' : 'Analyst'}: ${h.content}`),
          `Executive: ${trimmedQuestion}`,
        ].join('\n\n');

        const response = await gemini.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: transcript,
          config: {
            systemInstruction,
          },
        });
        answer = (response.text ?? '').trim();
      }

      if (!answer) {
        res.status(502).json({ error: 'Received an empty response from the AI model.' });
        return;
      }

      res.json({ answer, reasoning_details });
    } catch (error) {
      const errWithStatus = error as Error & { status?: number };
      const errMsg = error instanceof Error ? error.message : 'AI assistant request failed.';
      console.error('AI Assistant error:', errMsg);
      const status =
        errWithStatus.status && errWithStatus.status >= 400 && errWithStatus.status < 600
          ? errWithStatus.status
          : errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID')
          ? 403
          : errMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Decision Intelligence server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
