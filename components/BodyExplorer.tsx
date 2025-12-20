
import React, { useState, useEffect } from 'react';
import { fetchMedicalGraph, generateMedicalImage } from '../services/geminiService';
import { MedicalData } from '../types';
import { 
  Search,
  ArrowLeft,
  Activity,
  AlertTriangle,
  Pill,
  Brain,
  Heart,
  ImageIcon,
  Maximize2,
  X,
  Scan,
  Zap,
  CheckCircle2,
  Stethoscope,
  FlaskConical,
  Thermometer,
  Mic,
  Volume2,
  Share2,
  HelpCircle,
  Layout,
  Video,
  ExternalLink,
  PlayCircle
} from 'lucide-react';

interface BodyExplorerProps {
  onBack: () => void;
  voiceInput?: { text: string, timestamp: number } | null;
}

// Global declaration for Speech Recognition
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export const BodyExplorer: React.FC<BodyExplorerProps> = ({ onBack, voiceInput }) => {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<MedicalData | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchedTerm, setSearchedTerm] = useState('');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'analysis' | 'insights' | 'media'>('analysis');
  const [isListening, setIsListening] = useState(false);

  // --- Text to Speech ---
  const speakSummary = () => {
    if (data?.description && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(data.description);
      window.speechSynthesis.speak(utterance);
    }
  };

  const shareResult = () => {
      if(searchedTerm) {
          navigator.clipboard.writeText(`Check out this medical analysis of ${searchedTerm} on MediZen.`);
          alert("Link copied to clipboard!");
      }
  }

  // --- Global Voice Input Handler ---
  useEffect(() => {
    if (voiceInput && voiceInput.text) {
      let term = voiceInput.text.toLowerCase().trim();
      
      // Helper to check for commands
      const matchesCommand = (keywords: string[]) => keywords.some(k => term.includes(k));

      // --- 1. UI Interaction Commands (Prioritized over Search) ---
      
      // Tab Switching: Clinical Analysis
      if (
          matchesCommand(['show analysis', 'open analysis', 'view analysis', 'go to analysis', 'clinical analysis', 'show clinical', 'primary info']) &&
          !term.includes('search') // Prevent "Search clinical analysis of X" from triggering tab switch
      ) {
          setActiveTab('analysis');
          return;
      }
      
      // Tab Switching: Insights & FAQ
      if (matchesCommand(['show insights', 'open insights', 'view insights', 'go to insights', 'show faq', 'open faq', 'common questions', 'related topics'])) {
          setActiveTab('insights');
          return;
      }

      // Tab Switching: Video Resources
      if (matchesCommand(['show videos', 'open videos', 'view videos', 'go to videos', 'youtube', 'media resources', 'video resources'])) {
          setActiveTab('media');
          return;
      }

      // Action: Read Aloud
      if (matchesCommand(['read aloud', 'speak summary', 'read results', 'tell me what you found', 'speak', 'listen'])) {
          speakSummary();
          return;
      }

      // Action: Share
      if (matchesCommand(['share this', 'copy link', 'share result'])) {
          shareResult();
          return;
      }

      // Action: Image Modal
      if (matchesCommand(['view image', 'maximize image', 'show image', 'zoom in', 'maximize'])) {
          if (imageUrl) setIsImageModalOpen(true);
          return;
      }
      if (matchesCommand(['close image', 'close modal', 'minimize image', 'close'])) {
          setIsImageModalOpen(false);
          return;
      }

      // --- 2. Search Logic (Fallback) ---
      
      // Guard: Ignore navigation commands that might have slipped through
      const navTerms = ['homepage', 'home page', 'dashboard', 'main menu', 'back', 'go back'];
      if (navTerms.some(nt => term.includes(nt) && (term.startsWith('go to') || term.startsWith('navigate')))) {
          return; 
      }

      // Iterative Cleaning Logic
      let isClean = false;
      
      // Ordered by specific length to catch verbose phrases first
      const prefixes = [
          'in the search part type', 'in the search bar type', 'in search part type', 'type in search bar',
          'type in the search bar', 'in the search bar', 'search for', 'search',
          'click on', 'click', 'tap on', 'tap', 'select', 'choose', 'press',
          'show me details of', 'show me', 'tell me about', 'find', 'analyze', 'explore',
          'what is', 'query', 'input', 'enter', 'type', 'lookup', 'look up', 
          'give me', 'bring up', 'check'
      ];

      const suffixes = [
          'and press enter', 'press enter', 'presenter', 'please', 'right now', 'now',
          'explained', 'explain', 'details', 'detail', 'information', 'info',
          'in the search bar', 'in search bar', 'search bar'
      ];

      // Keep cleaning until no changes occur in a pass
      while (!isClean) {
          const original = term;
          
          // Remove prefixes
          for (const p of prefixes) {
              if (term.startsWith(p + ' ')) {
                  term = term.slice(p.length + 1).trim();
              } else if (term === p) {
                  term = ''; // "search" -> ""
              }
          }

          // Remove suffixes
          for (const s of suffixes) {
              if (term.endsWith(' ' + s)) {
                  term = term.slice(0, -(s.length + 1)).trim();
              } else if (term === s) {
                  term = '';
              }
          }

          // Remove trailing punctuation
          term = term.replace(/[?.!,]+$/, '');

          if (term === original) isClean = true;
      }

      // Only perform search if we have a valid term left
      if (term.length > 1) { 
          setQuery(term); 
          performSearch(term);
      }
    }
  }, [voiceInput]);

  // --- Local Speech Recognition (Backup) ---
  const startListening = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        const cleanTranscript = transcript.replace(/[?.!]+$/, '');
        setQuery(cleanTranscript);
        performSearch(cleanTranscript);
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognition.start();
    } else {
      alert("Voice search is not supported in this browser.");
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    performSearch(query);
  };

  const quickSearch = (term: string) => {
    setQuery(term);
    performSearch(term);
  };

  const performSearch = async (term: string) => {
    setLoading(true);
    setSearchedTerm(term);
    setData(null);
    setImageUrl(null);
    setActiveTab('analysis'); // Reset tab

    try {
        const textPromise = fetchMedicalGraph(term, `User is searching for medical information about: ${term}.`);
        const imagePromise = generateMedicalImage(term);

        const [textResult, imageResult] = await Promise.all([textPromise, imagePromise]);
        
        setData(textResult);
        setImageUrl(imageResult);
    } catch (error) {
        console.error("Search failed", error);
    } finally {
        setLoading(false);
    }
  };

  // Helper to determine status color and icon based on category
  const getStatusConfig = (data: MedicalData) => {
    if (data.category === 'MEDICINE') {
        return {
            color: 'text-blue-600',
            bg: 'bg-blue-100',
            border: 'border-blue-200',
            icon: <Pill size={20} />,
            accent: 'blue'
        };
    } else if (data.category === 'CONDITION') {
        return {
            color: 'text-rose-600',
            bg: 'bg-rose-100',
            border: 'border-rose-200',
            icon: <Thermometer size={20} />,
            accent: 'rose'
        };
    }
    // Default Anatomy
    return {
        color: data.status === 'NOMINAL' ? 'text-teal-600' : 'text-amber-600',
        bg: data.status === 'NOMINAL' ? 'bg-teal-100' : 'bg-amber-100',
        border: data.status === 'NOMINAL' ? 'border-teal-200' : 'border-amber-200',
        icon: data.status === 'NOMINAL' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />,
        accent: 'teal'
    };
  };

  return (
    <div className="w-full min-h-full bg-slate-50 flex flex-col">
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 py-3 flex items-center gap-4 shadow-sm transition-all">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors shrink-0"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2 hidden md:flex shrink-0">
          <Stethoscope className="text-teal-600 w-5 h-5" /> Medical Analysis
        </h1>
        <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-auto relative flex items-center">
            <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anatomy, meds, or try voice command..."
            className="w-full pl-11 pr-12 py-3 bg-slate-100 border-transparent border focus:bg-white focus:border-teal-200 rounded-full text-sm focus:ring-4 focus:ring-teal-500/10 outline-none transition-all shadow-inner"
            />
            <Search className="absolute left-4 text-slate-400 w-4 h-4" />
            <button 
                type="button" 
                onClick={startListening}
                className={`absolute right-2 p-2 rounded-full transition-colors ${isListening ? 'bg-red-100 text-red-500' : 'hover:bg-slate-200 text-slate-500'}`}
                title="Voice Search"
            >
                <Mic size={18} />
            </button>
        </form>
      </div>

      <div className="flex-1 w-full p-4 md:p-8 flex flex-col items-center overflow-x-hidden">
        
        {/* Initial Empty State */}
        {!data && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full animate-in fade-in slide-in-from-bottom-4 duration-700 mt-12 mb-12">
             <div className="bg-white p-8 rounded-full mb-8 text-teal-600 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative border border-slate-50">
               <FlaskConical size={64} strokeWidth={1.5} />
               <div className="absolute top-0 right-0 w-6 h-6 bg-teal-500 rounded-full animate-ping opacity-20"></div>
             </div>
             <h2 className="text-4xl font-bold text-slate-900 mb-4 text-center tracking-tight">Explore Medical Knowledge</h2>
             <p className="text-slate-500 mb-10 text-center max-w-md text-lg leading-relaxed">
               Advanced clinical analysis for Anatomy, Medicines, and Conditions. Try saying <strong>"Search for Aspirin"</strong>!
             </p>

             <div className="flex flex-wrap justify-center gap-3">
               {[
                 { label: 'Brain', icon: Brain, color: 'hover:text-teal-600 hover:border-teal-200' },
                 { label: 'Heart', icon: Heart, color: 'hover:text-rose-600 hover:border-rose-200' },
                 { label: 'Aspirin', icon: Pill, color: 'hover:text-blue-600 hover:border-blue-200' },
                 { label: 'Diabetes', icon: Activity, color: 'hover:text-purple-600 hover:border-purple-200' }
               ].map((item, i) => (
                 <button 
                  key={i} 
                  onClick={() => quickSearch(item.label)} 
                  className={`flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-full text-slate-600 font-medium transition-all hover:-translate-y-1 hover:shadow-md ${item.color}`}
                 >
                   <item.icon size={18} /> {item.label}
                 </button>
               ))}
             </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
           <div className="flex-1 flex flex-col items-center justify-center mt-20">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-slate-200 border-t-teal-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Stethoscope size={24} className="text-slate-300" />
                </div>
              </div>
              <p className="text-slate-500 font-medium animate-pulse mt-6">Searching medical database...</p>
           </div>
        )}

        {/* Results Dashboard - Responsive Grid */}
        {data && (
          <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 animate-in fade-in duration-500 pb-12">
            
            {/* Left Col: Image & Status (4 Cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
                {/* Image Card */}
                <div 
                    className="w-full bg-white rounded-[2rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group cursor-pointer aspect-square lg:aspect-[4/5]"
                    onClick={() => imageUrl && setIsImageModalOpen(true)}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-slate-50/50 to-slate-100/50 opacity-80" />
                    {imageUrl ? (
                         <div className="relative h-full flex items-center justify-center p-8">
                             <img 
                                src={imageUrl} 
                                alt={searchedTerm} 
                                className="max-w-full max-h-full object-contain drop-shadow-2xl transition-transform duration-700 group-hover:scale-105"
                             />
                             <div className="absolute top-4 left-4 bg-teal-50/90 backdrop-blur-sm text-teal-700 text-[10px] font-bold px-3 py-1 rounded-full border border-teal-100 flex items-center gap-1 shadow-sm">
                                <Scan size={12} /> 3D VISUALIZATION
                             </div>
                             <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm text-slate-800 text-xs font-bold px-4 py-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 flex items-center gap-2">
                                <Maximize2 size={12} /> View HD
                             </div>
                         </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-slate-300">
                            <ImageIcon size={48} className="opacity-50 mb-4" />
                            <span className="text-sm font-medium animate-pulse">Generating Visual...</span>
                        </div>
                    )}
                </div>

                {/* Status Card (Adaptive) */}
                <div className="bg-white p-6 rounded-[2rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex items-center justify-between relative overflow-hidden">
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${getStatusConfig(data).bg.replace('bg-', 'bg-')}`}></div>
                    <div className="relative z-10">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                            {data.category === 'MEDICINE' ? 'Approval Status' : data.category === 'CONDITION' ? 'Condition Type' : 'System Status'}
                        </div>
                        <div className={`text-2xl font-black tracking-tight ${getStatusConfig(data).color}`}>
                            {data.status}
                        </div>
                        <div className="text-xs text-slate-400 mt-2 flex items-center gap-1.5 font-medium">
                            <Activity size={12} /> Integrity Score: {data.integrity_score}%
                        </div>
                    </div>
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner ${getStatusConfig(data).bg} ${getStatusConfig(data).color}`}>
                        {getStatusConfig(data).icon}
                    </div>
                </div>
            </div>

            {/* Right Col: Info Hierarchy (8 Cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* Header Info */}
                <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative">
                    <div className="absolute top-6 right-6 flex gap-2">
                        <button onClick={speakSummary} className="p-2.5 bg-slate-50 text-slate-500 rounded-full hover:bg-teal-50 hover:text-teal-600 transition-colors" title="Read Aloud">
                            <Volume2 size={20} />
                        </button>
                        <button onClick={shareResult} className="p-2.5 bg-slate-50 text-slate-500 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-colors" title="Share">
                            <Share2 size={20} />
                        </button>
                    </div>

                    <div className="flex items-center gap-3 mb-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${data.category === 'MEDICINE' ? 'bg-blue-50 text-blue-600 border-blue-100' : data.category === 'CONDITION' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-teal-50 text-teal-600 border-teal-100'}`}>
                            {data.category}
                        </span>
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black text-slate-900 capitalize mb-4 tracking-tight">{searchedTerm}</h2>
                    <p className="text-slate-600 leading-relaxed max-w-3xl pr-10 text-lg">
                        {data.description}
                    </p>
                    
                    {/* Biometrics Row */}
                    <div className="flex flex-wrap gap-x-12 gap-y-6 mt-8 pt-8 border-t border-slate-100">
                        {data.biometrics?.slice(0, 3).map((bio, i) => (
                            <div key={i}>
                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">{bio.label}</div>
                                <div className="text-xl font-bold text-slate-800 flex items-baseline gap-1">
                                    {bio.value} <span className="text-sm font-medium text-slate-500">{bio.unit}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-2 px-2 overflow-x-auto no-scrollbar">
                   {[
                     { id: 'analysis', label: 'Clinical Analysis', icon: Layout },
                     { id: 'insights', label: 'Insights & FAQ', icon: HelpCircle },
                     { id: 'media', label: 'Video Resources', icon: Video },
                   ].map((tab) => (
                     <button 
                       key={tab.id}
                       onClick={() => setActiveTab(tab.id as any)}
                       className={`flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wide transition-all ${activeTab === tab.id ? 'bg-slate-800 text-white shadow-lg shadow-slate-200' : 'bg-white text-slate-500 border border-transparent hover:border-slate-200 hover:bg-slate-50'}`}
                     >
                       <tab.icon size={16} /> {tab.label}
                     </button>
                   ))}
                </div>

                {/* Tab Content */}
                <div className="bg-white rounded-[2rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 md:p-8 min-h-[400px]">
                   
                   {activeTab === 'analysis' && (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            {/* Primary List */}
                            <div className="flex flex-col">
                                <h3 className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider mb-6">
                                    {data.category === 'MEDICINE' ? <CheckCircle2 size={16} className="text-green-500" /> : <AlertTriangle size={16} className="text-rose-500" />} 
                                    {data.primary_section_title}
                                </h3>
                                <div className="space-y-4">
                                    {data.primary_list?.map((item, i) => (
                                        <div key={i} className={`p-5 rounded-2xl border transition-colors ${data.category === 'MEDICINE' ? 'bg-green-50/50 border-green-100/50 hover:bg-green-50 hover:border-green-200' : 'bg-rose-50/50 border-rose-100/50 hover:bg-rose-50 hover:border-rose-200'}`}>
                                            <div className="font-bold text-slate-800 text-base mb-1">{item.name}</div>
                                            <div className="text-sm text-slate-600 leading-relaxed">{item.details}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Secondary List */}
                            <div className="flex flex-col">
                                <h3 className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-wider mb-6">
                                    {data.category === 'MEDICINE' ? <AlertTriangle size={16} className="text-amber-500" /> : <Pill size={16} className="text-blue-500" />}
                                    {data.secondary_section_title}
                                </h3>
                                <div className="space-y-4">
                                    {data.secondary_list?.map((item, i) => (
                                        <div key={i} className="flex gap-4 p-5 rounded-2xl bg-slate-50/50 border border-slate-100 hover:bg-slate-50 hover:border-slate-200 transition-colors">
                                            <div className="mt-1 shrink-0">
                                                <Zap size={20} className={data.category === 'MEDICINE' ? 'text-amber-500' : 'text-blue-500'} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-800 text-base">{item.name}</div>
                                                <div className="text-[10px] text-slate-400 font-bold uppercase mb-1 mt-1 tracking-wide">{item.type}</div>
                                                <div className="text-sm text-slate-600 leading-relaxed">{item.purpose}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                       </div>
                   )}

                   {activeTab === 'insights' && (
                       <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                           <div>
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-6">Common Questions</h3>
                                <div className="grid gap-6">
                                    {data.faqs?.length > 0 ? data.faqs.map((faq, i) => (
                                        <div key={i} className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
                                            <div className="font-bold text-slate-900 text-lg mb-3 flex items-start gap-3">
                                                <span className="text-teal-500 font-black text-xl shrink-0">Q.</span> {faq.question}
                                            </div>
                                            <div className="text-slate-600 leading-relaxed pl-8">
                                                {faq.answer}
                                            </div>
                                        </div>
                                    )) : (
                                        <div className="text-slate-400 text-sm italic bg-slate-50 p-4 rounded-xl text-center">No specific FAQs found for this entry.</div>
                                    )}
                                </div>
                           </div>

                           {data.related_topics?.length > 0 && (
                               <div className="pt-6 border-t border-slate-100">
                                   <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">Explore Related Topics</h3>
                                   <div className="flex flex-wrap gap-3">
                                       {data.related_topics.map((topic, i) => (
                                           <button 
                                             key={i} 
                                             onClick={() => quickSearch(topic)}
                                             className="px-5 py-2.5 bg-white border border-slate-200 hover:border-teal-300 hover:text-teal-700 hover:shadow-md rounded-xl text-sm font-semibold text-slate-600 transition-all transform hover:-translate-y-0.5"
                                           >
                                               {topic}
                                           </button>
                                       ))}
                                   </div>
                               </div>
                           )}
                       </div>
                   )}

                   {activeTab === 'media' && (
                       <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                           <div className="flex items-center justify-between mb-8">
                               <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">Curated Video Resources</h3>
                               <span className="text-[10px] bg-red-50 text-red-600 px-2 py-1 rounded-md font-bold border border-red-100 flex items-center gap-1">
                                   <Video size={12} /> YouTube
                               </span>
                           </div>
                           
                           {data.youtube_queries?.length > 0 ? (
                               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                   {data.youtube_queries.map((query, i) => (
                                       <a 
                                         key={i}
                                         href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`}
                                         target="_blank"
                                         rel="noopener noreferrer"
                                         className="group block bg-slate-900 rounded-2xl overflow-hidden relative aspect-video shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
                                       >
                                           {/* Thumbnail Fallback Gradient */}
                                           <div className={`absolute inset-0 bg-gradient-to-br ${i === 0 ? 'from-blue-600 to-purple-700' : i === 1 ? 'from-teal-600 to-emerald-700' : 'from-rose-600 to-orange-700'} opacity-80 group-hover:opacity-100 transition-opacity`}></div>
                                           
                                           <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10">
                                               <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white mb-3 group-hover:scale-110 transition-transform">
                                                   <PlayCircle size={24} fill="currentColor" className="opacity-90" />
                                               </div>
                                               <p className="text-white font-bold text-lg leading-tight line-clamp-2 drop-shadow-md">
                                                   {query}
                                               </p>
                                               <div className="absolute bottom-4 right-4 flex items-center gap-1 text-[10px] font-bold text-white/80 uppercase tracking-wide">
                                                   Watch Now <ExternalLink size={10} />
                                               </div>
                                           </div>
                                       </a>
                                   ))}
                               </div>
                           ) : (
                               <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                   <Video size={32} className="mx-auto text-slate-300 mb-2" />
                                   <p className="text-slate-500 font-medium">No video resources available for this topic.</p>
                               </div>
                           )}
                       </div>
                   )}

                </div>
            </div>
          </div>
        )}

        {/* Lightbox */}
        {isImageModalOpen && imageUrl && (
            <div 
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/95 backdrop-blur-md p-4 md:p-12 animate-in fade-in duration-200"
                onClick={() => setIsImageModalOpen(false)}
            >
                <button className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10">
                    <X size={32} />
                </button>
                <img 
                    src={imageUrl} 
                    alt={searchedTerm} 
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl" 
                    onClick={(e) => e.stopPropagation()}
                />
            </div>
        )}

      </div>
    </div>
  );
};
