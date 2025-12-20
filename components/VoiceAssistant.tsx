
import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Command, Loader2, VolumeX, Volume2, Square } from 'lucide-react';
import { ViewState } from '../types';
import { getConversationalResponse, chatWithInventory } from '../services/geminiService';
import { supabase } from '../services/supabase';

interface VoiceAssistantProps {
  onNavigate: (view: ViewState) => void;
  onLogout: () => void;
  isLoggedIn: boolean;
  currentView: ViewState;
  onInput?: (text: string) => void; 
}

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onNavigate, onLogout, isLoggedIn, currentView, onInput }) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = true;

      recognition.onstart = () => {
        // Stop any current speech before starting a new listening session
        stopSpeaking();
        setIsListening(true);
        setFeedback('Listening...');
        setTranscript('');
        transcriptRef.current = '';
      };

      recognition.onresult = (event: any) => {
        const currentTranscript = event.results[0][0].transcript;
        setTranscript(currentTranscript);
        transcriptRef.current = currentTranscript;
      };

      recognition.onend = () => {
        setIsListening(false);
        const finalTranscript = transcriptRef.current;
        if (finalTranscript) {
            processCommand(finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error !== 'no-speech') {
            setFeedback('Error: ' + event.error);
        }
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
    }
  }, [isLoggedIn, currentView]);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1;
      utterance.rate = 1.05;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const processCommand = async (cmd: string) => {
    const lowerCmd = cmd.toLowerCase().trim();
    if (!lowerCmd) return;

    // Check for "Stop" or "Be quiet" commands
    if (lowerCmd.includes('stop') || lowerCmd.includes('quiet') || lowerCmd.includes('shut up') || lowerCmd.includes('cancel')) {
        stopSpeaking();
        setFeedback('Audio terminated.');
        return;
    }

    let actionTaken = false;

    // --- Enhanced Smart Navigation ---
    const navIntents = ['go to', 'navigate to', 'show me', 'open', 'switch to', 'take me to', 'find'];
    
    const backKeywords = ['home', 'home page', 'homepage', 'go home', 'back', 'return'];
    if (backKeywords.some(k => lowerCmd.includes(k))) {
        const targetView = isLoggedIn ? ViewState.DASHBOARD : ViewState.LANDING;
        if (currentView !== targetView) {
            onNavigate(targetView);
            speak(isLoggedIn ? 'Returning to Clinical Dashboard' : 'Going to Home Page');
            return;
        }
    }

    const routes: { keys: string[], view: ViewState, authReq?: boolean }[] = [
      { keys: ['dashboard', 'my board', 'main menu', 'control center'], view: ViewState.DASHBOARD, authReq: true },
      { keys: ['login', 'sign in', 'log in'], view: ViewState.LOGIN },
      { keys: ['register', 'sign up', 'join'], view: ViewState.REGISTER },
      { keys: ['scanner', 'scan medicine', 'medicine scanner', 'camera'], view: ViewState.SCANNER },
      { keys: ['analysis', 'body explorer', 'anatomy', 'medical info', 'condition'], view: ViewState.BODY_EXPLORER },
      { keys: ['map', 'globe', 'explore world', 'world health', 'earth'], view: ViewState.EXPLORE },
      { keys: ['cabinet', 'stock', 'cupboard', 'inventory list'], view: ViewState.MEDICINE_CABINET, authReq: true },
      { keys: ['terminal', 'sales terminal', 'shop', 'pos'], view: ViewState.SALES_TERMINAL, authReq: true },
      { keys: ['history', 'transactions', 'audit', 'logs'], view: ViewState.TRANSACTION_HISTORY, authReq: true },
      { keys: ['forecasting', 'forecast', 'demand', 'prediction'], view: ViewState.FORECASTING, authReq: true },
    ];

    for (const route of routes) {
      const isNavIntent = navIntents.some(intent => lowerCmd.includes(intent));
      const keyMatch = route.keys.find(key => lowerCmd.includes(key));
      
      if (keyMatch && (isNavIntent || lowerCmd === keyMatch)) {
          if (route.authReq && !isLoggedIn) {
              speak('Access denied. Authentication required for this terminal.');
              actionTaken = true;
              break;
          }
          onNavigate(route.view);
          speak(`Initializing ${route.keys[0]} module.`);
          actionTaken = true;
          break;
      }
    }

    // --- Conversational Logic Fallback ---
    if (!actionTaken) {
      setIsProcessing(true);
      setFeedback('Thinking...');
      
      try {
        let aiResponse = "";
        
        // Special case: Stock/Inventory questions if logged in as owner
        const isStockQuestion = lowerCmd.includes('stock') || lowerCmd.includes('inventory') || lowerCmd.includes('how many');
        
        if (isStockQuestion && isLoggedIn) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase.from('profiles').select('medical_token, role').eq('id', user.id).single();
            if (profile?.role === 'medowner') {
              const token = profile.medical_token || user.id;
              const { data: inventory } = await supabase.from('inventory_stock').select('*').eq('owner_token', token);
              aiResponse = await chatWithInventory(cmd, inventory || []);
            }
          }
        }

        if (!aiResponse) {
          aiResponse = await getConversationalResponse(cmd, `Active View: ${currentView}`);
        }

        setFeedback(aiResponse);
        speak(aiResponse);
      } catch (error) {
        speak("Connectivity failure. System recalibrating.");
      } finally {
        setIsProcessing(false);
      }
    }

    if (onInput) {
        onInput(cmd);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current || isProcessing) return;
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  if (!isSupported) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {(isListening || isProcessing || feedback || isSpeaking) && (
        <div className="bg-slate-900/95 backdrop-blur-xl text-white px-6 py-4 rounded-[2rem] shadow-2xl border border-white/10 max-w-xs mb-2 animate-in slide-in-from-bottom-4 flex flex-col gap-3">
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-2">
                <Command size={14} className="text-teal-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Neural Link</span>
             </div>
             {isSpeaking && (
                 <button 
                    onClick={stopSpeaking}
                    className="flex items-center gap-1.5 px-2 py-1 bg-rose-500/20 text-rose-400 rounded-lg hover:bg-rose-500/40 transition-colors"
                 >
                    <Square size={10} fill="currentColor" />
                    <span className="text-[9px] font-black uppercase">Stop</span>
                 </button>
             )}
           </div>
           
           <div className="flex flex-col gap-2">
               <p className="text-sm font-semibold leading-relaxed">
                 {isProcessing ? 'Analyzing signal...' : (transcript || feedback)}
                 {isListening && <span className="animate-pulse ml-1 text-teal-400">_</span>}
               </p>
               
               {isSpeaking && (
                   <div className="flex items-end gap-0.5 h-3 mt-2">
                       {[...Array(5)].map((_, i) => (
                           <div 
                               key={i} 
                               className="w-1 bg-teal-500 rounded-full animate-ekg" 
                               style={{ height: '100%', animationDelay: `${i * 0.1}s`, animationDuration: '0.8s' }}
                           />
                       ))}
                   </div>
               )}
           </div>
        </div>
      )}

      <button 
        onClick={toggleListening}
        disabled={isProcessing}
        className={`p-5 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.3)] transition-all duration-300 relative group flex items-center justify-center ${
          isListening 
            ? 'bg-rose-600 text-white scale-110 ring-4 ring-rose-500/30' 
            : 'bg-slate-900 text-white hover:scale-105 hover:bg-indigo-600 ring-4 ring-white/10'
        } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isListening ? (
          <>
            <span className="absolute inset-0 rounded-full border-2 border-white/50 animate-ping opacity-75"></span>
            <MicOff size={28} />
          </>
        ) : isProcessing ? (
          <Loader2 size={28} className="animate-spin" />
        ) : (
          <Mic size={28} />
        )}
      </button>
    </div>
  );
};
