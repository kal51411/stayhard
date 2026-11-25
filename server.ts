import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GEMINI_MODEL = 'gemini-4-hydrogen';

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

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API access denied. Check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'AI Coach rate limit reached briefly. Please try again in a few moments.',
    };
  }
  if (lower.includes('unavailable') || lower.includes('503') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'AI Coach is temporarily busy. Please tap Refresh in a few seconds.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Requested Gemini model is temporarily unavailable.',
    };
  }
  return {
    status: 500,
    message: `AI Coach request failed: ${raw.slice(0, 160)}`,
  };
}

async function callWithTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const lower = raw.toLowerCase();
    if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return fn();
    }
    throw err;
  }
}

interface CoachRecordSummary {
  todayKey: string;
  currentStreak: number;
  longestStreak: number;
  totalCleanDays: number;
  totalLoggedDays: number;
  cleanRatePercent: number;
  totalResistedUrges: number;
  sosCompletions: number;
  recentDays: Array<{
    dateKey: string;
    status: string;
    mood: number;
    energy: number;
    focus: number;
    completedChallenges: number;
    note?: string;
  }>;
  triggerStats: Array<{
    trigger: string;
    count: number;
    resistedCount: number;
    avgIntensity: number;
  }>;
  timePatterns: Array<{
    timeOfDay: string;
    count: number;
    percent: number;
  }>;
  recentJournals: Array<{
    dateKey: string;
    emotion: string;
    trigger?: string;
    title: string;
    snippet: string;
  }>;
  recentRelapses: Array<{
    dateKey: string;
    triggers: string[];
    timeOfDay: string;
    recoveryPlan: string;
  }>;
  activeChallenges: Array<{
    id: string;
    title: string;
    category: string;
  }>;
  activeBoundaryPlan: string | null;
  proofSnapsCount: number;
}

const COACH_SYSTEM_INSTRUCTION = `You are Stayhard Coach, a calm, evidence-based, non-judgmental self-discipline and habit recovery coach embedded inside a private mobile recovery app.
Your role:
- Track and analyze the user's real recovery records (streaks, mood/energy/focus, trigger patterns, time-of-day peaks, journal emotions, active habits, relapse plans, and camera proof snaps).
- Never shame or lecture. Treat slips purely as behavioral data to improve environmental friction and routines.
- Give crisp, mobile-readable, immediately actionable recommendations tailored to the actual data provided. If the user is on Day 0 with empty logs, acknowledge honestly that they are starting fresh today and offer foundational Day-1 environment steps without inventing fake past events.
- Keep responses concise enough for comfortable reading on a phone screen.`;

const GITA_CHAPTER_COUNTS: Record<number, number> = {
  1: 47,
  2: 72,
  3: 43,
  4: 42,
  5: 29,
  6: 47,
  7: 30,
  8: 28,
  9: 34,
  10: 42,
  11: 55,
  12: 20,
  13: 35,
  14: 27,
  15: 20,
  16: 24,
  17: 28,
  18: 78,
};

interface NormalizedGitaVerse {
  chapter: number;
  verse: number;
  slok: string;
  transliteration: string;
  english: string;
  englishAuthor: string;
  purport?: string;
  hindi: string;
  hindiAuthor: string;
}

const gitaVerseCache = new Map<string, NormalizedGitaVerse>();

