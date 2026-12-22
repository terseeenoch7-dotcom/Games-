import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { GAMES_CATALOG } from './src/data/catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '6mb' }));

// Shared server-side Gemini client (never expose API key to browser)
const getAiClient = (): GoogleGenAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured. Check Settings > Secrets.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

// In-memory cache of game catalog embeddings produced by gemini-embedding-2
let cachedCatalogEmbeddings: number[][] | null = null;
let catalogEmbeddingPromise: Promise<number[][]> | null = null;

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function getApiErrorInfo(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string; code?: number };
  const rawStatus = Number(errorObj?.status ?? errorObj?.code) || 500;
  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const rawMessage = errorObj?.message || 'Unexpected Gemini API error.';

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'AI quota reached for the moment. Please try again shortly or upgrade your key in Settings > Secrets.',
    };
  }
  return { status, message: rawMessage.slice(0, 220) };
}

async function ensureCatalogEmbeddings(ai: GoogleGenAI): Promise<number[][]> {
  if (cachedCatalogEmbeddings && cachedCatalogEmbeddings.length === GAMES_CATALOG.length) {
    return cachedCatalogEmbeddings;
  }
  if (catalogEmbeddingPromise) {
    return catalogEmbeddingPromise;
  }

  catalogEmbeddingPromise = (async () => {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: GAMES_CATALOG.map((g) => g.searchProfile),
    });

    const vectors = (result.embeddings ?? []).map((e) => e.values ?? []);
    if (vectors.length !== GAMES_CATALOG.length || vectors.some((v) => v.length === 0)) {
      throw new Error('Failed to build game catalog embeddings.');
    }
    cachedCatalogEmbeddings = vectors;
    return vectors;
  })();

  try {
    return await catalogEmbeddingPromise;
  } finally {
    catalogEmbeddingPromise = null;
  }
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'gameearn' });
});

