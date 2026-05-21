import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from "@google/genai";
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log("=== SERVER STARTING - ENV DIAGNOSTICS ===");
  console.log("Keys in process.env:", Object.keys(process.env).filter(k => k.includes("GEMINI") || k.includes("KEY") || k.includes("API") || k.includes("VITE")));
  console.log("GEMINI_API_KEY defined:", !!process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY ? `(length: ${process.env.GEMINI_API_KEY.length})` : "(falsy)");
  console.log("=========================================");

  // Increase payload limit for audio base64
  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.post("/api/evaluate-neurospot", async (req, res) => {
    try {
      const { targetWords, base64Audio, mimeType, readingMethod = 'texto' } = req.body;
      
      let apiKey = process.env.GEMINI_API_KEY;
      
      // Fallback: search case-insensitively for keys containing "GEMINI"
      if (!apiKey) {
        const possibleKeys = Object.keys(process.env);
        const matchedKey = possibleKeys.find(key => {
          const k = key.toUpperCase();
          return k.includes("GEMINI") && (k.includes("KEY") || k.includes("API"));
        });
        if (matchedKey) {
          console.log(`Fallback: Encontrada chave de API no env: "${matchedKey}"`);
          apiKey = process.env[matchedKey];
        }
      }

      if (!apiKey) {
        // Safe list of environment variable names to help debug
        const availableKeys = Object.keys(process.env).filter(k => 
          !k.startsWith("NVM_") && !k.startsWith("PATH") && k !== "LS_COLORS" && !k.includes("PASS") && !k.includes("SECRET")
        );
        throw new Error(`GEMINI_API_KEY não configurada no servidor. Variáveis disponíveis: [${availableKeys.join(", ")}]. Por favor, configure a chave em Configurações > Secrets.`);
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `Você atuará como um "detector de palavras-chave" altamente configurável, focado em identificar a presença de palavras específicas em uma gravação de áudio de alunos neurodivergentes e não alfabetizados.

${readingMethod === 'imagem' ? `**CONTEXTO ESPECIAL (AVALIAÇÃO POR NOMEAÇÃO DE FIGURAS):**
Você está avaliando um aluno neurodivergente em uma tarefa de nomeação de figuras. O aluno verá uma imagem de uma das palavras-alvo e deverá dizer o nome dela.
1. Aceite variações fonéticas (ex: "caro" para "carro").
2. Identifique a intenção comunicativa: se o som emitido remeter ao objeto na imagem, valide como ACERTO.
3. Retorne o timestamp exato de quando o aluno identificou a imagem.` : ''}

**Input:**
1. Arquivo de áudio.
2. Lista de palavras-alvo (palavras_alvo_esperadas): ${JSON.stringify(targetWords)}.

**Instruções para a Análise:**
1. **Foco Exclusivo nas Palavras-Alvo:** Identifique a presença de QUALQUER palavra da lista alvo no áudio.
2. **Tolerância Fonética:** Demonstre alta tolerância a variações fonéticas e sotaques/pronúncias atípicas.
3. **Filtragem de Ruído:** Ignore sons, vocalizações, hesitações ou palavras que não estejam na lista alvo.
4. **Detecção de Múltiplas Ocorrências:** Registre cada vez que uma palavra for dita.
5. **Confiança:** Forneça um score de confiança (0.0 a 1.0).

**Estrutura de Saída (JSON Obrigatório):**
{
  "palavras_alvo_esperadas": [string],
  "palavras_reconhecidas": [
    {
      "palavra": string,
      "confianca": number,
      "timestamp_inicio_ms": number,
      "timestamp_fim_ms": number
    }
  ],
  "metodo_leitura": "${readingMethod}",
  "resumo_deteccao": {
    "total_palavras_alvo_esperadas": number,
    "total_palavras_detectadas_com_sucesso": number,
    "palavras_detectadas_por_tipo": {
      "palavra": number
    }
  },
  "observacoes_adicionais": string
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'audio/wav',
                  data: base64Audio
                }
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response text from Gemini");
      }
      res.json(JSON.parse(responseText));
    } catch (error: any) {
      console.error("NeuroSpot Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
