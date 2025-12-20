
import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Loader2, 
  Bot, 
  Mic, 
  MicOff, 
  Volume2, 
  Navigation,
  Sparkles,
  Command,
  Square
} from 'lucide-react';
import { supabase } from '../services/supabase';
import { chatWithInventory } from '../services/geminiService';
import { ViewState } from '../types';

interface InventoryChatbotProps {
    onNavigate: (view: ViewState) => void;
}

export const InventoryChatbot: React.FC<InventoryChatbotProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([
    { role: 'bot', text: 'Clinical Assistant Active. I can navigate the terminal or analyze your inventory. Try saying "Go to forecasting".' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [inventory, setInventory] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      fetchInventory();
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // --- Voice Setup ---
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        stopSpeaking(); // Kill any current speech when user starts talking
        setIsListening(true);
      };
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSend(transcript);
      };

      recognitionRef.current = recognition;
    }
  }, [inventory]);

  const fetchInventory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
    const token = profile?.medical_token || user.id;
    const { data } = await supabase.from('inventory_stock').select('*').eq('owner_token', token);
    if (data) setInventory(data);
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1;
      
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

  const processNavigation = (text: string): boolean => {
    const lower = text.toLowerCase().trim();
    
    // Commands that mean "Back"
    if (lower === 'back' || lower === 'go back' || lower === 'return') {
        onNavigate(ViewState.DASHBOARD);
        const msg = "Returning to dashboard.";
        setMessages(prev => [...prev, { role: 'bot', text: msg }]);
        speak(msg);
        return true;
    }

    const routes: { keys: string[], view: ViewState }[] = [
      { keys: ['dashboard', 'home', 'main menu', 'control'], view: ViewState.DASHBOARD },
      { keys: ['scanner', 'scan', 'camera'], view: ViewState.SCANNER },
      { keys: ['analysis', 'body explorer', 'anatomy', 'diagnostic'], view: ViewState.BODY_EXPLORER },
      { keys: ['map', 'globe', 'explore world', 'earth'], view: ViewState.EXPLORE },
      { keys: ['forecasting', 'forecast', 'demand', 'prediction'], view: ViewState.FORECASTING },
      { keys: ['terminal', 'sales terminal', 'shop', 'pos'], view: ViewState.SALES_TERMINAL },
      { keys: ['history', 'transactions', 'audit', 'logs'], view: ViewState.TRANSACTION_HISTORY },
      { keys: ['cabinet', 'stock', 'cupboard', 'inventory list'], view: ViewState.MEDICINE_CABINET },
    ];

    const navIntents = ['go to', 'open', 'show', 'take me', 'switch to', 'navigate'];

    for (const route of routes) {
      const isNavIntent = navIntents.some(intent => lower.includes(intent));
      const keyMatch = route.keys.some(k => lower.includes(k));
      
      if (keyMatch && (isNavIntent || route.keys.includes(lower))) {
        onNavigate(route.view);
        const msg = `Navigating to ${route.keys[0]} module.`;
        setMessages(prev => [...prev, { role: 'bot', text: msg }]);
        speak(msg);
        return true;
      }
    }
    return false;
  };

  const handleSend = async (overrideInput?: string) => {
    const messageText = (overrideInput || input).trim();
    if (!messageText || isLoading) return;

    // Special case for manual stop
    if (messageText.toLowerCase() === 'stop' || messageText.toLowerCase() === 'quiet') {
        stopSpeaking();
        setMessages(prev => [...prev, { role: 'user', text: messageText }, { role: 'bot', text: 'Audio stopped.' }]);
        setInput('');
        return;
    }

    setMessages(prev => [...prev, { role: 'user', text: messageText }]);
    setInput('');
    setIsLoading(true);

    // First check for navigation
    const navDone = processNavigation(messageText);
    if (navDone) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await chatWithInventory(messageText, inventory);
      setMessages(prev => [...prev, { role: 'bot', text: response }]);
      speak(response);
    } catch (error) {
      const errorMsg = 'Connectivity issues detected. Please check terminal link.';
      setMessages(prev => [...prev, { role: 'bot', text: errorMsg }]);
      speak(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
  };

  return (
    <div className="fixed bottom-6 right-24 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="w-80 md:w-[400px] h-[550px] bg-white rounded-[2.5rem] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] border border-slate-100 flex flex-col overflow-hidden mb-4 animate-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="bg-slate-900 px-6 py-6 flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 border border-indigo-500/30 transition-all ${isListening || isSpeaking ? 'animate-pulse scale-110 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : ''}`}>
                <Bot size={24} />
              </div>
              <div>
                <h3 className="text-sm font-black tracking-tighter">Assistant Core</h3>
                <div className="flex items-center gap-1.5 mt-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${isListening ? 'bg-rose-400 animate-pulse' : isSpeaking ? 'bg-teal-400 animate-pulse' : 'bg-indigo-400'}`}></div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                        {isListening ? 'Listening...' : isSpeaking ? 'Speaking...' : 'Ready'}
                    </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
                {isSpeaking && (
                    <button 
                        onClick={stopSpeaking}
                        className="p-2 bg-white/10 text-rose-400 rounded-xl hover:bg-rose-500/20 transition-all flex items-center gap-1.5"
                        title="Stop Audio"
                    >
                        <Square size={14} fill="currentColor" />
                        <span className="text-[10px] font-black uppercase">Stop</span>
                    </button>
                )}
                <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-500">
                  <X size={20} />
                </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                <div className={`max-w-[85%] px-5 py-4 rounded-[1.5rem] text-sm font-semibold leading-relaxed ${
                  m.role === 'user' 
                    ? 'bg-slate-900 text-white shadow-md rounded-br-none' 
                    : 'bg-white border border-slate-200 text-slate-700 shadow-sm rounded-bl-none'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 px-5 py-4 rounded-[1.5rem] rounded-bl-none shadow-sm flex items-center gap-3">
                  <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Processing</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-5 bg-white border-t border-slate-100 flex items-center gap-3">
            <div className="relative flex-1 group">
                <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask or command navigation..."
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500 transition-all"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    <button 
                        onClick={toggleVoice}
                        className={`p-2 rounded-xl transition-all ${isListening ? 'bg-rose-500 text-white shadow-lg animate-pulse' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                        title="Voice Input"
                    >
                        {isListening ? <Mic size={18} /> : <MicOff size={18} />}
                    </button>
                </div>
            </div>
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className="p-4 bg-slate-900 text-white rounded-2xl hover:bg-indigo-600 disabled:opacity-50 transition-all shadow-xl group"
            >
              <Send size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>
          </div>
          
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                  <Sparkles size={10} className="text-amber-500" /> Multi-Vector AI
              </div>
              <div className="flex items-center gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                  <Navigation size={10} className="text-indigo-500" /> Active Navigation
              </div>
          </div>
        </div>
      )}

      {/* Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`group p-4 rounded-full shadow-2xl transition-all duration-500 flex items-center justify-center ${
          isOpen ? 'bg-slate-900 text-white scale-110' : 'bg-white text-indigo-600 border border-slate-200 hover:scale-105 hover:shadow-indigo-500/20'
        }`}
        title="Inventory AI Assistant"
      >
        <MessageSquare size={24} className={isOpen ? 'rotate-12' : 'group-hover:-rotate-12 transition-transform'} />
        {messages.length > 1 && !isOpen && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                !
            </div>
        )}
      </button>
    </div>
  );
};