// Semantic & multimodal search using gemini-embedding-2 (ai.models.embedContent)
app.post('/api/games/search', async (req, res) => {
  try {
    const { query, imageBase64, imageMimeType, mood } = req.body ?? {};
    const cleanQuery = typeof query === 'string' ? query.trim().slice(0, 300) : '';
    const cleanMood = typeof mood === 'string' ? mood.trim().slice(0, 80) : '';
    const hasImage =
      typeof imageBase64 === 'string' &&
      imageBase64.length > 0 &&
      imageBase64.length <= 4_500_000 &&
      typeof imageMimeType === 'string' &&
      ALLOWED_IMAGE_MIMES.has(imageMimeType);

    if (!cleanQuery && !cleanMood && !hasImage) {
      res.status(400).json({ error: 'Enter a search phrase, mood, or upload an image to match games.' });
      return;
    }

    const ai = getAiClient();
    const catalogVectors = await ensureCatalogEmbeddings(ai);

    const textParts = [cleanQuery, cleanMood ? `Player mood: ${cleanMood}` : ''].filter(Boolean).join('. ');
    const queryContents: Array<string | { inlineData: { data: string; mimeType: string } }> = [];

    if (hasImage) {
      queryContents.push({
        inlineData: {
          data: imageBase64,
          mimeType: imageMimeType,
        },
      });
    }
    if (textParts) {
      queryContents.push(textParts);
    }

    const embedRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: queryContents.length === 1 ? queryContents[0] : queryContents,
    });

    const vectors = (embedRes.embeddings ?? []).map((e) => e.values ?? []).filter((v) => v.length > 0);
    if (!vectors.length) {
      res.status(502).json({ error: 'Embedding service did not return a vector.' });
      return;
    }

    // Average multimodal vectors when both image and text are provided
    const dim = vectors[0].length;
    const queryVector = new Array<number>(dim).fill(0);
    for (const vec of vectors) {
      for (let i = 0; i < dim; i++) {
        queryVector[i] += vec[i] ?? 0;
      }
    }
    for (let i = 0; i < dim; i++) {
      queryVector[i] /= vectors.length;
    }

    const rawScores = GAMES_CATALOG.map((game, idx) => ({
      game,
      raw: cosineSimilarity(queryVector, catalogVectors[idx]),
    }));

    const maxScore = Math.max(...rawScores.map((r) => r.raw));
    const minScore = Math.min(...rawScores.map((r) => r.raw));
    const spread = Math.max(maxScore - minScore, 0.05);

    const matches = rawScores
      .sort((a, b) => b.raw - a.raw)
      .map(({ game, raw }) => {
        const normalized = Math.round(Math.min(99, Math.max(35, 58 + ((raw - minScore) / spread) * 40)));
        return {
          id: game.id,
          title: game.title,
          category: game.category,
          similarity: normalized,
        };
      });

    res.json({
      matches,
      mode: hasImage ? 'multimodal' : 'semantic',
      queryLabel: hasImage
        ? cleanQuery || 'Uploaded image vibe'
        : textParts,
    });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Personalized Game Concierge powered by gemini-helium
app.post('/api/ai/recommend', async (req, res) => {
  try {
    const { mood, ageGroup, topMatches } = req.body ?? {};
    const safeMood = typeof mood === 'string' && mood.trim() ? mood.trim().slice(0, 120) : 'fun and relaxed';
    const safeAge = typeof ageGroup === 'string' && ageGroup.trim() ? ageGroup.trim().slice(0, 60) : 'all ages';
    const allowedIds = new Set(GAMES_CATALOG.map((g) => g.id));
    const candidateIds = Array.isArray(topMatches)
      ? topMatches.filter((id): id is string => typeof id === 'string' && allowedIds.has(id as never)).slice(0, 4)
      : [];

    const catalogSummary = GAMES_CATALOG.map((g) => `${g.id}: ${g.title} (${g.category}, ${g.ageLabel}) - ${g.subtitle}`).join('\n');

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a warm, upbeat, family-friendly Game Concierge for GameEarn, a clean casual arcade loved by kids and adults. Keep responses concise, joyful, and encouraging.',
      input: `Player mood: "${safeMood}". Group: "${safeAge}". Top semantic matches: ${candidateIds.join(', ') || 'none'}.\n\nAvailable games:\n${catalogSummary}\n\nRecommend 2 or 3 games from the list (use exact gameId values) and suggest a cheerful mini-challenge for today.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string', description: 'Short catchy greeting under 8 words' },
            summary: { type: 'string', description: 'Friendly 1-sentence recommendation note' },
            dailyChallenge: { type: 'string', description: 'One fun mini-goal players can try today' },
            picks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  gameId: { type: 'string' },
                  reason: { type: 'string', description: 'Short 1-line reason why this fits' },
                },
                required: ['gameId', 'reason'],
              },
            },
          },
          required: ['headline', 'summary', 'dailyChallenge', 'picks'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'No recommendation returned.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const sanitizedPicks = Array.isArray(parsed.picks)
      ? parsed.picks
          .filter((p: { gameId?: string; reason?: string }) => p && typeof p.gameId === 'string' && allowedIds.has(p.gameId as never))
          .slice(0, 3)
          .map((p: { gameId: string; reason?: string }) => ({
            gameId: p.gameId,
            reason: typeof p.reason === 'string' ? p.reason.slice(0, 140) : 'Great fit for your mood today!',
          }))
      : [];

    res.json({
      headline: typeof parsed.headline === 'string' ? parsed.headline : 'Picked Just For You',
      summary: typeof parsed.summary === 'string' ? parsed.summary : 'Have fun exploring these friendly games!',
      dailyChallenge: typeof parsed.dailyChallenge === 'string' ? parsed.dailyChallenge : 'Beat your personal best score once today.',
      picks: sanitizedPicks,
    });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Dynamic Trivia & Word Hunt generator powered by gemini-3.5-flash-lite
app.post('/api/ai/trivia', async (req, res) => {
  try {
    const { mode, topic, difficulty } = req.body ?? {};
    const safeMode = mode === 'words' ? 'words' : 'trivia';
    const safeTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 60) : 'Animals & Nature';
    const safeDiff =
      difficulty === 'Kids' || difficulty === 'Genius' ? difficulty : 'Family';

    const ai = getAiClient();

    if (safeMode === 'words') {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You create clean, wholesome, family-friendly word search lists. Every word must contain ONLY uppercase English letters A-Z, length 4 to 7 letters, no spaces or hyphens.',
        input: `Create 7 fun, recognizable words related to "${safeTopic}" with short kid-friendly clues.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              theme: { type: 'string' },
              words: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    clue: { type: 'string' },
                  },
                  required: ['word', 'clue'],
                },
              },
            },
            required: ['theme', 'words'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const cleaned = Array.isArray(parsed.words)
        ? parsed.words
            .map((w: { word?: string; clue?: string }) => ({
              word: String(w.word ?? '').toUpperCase().replace(/[^A-Z]/g, ''),
              clue: String(w.clue ?? '').slice(0, 80),
            }))
            .filter((w: { word: string }) => w.word.length >= 3 && w.word.length <= 8)
            .slice(0, 7)
        : [];

      if (cleaned.length < 4) {
        res.status(502).json({ error: 'Could not generate enough valid words. Try another topic.' });
        return;
      }

      res.json({
        theme: typeof parsed.theme === 'string' ? parsed.theme.slice(0, 40) : safeTopic,
        words: cleaned,
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You write cheerful, accurate, completely kid-safe multiple choice trivia questions with 4 short answer choices and a delightful 1-sentence fun fact.',
      input: `Create 5 trivia questions about "${safeTopic}" suitable for "${safeDiff}" level players. Ensure correctIndex is 0, 1, 2, or 3 and matches the truly correct option.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'integer' },
                  funFact: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'funFact'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions
          .filter(
            (q: { question?: string; options?: unknown; correctIndex?: unknown }) =>
              typeof q?.question === 'string' &&
              Array.isArray(q.options) &&
              q.options.length === 4 &&
              typeof q.correctIndex === 'number' &&
              q.correctIndex >= 0 &&
              q.correctIndex <= 3,
          )
          .slice(0, 5)
      : [];

    if (!questions.length) {
      res.status(502).json({ error: 'Could not generate trivia questions right now.' });
      return;
    }

    res.json({ questions });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Friendly post-game coach note powered by gemini-3.5-flash-lite
app.post('/api/ai/coach', async (req, res) => {
  try {
    const { gameTitle, score, bestScore, coinsEarned, won } = req.body ?? {};
    const safeTitle = typeof gameTitle === 'string' ? gameTitle.slice(0, 40) : 'the game';
    const safeScore = Number.isFinite(Number(score)) ? Number(score) : 0;
    const safeBest = Number.isFinite(Number(bestScore)) ? Number(bestScore) : 0;
    const safeCoins = Number.isFinite(Number(coinsEarned)) ? Number(coinsEarned) : 0;

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are a cheerful, wholesome arcade cheerleader for kids and adults. Respond in 1 or 2 crisp sentences with one friendly tip and warm encouragement. No markdown.',
      input: `Player just finished ${safeTitle}. Result: ${won ? 'Won' : 'Finished'}. Score: ${safeScore}. Previous best: ${safeBest}. Coins earned: ${safeCoins}. Give them a quick fun reaction and one practical tip.`,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'No coach message returned.' });
      return;
    }

    res.json({ message: text });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, '../dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GameEarn server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
