
export enum HealthLevel {
  HEALTHY = "Sano (Flow State)",
  AVERAGE = "Promedio (Mask On)",
  UNHEALTHY = "Malsano (Glitch)"
}

export interface EnneagramResult {
  typeNumber: number;
  typeName: string; // e.g., "El Triunfador"
  archetypeTitle: string; // Creative title e.g. "El CEO Agotado"
  currentLevel: HealthLevel;
  
  // The Analysis
  vibeCheck: string; // "Punto de Partida"
  essenceReveal: string; // "True Essence"
  theGlitch: string; // "The Gap" / Passion
  
  // Detailed Needs & Growth
  superpowers: string[]; // Strengths
  blindspots: string[]; // Weaknesses
  emotionalNeeds: string; // "Lo que tu niño interior grita"
  
  // Actionable
  glowUpPlan: string[]; // 3 concrete steps
  dailyRitual: string; // One specific daily habit
  mantra: string; // Affirmation

  technicalTracking: {
    ego_score: number; // 0-100
    essence_score: number; // 0-100
  };
}

export interface SessionSummary {
  keyLearnings: string[]; // 3 main takeaways
  motivationalMessage: string; // Emotional closing
  tomorrowChallenge: string; // Invitation to return
}

export interface Question {
  id: number;
  category: string;
  text: string;
  placeholder: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 1,
    category: "DETONANTES",
    text: "¿Qué situación reciente te hizo sentir 'amenazado' o súper inseguro? Sé real.",
    placeholder: "Me ignoraron en el grupo y sentí que no existía..."
  },
  {
    id: 2,
    category: "CRÍTICO INTERNO",
    text: "Esa voz molesta en tu cabeza... ¿Qué te repite cuando fallas?",
    placeholder: "'Eres un fraude', 'Nunca serás suficiente'..."
  },
  {
    id: 3,
    category: "LA MÁSCARA",
    text: "¿Qué versión de ti 'vendes' en Instagram o con gente nueva para caer bien?",
    placeholder: "La persona exitosa, la chill que nada le afecta..."
  },
  {
    id: 4,
    category: "DESEO OCULTO",
    text: "Si nadie te juzgara, ¿qué es lo que realmente quieres ahora mismo?",
    placeholder: "Libertad total, que todos me admiren, paz mental..."
  },
  {
    id: 5,
    category: "MODO DEFENSA",
    text: "Cuando todo explota, ¿cómo reaccionas? ¿Te encierras, atacas o te evades?",
    placeholder: "Me pongo frío y lógico, o lloro en mi cuarto..."
  }
];
