import React, { useState, useRef, useEffect, useCallback } from 'react';
import { QUESTIONS, EnneagramResult, HealthLevel } from './types';
import { analyzeUser } from './geminiService';
import { LiveSession } from './LiveSession';

// --- Icons (Thinner, more modern) ---
const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 19.75l-4.373-8.48a.75.75 0 0 1 .84-.92l8.52 1.283a.75.75 0 0 0 .64-1.35L12 3 7.6 15.5l2.213.404ZM12 15v.01M16 20h.01M20 16h.01M20 12h.01" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 8.25 21 12m0 0-3.75 3.75M21 12H3" />
  </svg>
);

const BoltIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
  </svg>
);

const HeartIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    </svg>
);

const MicrophoneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
  </svg>
);

// --- Components ---

const IntroScreen = ({ onStart }: { onStart: () => void }) => (
  <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
    <div className="relative z-10 max-w-4xl w-full text-center">
      <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-8 animate-fade-in">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
        <span className="text-xs uppercase tracking-widest font-medium text-white/70">Psicología IA</span>
      </div>
      
      <h1 className="text-5xl md:text-9xl font-display font-bold mb-6 tracking-tighter leading-none text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-white/40 drop-shadow-2xl">
        AURA<br />DIGITAL
      </h1>
      
      <p className="text-lg md:text-2xl text-white/60 mb-12 max-w-lg mx-auto font-light leading-relaxed">
        Descifra tu código interno. De la máscara social a tu versión más auténtica en 5 preguntas.
      </p>
      
      <button
        onClick={onStart}
        className="group relative inline-flex items-center gap-4 px-8 py-4 md:px-10 md:py-5 bg-white text-black rounded-full font-bold uppercase tracking-wider text-sm transition-all hover:scale-105 active:scale-95 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]"
      >
        <span>Iniciar Escaneo</span>
        <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center group-hover:rotate-45 transition-transform duration-300">
          <ArrowRightIcon />
        </div>
      </button>
    </div>
  </div>
);

