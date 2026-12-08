import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env.local first (local overrides), then .env
dotenv.config({ path: ['.env.local', '.env'] });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(express.json());

// Google GenAI client (server-side only). Created only when an API key exists,
// so local runs without a key use the deterministic fallback silently.
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

// Helper to clamp deltas strictly between -2 and +2
function clampDelta(val: any): number {
  if (typeof val !== 'number' || isNaN(val)) return 0;
  return Math.max(-2, Math.min(2, Math.round(val)));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    model: 'gemini-3.8-flash',
  });
});

// Resolution API endpoint
app.post('/api/action', async (req, res) => {
  try {
    const { encounter, action, currentState, relevantFacts } = req.body;

    if (!encounter || !action || !currentState) {
      return res.status(400).json({ error: 'Parâmetros incompletos na requisição.' });
    }

    // Deterministic mechanical deltas come from code rules (action.deltas)
    const delta_fome = clampDelta(action.deltas?.delta_fome);
    const delta_humanidade = clampDelta(action.deltas?.delta_humanidade);
    const delta_suspeita = clampDelta(action.deltas?.delta_suspeita);

    // Keep narrative memory tokens low: maximum 2 concise relevant facts
    const sanitizedFacts: string[] = Array.isArray(relevantFacts)
      ? relevantFacts
          .slice(0, 2)
          .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
      : [];

    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback if API key is not present in local development
    if (!apiKey || !ai) {
      console.warn('GEMINI_API_KEY não configurada. Utilizando narrativa local determinística.');
      return res.json({
        narrativa: [
          'Você agiu com prudência através das vielas úmidas da metrópole.',
          'A noite continua sua marcha silenciosa enquanto você mantém sua vigilância.',
        ],
        delta_fome,
        delta_humanidade,
        delta_suspeita,
        fallback: true,
      });
    }

    const systemInstruction = `Você é o narrador de horror pessoal do jogo "A Caçada Noturna" no universo gótico de Vampiro: A Máscara.
Sua ÚNICA responsabilidade é narrar as consequências imediatas da ação do jogador. As regras mecânicas são controladas pelo sistema.

CONTRATO:
1. Retorne estritamente um JSON com a propriedade "narrativa".
2. "narrativa" deve ser um array com EXATAMENTE 2 frases curtas, em português, atmosféricas, tensas e elegantes.
3. Não inclua regras, números, deltas ou cálculos no texto. Apenas narrativa imersiva de RPG de horror pessoal.`;

    const factsSnippet =
      sanitizedFacts.length > 0
        ? `\n- Contexto de escolhas anteriores: ${sanitizedFacts.join(' ')}`
        : '';

    const userPrompt = `CENÁRIO:
- Horário: ${currentState.horario} (Rodada ${currentState.rodada}/7)
- Encontro: ${encounter.titulo} (${encounter.descricao})
- Ação Escolhida: ${action.label} (${action.descricao})
- Efeitos imediatos no mundo: Fome ${delta_fome >= 0 ? '+' : ''}${delta_fome}, Humanidade ${delta_humanidade >= 0 ? '+' : ''}${delta_humanidade}, Suspeita ${delta_suspeita >= 0 ? '+' : ''}${delta_suspeita}.${factsSnippet}

Narração:`;

    // Generate narrative with transient retry
    let response: any;
    let lastErr: any;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: userPrompt,
          config: {
            systemInstruction,
            temperature: 0.2,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                narrativa: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exatamente duas frases curtas em português narrando as consequências imediatas da ação.',
                },
              },
              required: ['narrativa'],
            },
          },
        });
        break;
      } catch (callErr: any) {
        lastErr = callErr;
        const msg = String(callErr?.message || '');
        if ((msg.includes('503') || msg.includes('429')) && attempt === 0) {
          await new Promise((res) => setTimeout(res, 1000));
          continue;
        }
        throw callErr;
      }
    }

    if (!response) {
      throw lastErr || new Error('Falha ao obter resposta do modelo Gemini.');
    }

    let text = response.text ? response.text.trim() : '';
    if (!text) {
      throw new Error('Resposta vazia recebida do modelo Gemini.');
    }

    // Clean potential markdown backticks
    if (text.startsWith('```json')) {
      text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (text.startsWith('```')) {
      text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    text = text.trim();

    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch (parseErr) {
      console.error('Falha ao interpretar JSON retornado pelo Gemini:', text);
      throw new Error('Formato JSON inválido retornado pelo modelo.');
    }

    let narrativa = Array.isArray(parsed.narrativa)
      ? parsed.narrativa.filter((s: any) => typeof s === 'string' && s.trim().length > 0)
      : [];

    if (narrativa.length === 0) {
      narrativa = [
        'A noite reage friamente à sua escolha nas sombras da metrópole.',
        'O eco dos seus passos desaparece na bruma gótica sem deixar rastros.',
      ];
    } else if (narrativa.length === 1) {
      narrativa.push('O silêncio sombrio da madrugada volta a imperar.');
    } else if (narrativa.length > 2) {
      narrativa = narrativa.slice(0, 2);
    }

    // Extract real token usage metadata from API response
    const usage = response.usageMetadata
      ? {
          prompt: response.usageMetadata.promptTokenCount,
          candidates: response.usageMetadata.candidatesTokenCount,
          total: response.usageMetadata.totalTokenCount,
        }
      : undefined;

    return res.json({
      narrativa,
      delta_fome,
      delta_humanidade,
      delta_suspeita,
      tokens_used: usage,
    });
  } catch (err: any) {
    console.error('Erro na requisição /api/action:', err);
    return res.status(502).json({
      error: 'Falha na comunicação com o oráculo de IA.',
      message: err?.message || 'Erro desconhecido',
    });
  }
});

// Vite integration
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[A Caçada Noturna] Servidor rodando em http://localhost:${PORT} (${isProd ? 'produção' : 'desenvolvimento'})`);
  });
}

startServer();
