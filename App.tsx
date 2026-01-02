
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Compass, 
  Cpu, 
  User, 
  Sparkles, 
  ChevronRight, 
  Zap, 
  MousePointer2, 
  Keyboard,
  Info
} from 'lucide-react';
import { getCopilotSuggestions } from './geminiService';
import { Suggestion, CopilotMode, ControlMetrics } from './types';

// Helper component for the gauge
const SteeringWheelGauge = ({ balance }: { balance: number }) => {
  const rotation = (balance - 50) * 1.8; // Map 0-100 to -90 to 90 deg
  return (
    <div className="relative w-48 h-48 flex items-center justify-center">
      <div className="absolute inset-0 border-4 border-zinc-800 rounded-full"></div>
      <div 
        className="transition-transform duration-700 ease-out"
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <Compass size={64} className={`${balance > 50 ? 'text-blue-400' : 'text-purple-400'}`} strokeWidth={1} />
      </div>
      <div className="absolute bottom-4 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
        {balance > 70 ? 'Manual Control' : balance < 30 ? 'High Autonomy' : 'Balanced Co-pilot'}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [content, setContent] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<CopilotMode>(CopilotMode.ASSISTIVE);
  const [metrics, setMetrics] = useState<ControlMetrics>({
    humanWords: 0,
    aiWordsAccepted: 0,
    steeringBalance: 100
  });
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Fix: Use ReturnType<typeof setTimeout> to avoid "Cannot find namespace 'NodeJS'" error in browser environments.
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Calculate metrics whenever content or accepted AI words change
  useEffect(() => {
    const words = content.trim().split(/\s+/).filter(w => w.length > 0).length;
    const aiImpact = metrics.aiWordsAccepted;
    const total = words + aiImpact;
    const balance = total === 0 ? 100 : Math.max(0, Math.min(100, (words / (total || 1)) * 100));
    
    setMetrics(prev => ({
      ...prev,
      humanWords: words,
      steeringBalance: balance
    }));
  }, [content, metrics.aiWordsAccepted]);

  const fetchSuggestions = useCallback(async (text: string) => {
    if (!text || text.length < 5 || mode === CopilotMode.PASSIVE) return;
    
    setIsLoading(true);
    const results = await getCopilotSuggestions(text, mode);
    setSuggestions(results);
    setIsLoading(false);
  }, [mode]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    
    // AI "steps back" when user is typing actively
    setSuggestions([]);
    
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 1500); // 1.5s pause indicates human is "waiting" for a hint
  };

  const acceptSuggestion = (s: Suggestion) => {
    const wordCount = s.text.trim().split(/\s+/).length;
    setContent(prev => prev.trim() + " " + s.text + " ");
    setMetrics(prev => ({
      ...prev,
      aiWordsAccepted: prev.aiWordsAccepted + wordCount
    }));
    setSuggestions([]);
    if (textareaRef.current) textareaRef.current.focus();
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-200">
      {/* Header */}
      <header className="border-b border-zinc-800 p-6 flex justify-between items-center bg-zinc-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/20">
            <Compass className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">AI 副駕駛示意互動</h1>
            <p className="text-xs text-zinc-500 font-medium">Week 11: Control & Agency</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-zinc-900 p-1 rounded-full border border-zinc-800">
            {Object.values(CopilotMode).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  mode === m 
                    ? 'bg-zinc-100 text-zinc-900 shadow-sm' 
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
        
        {/* Left: Steering Context & Visuals */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-6">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-500">The Steering Wheel</h2>
            <SteeringWheelGauge balance={metrics.steeringBalance} />
            
            <div className="w-full space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500 flex items-center gap-1"><User size={12}/> Human Intention</span>
                <span className="font-mono text-blue-400">{Math.round(metrics.steeringBalance)}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all duration-500"
                  style={{ width: `${metrics.steeringBalance}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500 flex items-center gap-1"><Cpu size={12}/> AI Augmentation</span>
                <span className="font-mono text-purple-400">{Math.round(100 - metrics.steeringBalance)}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 transition-all duration-500"
                  style={{ width: `${100 - metrics.steeringBalance}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
             <div className="flex items-center gap-2 mb-4">
                <Info size={16} className="text-blue-400" />
                <h3 className="text-sm font-semibold">Interaction Rules</h3>
             </div>
             <ul className="space-y-3 text-xs text-zinc-400">
               <li className="flex gap-2">
                 <Keyboard size={14} className="shrink-0 text-zinc-600" />
                 <span>AI suggestions appear only when you pause, respecting your train of thought.</span>
               </li>
               <li className="flex gap-2">
                 <MousePointer2 size={14} className="shrink-0 text-zinc-600" />
                 <span>Click a ghost-suggestion to merge it into your work.</span>
               </li>
               <li className="flex gap-2">
                 <Zap size={14} className="shrink-0 text-zinc-600" />
                 <span>The "Steering Balance" monitors how much you rely on the machine vs. your own voice.</span>
               </li>
             </ul>
          </div>

          <div className="mt-auto p-4 border border-zinc-800 rounded-xl bg-zinc-900/30">
            <p className="text-xs text-zinc-500 italic text-center">
              "工具再強，方向盤仍然在你手上。"
            </p>
          </div>
        </section>

        {/* Right: Interactive Editor */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative flex-1 flex flex-col bg-zinc-900/30 rounded-2xl border border-zinc-800 overflow-hidden shadow-2xl">
            {/* Editor Toolbar */}
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
               <div className="flex items-center gap-2">
                 <div className={`w-2 h-2 rounded-full ${isLoading ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
                 <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
                    {isLoading ? 'Co-pilot thinking...' : 'Co-pilot ready'}
                 </span>
               </div>
               <div className="flex gap-4">
                 <span className="text-xs text-zinc-600 font-mono">WORDS: {metrics.humanWords}</span>
                 <span className="text-xs text-zinc-600 font-mono">AI AID: {metrics.aiWordsAccepted}</span>
               </div>
            </div>

            {/* Input Area */}
            <div className="relative flex-1 p-8">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={handleTextChange}
                placeholder="Start typing your thoughts here... AI will watch and offer hints if you pause."
                className="w-full h-full bg-transparent outline-none resize-none text-lg leading-relaxed placeholder:text-zinc-700 font-light"
                spellCheck={false}
              />
              
              {/* Ghost Suggestions Overlay Area */}
              {suggestions.length > 0 && !isLoading && (
                <div className="absolute top-8 left-8 right-8 pointer-events-none opacity-0 invisible">
                  {/* Invisible copy for positioning if needed, but for simplicity we'll show cards below */}
                </div>
              )}
            </div>

            {/* Suggestions Display (The "Receding" Interaction) */}
            <div className={`transition-all duration-500 ease-in-out border-t border-zinc-800 bg-zinc-900 ${suggestions.length > 0 ? 'h-auto py-6 px-8' : 'h-0 py-0 opacity-0 pointer-events-none'}`}>
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={16} className="text-purple-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">Suggested continuations</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {suggestions.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => acceptSuggestion(s)}
                    className="group relative flex items-start gap-3 p-4 bg-zinc-800/50 border border-zinc-700 hover:border-purple-500/50 hover:bg-zinc-800 rounded-xl transition-all text-left"
                  >
                    <div className="mt-1 shrink-0 p-1.5 rounded-md bg-zinc-700 group-hover:bg-purple-900/50 text-zinc-500 group-hover:text-purple-300">
                      {s.type === 'continuation' ? <ChevronRight size={14} /> : s.type === 'refinement' ? <Zap size={14}/> : <Info size={14}/>}
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-snug text-zinc-300 group-hover:text-zinc-100">{s.text}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-[10px] text-zinc-500 uppercase">{s.type}</span>
                        <div className="h-1 w-8 bg-zinc-700 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-purple-500" 
                            style={{ width: `${s.confidence * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <p className="mt-4 text-[10px] text-zinc-600 text-center uppercase tracking-tighter">
                Press any key to keep driving yourself, suggestions will recede.
              </p>
            </div>
          </div>
          
          <div className="flex justify-between px-2">
            <p className="text-xs text-zinc-600">
              Copilot Active: <span className="text-zinc-400">{mode} Mode</span>
            </p>
            <p className="text-xs text-zinc-600">
              Powered by Gemini 3 Flash
            </p>
          </div>
        </section>
      </main>

      {/* Footer / Status bar */}
      <footer className="bg-zinc-900/50 border-t border-zinc-800 p-3 text-center">
        <div className="flex justify-center items-center gap-8">
           <div className="flex items-center gap-2">
             <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
             <span className="text-[10px] uppercase font-bold text-zinc-400">Human Input System</span>
           </div>
           <div className="flex items-center gap-2">
             <div className="w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]"></div>
             <span className="text-[10px] uppercase font-bold text-zinc-400">AI Assistance Overlay</span>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