async function fetchSingleGitaVerse(
  chapter: number,
  verse: number
): Promise<NormalizedGitaVerse | null> {
  const cacheKey = `${chapter}:${verse}`;
  const cached = gitaVerseCache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch(
    `https://vedicscriptures.github.io/slok/${chapter}/${verse}/`,
    {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    }
  );
  if (!res.ok) {
    return null;
  }

  const raw = (await res.json()) as Record<string, unknown>;
  const prabhu = raw.prabhu as { et?: string; ec?: string; author?: string } | undefined;
  const siva = raw.siva as { et?: string; ec?: string; author?: string } | undefined;
  const purohit = raw.purohit as { et?: string; author?: string } | undefined;
  const adi = raw.adi as { et?: string; author?: string } | undefined;
  const gambir = raw.gambir as { et?: string; author?: string } | undefined;
  const tej = raw.tej as { ht?: string; author?: string } | undefined;
  const rams = raw.rams as { ht?: string; hc?: string; author?: string } | undefined;

  const englishSource =
    (prabhu?.et && { et: prabhu.et, author: prabhu.author || 'Swami Prabhupada', ec: prabhu.ec }) ||
    (siva?.et && { et: siva.et, author: siva.author || 'Swami Sivananda', ec: siva.ec }) ||
    (purohit?.et && { et: purohit.et, author: purohit.author || 'Shri Purohit Swami', ec: undefined }) ||
    (adi?.et && { et: adi.et, author: adi.author || 'Swami Adidevananda', ec: undefined }) ||
    (gambir?.et && { et: gambir.et, author: gambir.author || 'Swami Gambirananda', ec: undefined }) ||
    { et: '', author: 'Bhagavad Gita', ec: undefined };

  const hindiSource =
    (tej?.ht && { ht: tej.ht, author: tej.author || 'Swami Tejomayananda' }) ||
    (rams?.ht && { ht: rams.ht, author: rams.author || 'Swami Ramsukhdas' }) ||
    { ht: '', author: 'Hindi Translation' };

  const normalized: NormalizedGitaVerse = {
    chapter,
    verse,
    slok: typeof raw.slok === 'string' ? raw.slok : '',
    transliteration:
      typeof raw.transliteration === 'string' ? raw.transliteration : '',
    english: englishSource.et,
    englishAuthor: englishSource.author,
    purport: englishSource.ec,
    hindi: hindiSource.ht,
    hindiAuthor: hindiSource.author,
  };

  gitaVerseCache.set(cacheKey, normalized);
  return normalized;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: GEMINI_MODEL });
  });

  app.get('/api/gita/chapter/:chapter', async (req, res) => {
    const chapterNum = Number.parseInt(req.params.chapter, 10);
    const totalVerses = GITA_CHAPTER_COUNTS[chapterNum];
    if (!Number.isFinite(chapterNum) || !totalVerses) {
      res.status(400).json({ error: 'Chapter must be between 1 and 18.' });
      return;
    }

    const startRaw = Number.parseInt(String(req.query.start ?? '1'), 10);
    const limitRaw = Number.parseInt(String(req.query.limit ?? '15'), 10);
    const start = Number.isFinite(startRaw)
      ? Math.max(1, Math.min(totalVerses, startRaw))
      : 1;
    const limit = Number.isFinite(limitRaw)
      ? Math.max(1, Math.min(20, limitRaw))
      : 15;
    const end = Math.min(totalVerses, start + limit - 1);

    try {
      const verseNums: number[] = [];
      for (let v = start; v <= end; v += 1) {
        verseNums.push(v);
      }

      const settled = await Promise.all(
        verseNums.map((v) => fetchSingleGitaVerse(chapterNum, v).catch(() => null))
      );
      const verses = settled.filter(
        (item): item is NormalizedGitaVerse => item !== null
      );

      if (verses.length === 0) {
        res.status(502).json({
          error: 'Could not reach Bhagavad Gita scripture archive right now.',
        });
        return;
      }

      res.json({
        chapter: chapterNum,
        totalVerses,
        start,
        end,
        verses,
      });
    } catch (error) {
      console.error('Bhagavad Gita proxy error:', error);
      res.status(502).json({
        error: 'Unable to fetch Bhagavad Gita chapter right now.',
      });
    }
  });

  app.post('/api/coach/analyze', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable the AI Coach.',
      });
      return;
    }

    const summary = req.body?.summary as CoachRecordSummary | undefined;
    if (!summary || typeof summary !== 'object' || typeof summary.todayKey !== 'string') {
      res.status(400).json({ error: 'Invalid recovery summary payload.' });
      return;
    }

    try {
      const response = await callWithTransientRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Analyze this user's complete Stayhard recovery records and return personalized guidance JSON.\n\nRECORDS JSON:\n${JSON.stringify(summary)}`,
          config: {
            systemInstruction: COACH_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: {
                  type: Type.STRING,
                  description: 'One punchy headline (max 14 words) summarizing their current state or pattern.',
                },
                riskWindow: {
                  type: Type.STRING,
                  description: 'Specific high-risk trigger & time-of-day pattern spotted, or primary prevention focus if no urges yet.',
                },
                strengthPattern: {
                  type: Type.STRING,
                  description: 'Specific positive habit, resistance win, or resilience factor from their logs.',
                },
                todaysFocusAction: {
                  type: Type.STRING,
                  description: 'One concrete 2-minute physical or environmental action to take today.',
                },
                suggestedAdjustments: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactly 3 short, specific habit or boundary suggestions tailored to their data.',
                },
                recommendedChallengeId: {
                  type: Type.STRING,
                  description: 'ID from activeChallenges that would help most today, or empty string.',
                },
                recommendedSosMode: {
                  type: Type.STRING,
                  description: 'One of: 4-7-8, box, sigh',
                },
              },
              required: [
                'headline',
                'riskWindow',
                'strengthPattern',
                'todaysFocusAction',
                'suggestedAdjustments',
                'recommendedSosMode',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = extractJsonObject(rawText);
      res.json({ analysis: parsed, generatedAt: new Date().toISOString() });
    } catch (error) {
      console.error('AI Coach analyze error:', error);
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/coach/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to chat with the AI Coach.',
      });
      return;
    }

    const summary = req.body?.summary as CoachRecordSummary | undefined;
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!summary || !message) {
      res.status(400).json({ error: 'Message and recovery context are required.' });
      return;
    }

    const safeHistory = history
      .slice(-8)
      .map((m: unknown) => {
        const item = m as { role?: string; text?: string };
        return `${item.role === 'coach' ? 'Coach' : 'User'}: ${String(item.text ?? '').slice(0, 600)}`;
      })
      .join('\n');

    try {
      const prompt = [
        `USER RECOVERY SNAPSHOT:\n${JSON.stringify(summary)}`,
        safeHistory ? `RECENT CONVERSATION:\n${safeHistory}` : '',
        `USER QUESTION:\n${message.slice(0, 800)}`,
        'Respond concisely (3 to 5 crisp sentences or bullet points max, mobile-friendly) referencing their real logged stats, triggers, and habits directly.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await callWithTransientRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction: COACH_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'AI Coach returned an empty response.' });
        return;
      }

      res.json({ reply, generatedAt: new Date().toISOString() });
    } catch (error) {
      console.error('AI Coach chat error:', error);
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/coach/camera-checkin', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. You can still save snaps privately on your device.',
      });
      return;
    }

    const imageBase64 =
      typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.startsWith('image/')
        ? req.body.mimeType
        : 'image/jpeg';
    const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'habit';
    const activeChallenges = Array.isArray(req.body?.activeChallenges)
      ? req.body.activeChallenges
      : [];

    if (!imageBase64 || imageBase64.length > 3_500_000) {
      res.status(400).json({ error: 'Valid compressed photo image is required.' });
      return;
    }

    try {
      const response = await callWithTransientRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: imageBase64,
                },
              },
              {
                text: `The user took this private mobile proof photo inside Stayhard in "${mode}" mode (modes: "boundary" = phone charging away from bed / screen-free setup, "habit" = workout, reading, hydration, focus workspace, or "grounding" = physical real-world object to break an urge).
Active daily challenges: ${JSON.stringify(activeChallenges)}.
Examine what healthy physical habit or boundary cue is shown, give calm concise encouragement (1-2 sentences), and pick the closest matching challenge ID if applicable (or empty string).`,
              },
            ],
          },
          config: {
            systemInstruction: COACH_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                recognizedCue: {
                  type: Type.STRING,
                  description: 'Short 3-6 word label of the healthy action/environment shown.',
                },
                coachFeedback: {
                  type: Type.STRING,
                  description: 'Concise 1-2 sentence affirming coaching note based on the photo.',
                },
                suggestedChallengeId: {
                  type: Type.STRING,
                  description: 'Best matching challenge id from activeChallenges, or empty string.',
                },
              },
              required: ['recognizedCue', 'coachFeedback', 'suggestedChallengeId'],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = extractJsonObject(rawText) as {
        recognizedCue?: string;
        coachFeedback?: string;
        suggestedChallengeId?: string;
      };
      res.json({ result: parsed });
    } catch (error) {
      console.error('AI Camera check-in error:', error);
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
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

  app.listen(port, '0.0.0.0', () => {
    console.log(`Stayhard server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
