/**
 * Servidor Express + Vite para Control de Asistencia Inteligente IA.
 * Gestiona la entrega de la aplicación React y expone el endpoint seguro /api/analyze
 * para generar conclusiones ejecutivas mediante Google Gemini (@google/genai).
 */
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  // Endpoint de análisis ejecutivo con IA (Módulo 8)
  app.post("/api/analyze", async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(400).json({
          error:
            "No se encontró una clave válida de GEMINI_API_KEY en el servidor. Configura el secreto GEMINI_API_KEY en el panel Settings > Secrets.",
        });
      }

      const { summary, customPrompt } = req.body ?? {};
      if (!summary) {
        return res.status(400).json({
          error: "Faltan los datos resumidos de asistencia para ejecutar el análisis.",
        });
      }

      const promptText = `
Analiza los siguientes indicadores y estadísticas reales de asistencia laboral de la organización y genera conclusiones ejecutivas claras, objetivas y accionables en español.

${customPrompt ? `Enfoque adicional solicitado por el usuario: "${String(customPrompt).slice(0, 400)}"` : ""}

Datos consolidados de asistencia:
${JSON.stringify(summary, null, 2)}

Instrucciones:
- Basa todas tus afirmaciones estrictamente en los datos proporcionados (nombres, fechas, promedios, horas, tardanzas, salidas anticipadas, registros incompletos y duplicidades).
- Usa un lenguaje profesional, claro y sencillo dirigido a Talento Humano, Seguridad Física y Operaciones.
- Incluye cifras concretas (horas, porcentajes, promedios o nombres exactos) en cada sección.
`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: promptText,
        config: {
          systemInstruction:
            "Eres un analista senior de analítica de personas (People Analytics), control de acceso y gestión operativa. Respondes exclusivamente en español con precisión cuantitativa y recomendaciones prácticas.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resumenEjecutivo: {
                type: Type.STRING,
                description:
                  "Síntesis ejecutiva general del comportamiento de asistencia del periodo analizado.",
              },
              empleadosPuntuales: {
                type: Type.STRING,
                description:
                  "Hallazgos sobre los colaboradores con mayor puntualidad y cumplimiento horario.",
              },
              empleadosMasHoras: {
                type: Type.STRING,
                description:
                  "Análisis de los colaboradores con mayor carga de horas laboradas y posibles señales de sobreesfuerzo.",
              },
              diasMenorAsistencia: {
                type: Type.STRING,
                description:
                  "Identificación de los días con menor asistencia o mayor tasa de incidencias.",
              },
              comportamientosAtipicos: {
                type: Type.STRING,
                description:
                  "Detección de comportamientos atípicos: marcaciones incompletas, duplicidades consecutivas o variaciones bruscas.",
              },
              tendenciasHorarias: {
                type: Type.STRING,
                description:
                  "Análisis de las tendencias reales de hora promedio de ingreso y salida frente al horario oficial.",
              },
              recomendaciones: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Lista de 4 a 6 recomendaciones concretas y accionables para Gestión Humana, Seguridad y Supervisión.",
              },
            },
            required: [
              "resumenEjecutivo",
              "empleadosPuntuales",
              "empleadosMasHoras",
              "diasMenorAsistencia",
              "comportamientosAtipicos",
              "tendenciasHorarias",
              "recomendaciones",
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: "El modelo no devolvió contenido analítico. Intenta nuevamente.",
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ analysis: parsed });
    } catch (err: unknown) {
      console.error("Error en /api/analyze:", err);
      const message =
        err instanceof Error ? err.message : "Error inesperado al consultar Gemini API.";

      if (message.includes("403") || message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")) {
        return res.status(403).json({
          error:
            "La clave GEMINI_API_KEY es inválida o no tiene permisos. Verifica la configuración en Settings > Secrets.",
        });
      }
      if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
        return res.status(429).json({
          error:
            "Se alcanzó el límite de solicitudes de la API de Gemini. Espera unos segundos e intenta de nuevo.",
        });
      }

      return res.status(500).json({
        error: `No fue posible completar el análisis con IA: ${message}`,
      });
    }
  });

  // Integración de Vite en desarrollo o archivos estáticos en producción
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Control de Asistencia Inteligente IA activo en http://localhost:${PORT}`);
  });
}

startServer();