const QuestionScreen = ({ 
  question, 
  value, 
  onChange, 
  onNext, 
  onPrev, 
  isLast 
}: { 
  question: typeof QUESTIONS[0], 
  value: string, 
  onChange: (val: string) => void, 
  onNext: () => void, 
  onPrev: () => void,
  isLast: boolean
}) => {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [question.id]);

  const progress = (question.id / QUESTIONS.length) * 100;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6">
      <div className="w-full max-w-2xl glass-card rounded-3xl p-6 md:p-12 relative overflow-hidden">
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <div className="flex justify-between items-center mb-6 md:mb-8">
          <span className="text-white/40 font-mono text-xs tracking-widest uppercase">
            Dato 0{question.id}
          </span>
          <span className="px-3 py-1 rounded-full bg-white/5 text-[10px] md:text-xs font-bold tracking-wider text-indigo-300 border border-indigo-500/20">
            {question.category}
          </span>
        </div>

        <h2 className="text-2xl md:text-4xl font-display font-medium text-white mb-4 leading-tight">
          {question.text}
        </h2>

        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-pink-600 rounded-2xl opacity-20 group-hover:opacity-40 transition duration-500 blur"></div>
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={question.placeholder}
            className="relative w-full bg-black/40 border border-white/10 text-white p-5 rounded-xl min-h-[160px] md:min-h-[180px] focus:outline-none focus:border-white/30 transition-all duration-300 resize-none text-base md:text-lg placeholder:text-white/20 leading-relaxed font-light"
          />
        </div>

        <div className="flex justify-between items-center mt-8 md:mt-10">
          <button 
            onClick={onPrev}
            disabled={question.id === 1}
            className={`text-white/40 hover:text-white text-sm font-medium transition-colors p-2 ${question.id === 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          >
            ← Atrás
          </button>
          
          <button
            onClick={onNext}
            disabled={value.trim().length < 3}
            className="flex items-center gap-3 px-6 py-3 md:px-8 md:py-4 bg-white text-black rounded-full font-bold text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95"
          >
            {isLast ? "Analizar" : "Siguiente"}
          </button>
        </div>
      </div>
    </div>
  );
};

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
    <div className="relative mb-8">
       <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-pink-500 blur-xl opacity-50 animate-pulse"></div>
       <div className="relative w-20 h-20 md:w-24 md:h-24 border-4 border-white/10 border-t-white rounded-full animate-spin"></div>
    </div>
    <h3 className="text-3xl md:text-4xl font-display font-bold text-white mb-2">Procesando Aura</h3>
    <p className="text-white/50 font-mono text-sm typing-effect">Conectando al núcleo neuronal...</p>
  </div>
);

const ResultScreen = ({ result, onRestart, onStartLive }: { result: EnneagramResult, onRestart: () => void, onStartLive: () => void }) => {
  return (
    <div className="min-h-screen pb-20 pt-8 px-4 md:px-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8 md:mb-12 sticky top-0 z-20 bg-[#050505]/80 backdrop-blur-sm py-4">
        <div className="font-display font-bold text-xl md:text-2xl tracking-tighter">AURA DIGITAL</div>
        <button onClick={onRestart} className="text-xs md:text-sm font-bold text-white/50 hover:text-white transition-colors uppercase tracking-widest px-3 py-1 bg-white/5 rounded-full">
          Reiniciar
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Main Profile Card - Left Column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card rounded-[2rem] p-6 md:p-8 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
            
            <div className="inline-block p-4 rounded-full border border-white/10 bg-white/5 mb-6 shadow-[0_0_30px_rgba(255,255,255,0.1)]">
              <span className="text-4xl">✨</span>
            </div>
            
            <h2 className="text-5xl md:text-6xl font-display font-bold mb-2 bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
              Tipo {result.typeNumber}
            </h2>
            <h3 className="text-lg md:text-xl font-medium text-indigo-300 mb-1">{result.typeName}</h3>
            <div className="text-xs md:text-sm text-white/40 mb-8 uppercase tracking-widest">{result.archetypeTitle}</div>
            
            <div className="p-4 rounded-xl bg-black/20 border border-white/5 backdrop-blur-sm mb-8">
              <div className="flex justify-between text-xs text-white/40 mb-2 font-mono uppercase">
                <span>Ego</span>
                <span>Esencia</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden flex">
                <div style={{ width: `${result.technicalTracking.ego_score}%` }} className="bg-pink-500 h-full shadow-[0_0_10px_rgba(236,72,153,0.5)]"></div>
                <div style={{ width: `${result.technicalTracking.essence_score}%` }} className="bg-indigo-500 h-full shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
              </div>
            </div>

            {/* LIVE BUTTON - Added here as requested */}
            <button 
              onClick={onStartLive}
              className="w-full group relative flex items-center justify-center gap-3 px-6 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-indigo-500/30 active:scale-95"
            >
               <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></span>
               <div className="relative flex items-center gap-2">
                 <MicrophoneIcon />
                 <span>Hablar con Mentor IA</span>
               </div>
               <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-400"></span>
                </span>
            </button>
          </div>

          <div className="glass-card rounded-[2rem] p-6 md:p-8">
             <h4 className="font-display text-lg mb-6 flex items-center gap-2">
               <BoltIcon /> Superpoderes
             </h4>
             <ul className="space-y-3">
               {result.superpowers.map((s, i) => (
                 <li key={i} className="flex items-start gap-3 text-white/80 text-sm">
                   <span className="text-green-400 mt-1">●</span> {s}
                 </li>
               ))}
             </ul>
          </div>

          <div className="glass-card rounded-[2rem] p-6 md:p-8 border-pink-500/20">
             <h4 className="font-display text-lg mb-6 flex items-center gap-2 text-pink-300">
               ⚠️ Puntos Ciegos
             </h4>
             <ul className="space-y-3">
               {result.blindspots.map((s, i) => (
                 <li key={i} className="flex items-start gap-3 text-white/80 text-sm">
                   <span className="text-pink-400 mt-1">×</span> {s}
                 </li>
               ))}
             </ul>
          </div>
        </div>

        {/* Deep Dive - Right Column */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Status Banner */}
          <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-white/40 mb-1">Vibe Actual</div>
              <div className="text-lg md:text-xl font-display font-bold text-white">{result.currentLevel}</div>
            </div>
            <div className="px-4 py-2 bg-white/10 rounded-lg text-sm italic text-white/80 border-l-2 border-indigo-400 mt-2 md:mt-0 w-full md:w-auto">
              "{result.mantra}"
            </div>
          </div>

          {/* Vibe Check & Essence */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass-card rounded-[2rem] p-6 md:p-8 bg-gradient-to-br from-red-900/20 to-transparent">
               <h4 className="text-xs font-bold uppercase tracking-widest text-red-300 mb-4">El Glitch (Ego)</h4>
               <p className="text-base md:text-lg leading-relaxed text-white/90 font-light">{result.vibeCheck}</p>
               <div className="mt-6 pt-6 border-t border-white/5">
                 <div className="text-xs text-red-400 mb-1 font-mono">CAUSA RAÍZ</div>
                 <div className="text-lg md:text-xl font-display">{result.theGlitch}</div>
               </div>
            </div>

            <div className="glass-card rounded-[2rem] p-6 md:p-8 bg-gradient-to-br from-indigo-900/20 to-transparent border-indigo-500/30">
               <h4 className="text-xs font-bold uppercase tracking-widest text-indigo-300 mb-4">Potencial Real</h4>
               <p className="text-base md:text-lg leading-relaxed text-white/90 font-light">{result.essenceReveal}</p>
               <div className="mt-6 pt-6 border-t border-white/5">
                 <div className="text-xs text-indigo-400 mb-1 font-mono">NECESIDAD EMOCIONAL</div>
                 <div className="text-sm">{result.emotionalNeeds}</div>
               </div>
            </div>
          </div>

          {/* Action Plan */}
          <div className="glass-card rounded-[2rem] p-6 md:p-10 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-24 bg-green-500/10 blur-[80px] rounded-full pointer-events-none"></div>
             
             <h3 className="font-display text-xl md:text-2xl font-bold mb-8 flex items-center gap-3">
               <span className="w-8 h-8 rounded-full bg-green-400 text-black flex items-center justify-center text-sm">⚡</span>
               Plan de Glow Up
             </h3>

             <div className="grid gap-4">
               {result.glowUpPlan.map((step, idx) => (
                 <div key={idx} className="group flex gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                    <span className="font-display font-bold text-xl text-white/20 group-hover:text-green-400 transition-colors">0{idx + 1}</span>
                    <p className="text-white/90 pt-1 text-sm md:text-base">{step}</p>
                 </div>
               ))}
             </div>

             <div className="mt-8 p-6 rounded-xl bg-gradient-to-r from-purple-900/40 to-indigo-900/40 border border-white/10 flex items-start gap-4">
                <div className="p-2 bg-white/10 rounded-lg text-purple-300 shrink-0">
                  <HeartIcon />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-purple-300 mb-1">Ritual Diario</div>
                  <p className="text-white/90 text-sm md:text-base">{result.dailyRitual}</p>
                </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

// --- Main Controller ---

export default function App() {
  const [screen, setScreen] = useState<'intro' | 'question' | 'loading' | 'result'>('intro');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<EnneagramResult | null>(null);
  const [showLiveSession, setShowLiveSession] = useState(false);

  const handleStart = () => {
    setScreen('question');
  };

  const handleAnswerChange = (val: string) => {
    setAnswers(prev => ({ ...prev, [QUESTIONS[currentQuestionIndex].id]: val }));
  };

  const handleNext = async () => {
    if (currentQuestionIndex < QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setScreen('loading');
      const analysis = await analyzeUser(answers);
      setResult(analysis);
      setScreen('result');
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setResult(null);
    setScreen('intro');
    setShowLiveSession(false);
  };

  const handleStartLive = useCallback(() => {
    setShowLiveSession(true);
  }, []);

  const handleCloseLive = useCallback(() => {
    setShowLiveSession(false);
  }, []);

  return (
    <div className="antialiased selection:bg-pink-500 selection:text-white">
      {screen === 'intro' && <IntroScreen onStart={handleStart} />}
      {screen === 'question' && (
        <QuestionScreen 
          question={QUESTIONS[currentQuestionIndex]}
          value={answers[QUESTIONS[currentQuestionIndex].id] || ''}
          onChange={handleAnswerChange}
          onNext={handleNext}
          onPrev={handlePrev}
          isLast={currentQuestionIndex === QUESTIONS.length - 1}
        />
      )}
      {screen === 'loading' && <LoadingScreen />}
      {screen === 'result' && result && (
        <>
          <ResultScreen 
            result={result} 
            onRestart={handleRestart} 
            onStartLive={handleStartLive}
          />
          {showLiveSession && (
            <LiveSession 
              result={result} 
              onClose={handleCloseLive} 
            />
          )}
        </>
      )}
    </div>
  );
}