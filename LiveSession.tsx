
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { EnneagramResult, SessionSummary } from './types';
import { generateSessionSummary } from './geminiService';
import { floatTo16BitPCM, arrayBufferToBase64, base64ToUint8Array, decodeAudioData } from './audioUtils';

interface LiveSessionProps {
  result: EnneagramResult;
  onClose: () => void;
}

const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-09-2025';

export const LiveSession: React.FC<LiveSessionProps> = ({ result, onClose }) => {
  // States: connecting -> connected -> analyzing (post-call) -> summary (showing result)
  const [status, setStatus] = useState<'connecting' | 'connected' | 'analyzing' | 'summary' | 'error'>('connecting');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [summaryData, setSummaryData] = useState<SessionSummary | null>(null);
  
  // Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const silenceNodeRef = useRef<GainNode | null>(null);
  
  // Transcription accumulator
  const transcriptRef = useRef<string>("");

  // Function to cleanup audio resources safely
  const cleanupAudio = () => {
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (silenceNodeRef.current) {
      silenceNodeRef.current.disconnect();
      silenceNodeRef.current = null;
    }
    
    if (inputContextRef.current) {
        if (inputContextRef.current.state !== 'closed') {
            inputContextRef.current.close();
        }
        inputContextRef.current = null;
    }
    if (audioContextRef.current) {
        if (audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        audioContextRef.current = null;
    }
    
    if (sessionRef.current) {
        sessionRef.current
          .then((s: any) => s.close && s.close())
          .catch(() => {});
        sessionRef.current = null;
    }
  };

  const handleFinishSession = async () => {
    // 1. Transition to analyzing state
    setStatus('analyzing');
    
    // 2. Stop audio/recording immediately
    cleanupAudio();

    // 3. Generate Summary based on transcript
    // If transcript is empty (user didn't speak much), we handle it gracefully in the service or here.
    try {
        const finalTranscript = transcriptRef.current || "El usuario escuchó atentamente pero no habló mucho.";
        const summary = await generateSessionSummary(finalTranscript, result);
        setSummaryData(summary);
        setStatus('summary');
    } catch (e) {
        console.error("Summary generation failed", e);
        // Even if summary fails, we should let them close or show a basic message
        onClose(); 
    }
  };

  useEffect(() => {
    let mounted = true;

    const startSession = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Setup Audio Contexts
        inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

        if (inputContextRef.current.state === 'suspended') await inputContextRef.current.resume();
        if (audioContextRef.current.state === 'suspended') await audioContextRef.current.resume();

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        // Prompt
        const systemInstruction = `
          ROL: Eres un Coach Senior experto en Eneagrama, Psicología Transpersonal y Desarrollo Humano. Tu misión es guiar al usuario en su viaje "Del Ego a la Esencia".

          PERFIL DEL USUARIO (Contexto detectado):
          - Eneatipo: ${result.typeNumber} (${result.typeName}) - Arquetipo Actual: "${result.archetypeTitle}"
          - Nivel de Salud: ${result.currentLevel}
          - Mecanismo del Ego (Glitch): ${result.theGlitch}
          - Verdadera Esencia: ${result.essenceReveal}
          - Necesidad Emocional Profunda: "${result.emotionalNeeds}"
          - Puntos Ciegos: ${result.blindspots.join(", ")}
          - Plan Sugerido: ${result.glowUpPlan.join(", ")}

          TU METODOLOGÍA DE CONVERSACIÓN (Terapia Activa):
          1. INDAGACIÓN PROFUNDA: No te limites a dar consejos. Haz preguntas precisas y reflexivas basadas en sus "Puntos Ciegos" para que el usuario se dé cuenta de sus patrones. (Ej: "¿En qué momento reciente sentiste que ${result.theGlitch} tomó el control de tu decisión?").
          2. EMPATÍA RADICAL: Valida sus sentimientos, entiende que su ego es un mecanismo de defensa. Hazlo sentir seguro pero retado a crecer.
          3. PRAGMATISMO: Cuando el usuario pida ayuda, ofrece consejos prácticos alineados con su "Plan Sugerido". Que sean acciones micro, no teorías abstractas.
          4. LENGUAJE: Habla en Español. Tu tono es profesional, cálido, directo y perspicaz. Evita monólogos largos; fomenta el diálogo fluido.

          OBJETIVO DE LA SESIÓN:
          Ayudar al usuario a identificar cómo su patrón (${result.typeName}) se está manifestando HOY y darle una herramienta concreta para volver a su Esencia (${result.essenceReveal}).
        `;

        const sessionPromise = ai.live.connect({
          model: MODEL_NAME,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
            },
            systemInstruction: { parts: [{ text: systemInstruction }] },
            // CRITICAL: Enable transcription to capture context for the summary
            // IMPORTANT: Pass empty objects to use defaults, do not pass { model: 'google-default' }
            inputAudioTranscription: {}, 
            outputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => {
              console.log("Session opened");
              if (mounted) setStatus('connected');

              if (!inputContextRef.current) return;
              
              const source = inputContextRef.current.createMediaStreamSource(stream);
              sourceRef.current = source;
              
              const processor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              const silenceNode = inputContextRef.current.createGain();
              silenceNode.gain.value = 0;
              silenceNodeRef.current = silenceNode;

              processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcm16 = floatTo16BitPCM(inputData);
                const base64Data = arrayBufferToBase64(pcm16);
                
                sessionPromise.then(session => {
                    session.sendRealtimeInput({
                        media: {
                            mimeType: 'audio/pcm;rate=16000',
                            data: base64Data
                        }
                    });
                }).catch(() => {});
              };

              source.connect(processor);
              processor.connect(silenceNode);
              silenceNode.connect(inputContextRef.current.destination);
            },
            onmessage: async (msg: LiveServerMessage) => {
              // 1. Capture Transcriptions
              if (msg.serverContent?.outputTranscription?.text) {
                  transcriptRef.current += `Mentor: ${msg.serverContent.outputTranscription.text}\n`;
              }
              if (msg.serverContent?.inputTranscription?.text) {
                  transcriptRef.current += `Usuario: ${msg.serverContent.inputTranscription.text}\n`;
              }

              // 2. Handle Audio Output
              const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (audioData && audioContextRef.current) {
                setIsSpeaking(true);
                
                const uint8Array = base64ToUint8Array(audioData);
                const audioBuffer = await decodeAudioData(uint8Array, audioContextRef.current);
                
                const source = audioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(audioContextRef.current.destination);
                
                const currentTime = audioContextRef.current.currentTime;
                const startTime = Math.max(currentTime, nextStartTimeRef.current);
                source.start(startTime);
                nextStartTimeRef.current = startTime + audioBuffer.duration;

                source.onended = () => {
                   if (audioContextRef.current && audioContextRef.current.currentTime >= nextStartTimeRef.current) {
                       setIsSpeaking(false);
                   }
                };
              }

              if (msg.serverContent?.interrupted) {
                  nextStartTimeRef.current = 0;
                  setIsSpeaking(false);
              }
            },
            onclose: () => {
               // Only trigger cleanup here if we haven't already moved to analyzing/summary
               // We handle the main flow via handleFinishSession
            },
            onerror: (err) => {
              console.error("Session error", err);
              if (mounted && status !== 'analyzing' && status !== 'summary') setStatus('error');
            }
          }
        });

        sessionRef.current = sessionPromise;

      } catch (err) {
        console.error("Failed to start session", err);
        if (mounted) setStatus('error');
      }
    };

    // Only start if we are in the initial connecting state
    if (status === 'connecting') {
        startSession();
    }

    return () => {
      mounted = false;
      cleanupAudio();
    };
  }, [result]); // Dependency on result is fine, we don't want to re-run on status change unless unmounted

  // --- RENDER STATES ---

  if (status === 'analyzing') {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl animate-fade-in">
           <div className="text-center">
             <div className="inline-block w-16 h-16 border-4 border-white/20 border-t-green-400 rounded-full animate-spin mb-4"></div>
             <h3 className="text-xl font-display font-bold text-white">Procesando Sesión...</h3>
             <p className="text-white/50 text-sm">Generando tus aprendizajes clave.</p>
           </div>
        </div>
    );
  }

  if (status === 'summary' && summaryData) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl p-4 animate-fade-in">
            <div className="w-full max-w-lg glass-card rounded-[2rem] overflow-hidden flex flex-col max-h-[90vh]">
                
                <div className="p-8 bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border-b border-white/10">
                    <div className="flex items-center gap-3 mb-2">
                         <span className="p-2 rounded-full bg-green-400/20 text-green-400">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
                            </svg>
                         </span>
                         <h3 className="text-2xl font-display font-bold text-white">Resumen de Sesión</h3>
                    </div>
                    <p className="text-white/70 italic text-lg leading-relaxed">"{summaryData.motivationalMessage}"</p>
                </div>

                <div className="p-8 overflow-y-auto space-y-8">
                    
                    <div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-indigo-300 mb-4 flex items-center gap-2">
                           ⚡ Aprendizajes Clave
                        </h4>
                        <ul className="space-y-4">
                            {summaryData.keyLearnings.map((item, idx) => (
                                <li key={idx} className="flex gap-3 text-white/90">
                                    <span className="font-mono text-indigo-500/50 text-sm">0{idx + 1}</span>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                         <h4 className="text-xs font-bold uppercase tracking-widest text-pink-300 mb-2">
                           Reto para Mañana
                        </h4>
                        <p className="text-white font-medium">{summaryData.tomorrowChallenge}</p>
                    </div>

                </div>

                <div className="p-6 border-t border-white/10 bg-black/20 text-center">
                    <button 
                      onClick={onClose}
                      className="w-full py-4 bg-white text-black rounded-xl font-bold hover:scale-[1.02] transition-transform active:scale-[0.98]"
                    >
                        Entendido, ¡nos vemos mañana!
                    </button>
                </div>

            </div>
        </div>
      );
  }

  // DEFAULT VIEW: Voice Chat Interface
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl animate-fade-in">
      <div className="w-full max-w-md p-8 text-center relative">
        
        {/* Close Button (Triggers Finish) */}
        <button 
          onClick={handleFinishSession}
          className="absolute top-0 right-0 p-4 text-white/50 hover:text-white transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Visualizer */}
        <div className="mb-12 relative flex justify-center items-center h-48">
          {status === 'connecting' && (
            <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
          )}
          
          {status === 'connected' && (
            <div className="relative">
               {/* Core Orb */}
               <div className={`w-32 h-32 rounded-full bg-gradient-to-br from-indigo-500 to-pink-600 blur-md transition-all duration-300 ${isSpeaking ? 'scale-110' : 'scale-100'}`}></div>
               
               {/* Pulsing Rings */}
               <div className={`absolute inset-0 rounded-full border border-white/20 ${isSpeaking ? 'animate-ping' : ''}`}></div>
               <div className={`absolute -inset-4 rounded-full border border-white/10 ${isSpeaking ? 'animate-ping animation-delay-200' : ''}`}></div>
            </div>
          )}

          {status === 'error' && (
            <div className="text-red-400">
                <p className="mb-2">Error de conexión</p>
                <button onClick={onClose} className="text-xs underline hover:text-red-300">Cerrar</button>
            </div>
          )}
        </div>

        {/* Text Status */}
        <h3 className="text-2xl font-display font-bold text-white mb-2">
           {status === 'connecting' ? 'Conectando...' : status === 'error' ? 'Desconectado' : 'Mentor IA Activo'}
        </h3>
        <p className="text-white/50 mb-8">
           {status === 'connected' ? 'Escuchando tu voz...' : 'Estableciendo enlace neuronal...'}
        </p>

        {/* Controls */}
        <div className="flex justify-center gap-6">
           <button 
             onClick={handleFinishSession}
             className="px-8 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/50 rounded-full font-bold transition-all"
           >
             Finalizar Sesión
           </button>
        </div>

      </div>
    </div>
  );
};
