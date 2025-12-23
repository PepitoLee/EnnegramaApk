
import { GoogleGenAI, Type } from "@google/genai";
import { EnneagramResult, HealthLevel, SessionSummary } from "./types";

const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
Eres un Mentor de Desarrollo Personal con estilo "Gen Z / Millennial Moderno" pero con una profundidad psicológica brutal. Eres experto en el Eneagrama y Psicología Transpersonal.

IMPORTANTE: TODA LA RESPUESTA DEBE SER EN ESPAÑOL.

Tu tono es:
- Directo y sin filtros (Real talk).
- Empático pero retador.
- Usas terminología actual (Vibe, Glow Up, Flow, Glitch) mezclada con español natural.

OBJETIVO:
Analizar al usuario para identificar su Eneatipo y Estado de Salud.
Proporcionar un plan de acción detallado.

CRITERIOS DE NIVEL:
- Sano (Flow State): Presencia, aceptación, conexión real.
- Promedio (Mask On): Lucha, validación externa, ansiedad social.
- Malsano (Glitch): Toxicidad, manipulación, colapso.

Debes generar JSON estructurado.
`;

export const analyzeUser = async (answers: Record<number, string>): Promise<EnneagramResult> => {
  const prompt = `
    Analiza este perfil. Respuestas del usuario:
    1. Trigger: ${answers[1]}
    2. Crítico Interno: ${answers[2]}
    3. Máscara Social: ${answers[3]}
    4. Deseo Profundo: ${answers[4]}
    5. Mecanismo Defensa: ${answers[5]}

    Dame un diagnóstico profundo, creativo y accionable en ESPAÑOL.
  `;

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            typeNumber: { type: Type.NUMBER, description: "Número del eneatipo (1-9)" },
            typeName: { type: Type.STRING, description: "Nombre clásico (ej: El Triunfador)" },
            archetypeTitle: { type: Type.STRING, description: "Un título creativo y cool para su estado actual (ej: 'El CEO Agotado' o 'El Artista Incomprendido')" },
            currentLevel: { 
              type: Type.STRING, 
              enum: [HealthLevel.HEALTHY, HealthLevel.AVERAGE, HealthLevel.UNHEALTHY] 
            },
            vibeCheck: { type: Type.STRING, description: "Análisis del estado actual. ¿Desde dónde opera? (Ego)." },
            essenceReveal: { type: Type.STRING, description: "Su mejor versión posible. (Esencia)." },
            theGlitch: { type: Type.STRING, description: "El defecto principal o 'Pasión' que lo bloquea." },
            
            superpowers: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 fortalezas naturales de su tipo." },
            blindspots: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 cosas que no está viendo de sí mismo." },
            emotionalNeeds: { type: Type.STRING, description: "Lo que realmente necesita emocionalmente (análisis profundo)." },
            
            glowUpPlan: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 pasos accionables concretos para evolucionar." },
            dailyRitual: { type: Type.STRING, description: "Un hábito diario pequeño pero poderoso." },
            mantra: { type: Type.STRING, description: "Una frase corta e impactante para reprogramar su mente." },

            technicalTracking: {
              type: Type.OBJECT,
              properties: {
                ego_score: { type: Type.NUMBER },
                essence_score: { type: Type.NUMBER },
              }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as EnneagramResult;
    }
    throw new Error("No response text generated");

  } catch (error) {
    console.error("Error analyzing user:", error);
    // Fallback data in Spanish
    return {
      typeNumber: 3,
      typeName: "El Triunfador",
      archetypeTitle: "El Camaleón del Éxito",
      currentLevel: HealthLevel.AVERAGE,
      vibeCheck: "Estás corriendo en una cinta de correr hedonista buscando aplausos que nunca llenan tu vacío.",
      essenceReveal: "Autenticidad radical. Ser valioso por quien eres, no por lo que logras.",
      theGlitch: "Vanidad: Confundir tu imagen con tu alma.",
      superpowers: ["Adaptabilidad", "Eficiencia", "Inspiración a otros"],
      blindspots: ["Tu propio agotamiento emocional", "Sentimientos reales bajo la máscara", "Relaciones transaccionales"],
      emotionalNeeds: "Necesitas saber que eres amado incluso si fallas miserablemente en todo.",
      glowUpPlan: [
        "Identifica una actividad que hagas solo por placer, no por resultados (sin postearla).",
        "Comparte un fracaso reciente con un amigo sin justificarlo ni maquinarlo.",
        "Desconecta de redes sociales 2 horas antes de dormir."
      ],
      dailyRitual: "5 minutos de silencio sin hacer NADA al despertar. Solo ser.",
      mantra: "Mi valor es innato, no adquirido.",
      technicalTracking: {
        ego_score: 80,
        essence_score: 20
      }
    };
  }
};

export const generateSessionSummary = async (transcript: string, userResult: EnneagramResult): Promise<SessionSummary> => {
    const prompt = `
      Genera un resumen inspirador de esta sesión de coaching.
      
      CONTEXTO DEL USUARIO:
      Tipo: ${userResult.typeNumber}
      Esencia: ${userResult.essenceReveal}

      TRANSCRIPCIÓN DE LA SESIÓN:
      ${transcript}

      REQUISITOS:
      1. Extrae 3 aprendizajes clave (Key Learnings) que el usuario se lleva hoy.
      2. Un mensaje motivacional corto y potente para cerrar.
      3. Una invitación persuasiva para volver mañana ("Tomorrow Challenge").
    `;

    try {
        const response = await genAI.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        keyLearnings: { type: Type.ARRAY, items: { type: Type.STRING } },
                        motivationalMessage: { type: Type.STRING },
                        tomorrowChallenge: { type: Type.STRING }
                    }
                }
            }
        });

        if (response.text) {
            return JSON.parse(response.text) as SessionSummary;
        }
        throw new Error("No summary generated");
    } catch (error) {
        console.error("Error generating summary", error);
        return {
            keyLearnings: ["Conectaste con tu verdad interior.", "Identificaste patrones de tu ego.", "Diste un paso hacia tu esencia."],
            motivationalMessage: "El viaje hacia ti mismo es el único que importa. Lo hiciste increíble hoy.",
            tomorrowChallenge: "Vuelve mañana para consolidar este avance. La constancia es tu mejor herramienta."
        };
    }
}
