
import React, { useState, useEffect, useRef } from 'react';
import { 
  Stethoscope, 
  LayoutDashboard, 
  Globe, 
  Menu, 
  X, 
  LogOut, 
  Activity,
  User as UserIcon,
  ArrowRight,
  ScanLine,
  Search,
  Wifi,
  Database,
  Zap,
  Loader2,
  Cpu,
  Fingerprint,
  ShieldCheck,
  Dna,
  Binary,
  Code2,
  Pill,
  Microscope,
  Atom,
  HeartPulse,
  CheckCircle2,
  Calendar,
  Clock,
  Package,
  Truck,
  ClipboardCheck,
  RefreshCcw,
  Box,
  ShoppingCart,
  History,
  BrainCircuit,
  Bell
} from 'lucide-react';
import { AuthForm } from './components/AuthForm';
import { Dashboard } from './components/Dashboard';
import { GlobePage } from './components/GlobePage';
import { Features } from './components/Features';
import { MedicineScanner } from './components/MedicineScanner';
import { BodyExplorer } from './components/BodyExplorer';
import { MedicineCupboard } from './components/MedicineCupboard';
import { SalesTerminal } from './components/SalesTerminal';
import { TransactionHistory } from './components/TransactionHistory';
import { VoiceAssistant } from './components/VoiceAssistant';
import { InventoryChatbot } from './components/InventoryChatbot';
import { Forecasting } from './components/Forecasting';
import { SeasonalStrategy } from './components/SeasonalStrategy';
import { NotificationPanel } from './components/NotificationPanel';
import { ProcurementTerminal } from './components/ProcurementTerminal';
import { User, ViewState, UserRole, PriceAlert, ReorderItem } from './types';
import { db } from './services/mongo';
import { generateSyntheticMedicalData, getDemandForecast } from './services/geminiService';
import { supabase } from './services/supabase';

// --- High-Tech Medicine Lifecycle Intro ---
const IntroOverlay = ({ isVisible }: { isVisible: boolean }) => {
  const [stage, setStage] = useState(0);
  const [log, setLog] = useState("INITIALIZING SYSTEM...");

  useEffect(() => {
    if (!isVisible) return;

    const timeline = [
      { t: 0, action: () => { setStage(0); setLog("ESTABLISHING SECURE CONNECTION..."); } },
      { t: 2500, action: () => { setStage(1); setLog("AUTHENTICATING MONGODB CLUSTER..."); } },
      { t: 5000, action: () => { setStage(2); setLog("SYNCING MEDICAL RECORDS..."); } },
      { t: 7500, action: () => { setStage(3); setLog("LOADING USER PREFERENCES..."); } },
      { t: 9500, action: () => setStage(4) },
      { t: 11000, action: () => setStage(5) },
    ];

    const timers = timeline.map(s => setTimeout(s.action, s.t));
    return () => timers.forEach(clearTimeout);
  }, [isVisible]);

  if (!isVisible && stage === 5) return null;

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black transition-all duration-1000 ${stage === 5 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="absolute inset-0 overflow-hidden opacity-30 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-10"></div>
        <div className="cyber-grid"></div>
      </div>
      <div className="relative z-20 flex flex-col items-center justify-center h-full w-full">
         <div className="relative w-96 h-96 flex items-center justify-center mb-16">
            {stage === 0 && (
                <div className="holo-pill-container relative flex flex-col items-center animate-in zoom-in duration-700">
                    <div className="relative z-10">
                        <div className="relative">
                            <Pill size={120} className="text-teal-400 drop-shadow-[0_0_30px_rgba(45,212,191,0.6)]" strokeWidth={1.5} />
                            <div className="absolute inset-0 bg-teal-400/20 blur-xl rounded-full"></div>
                        </div>
                    </div>
                    <div className="laser-scanner"></div>
                    <div className="absolute -right-32 top-0 bg-black/50 border border-teal-500/30 p-2 rounded backdrop-blur-md animate-in slide-in-from-right-8 fade-in">
                        <div className="text-[10px] text-teal-500 font-mono">MOLECULAR ID</div>
                        <div className="text-lg font-bold text-white font-mono">C9H8O4</div>
                    </div>
                </div>
            )}
            {stage === 1 && (
                <div className="relative flex items-center justify-center animate-in zoom-in duration-500">
                    <div className="w-80 h-80 shield-ring"></div>
                    <div className="w-64 h-64 shield-ring-2"></div>
                    <div className="relative z-10 flex flex-col items-center">
                        <ShieldCheck size={100} className="text-emerald-400 drop-shadow-[0_0_30px_rgba(52,211,153,0.6)] mb-4" />
                        <div className="text-emerald-500 font-mono text-sm tracking-[0.3em] font-bold animate-pulse">ENCRYPTED</div>
                    </div>
                </div>
            )}
            {stage === 2 && (
                <div className="relative w-full flex flex-col items-center animate-in zoom-in duration-500">
                    <div className="w-40 h-40 rounded-full border-4 border-blue-500/30 flex items-center justify-center bg-black relative shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                        <Database size={60} className="text-white relative z-10" />
                        <div className="absolute inset-0 flex items-center justify-center animate-[spin_2s_linear_infinite]">
                            <div className="w-1 h-16 bg-gradient-to-t from-blue-500 to-transparent rounded-full origin-bottom -translate-y-1/2"></div>
                        </div>
                    </div>
                    <div className="w-80 time-track mt-8">
                        <div className="time-notch" style={{ animationDelay: '0s' }}></div>
                    </div>
                </div>
            )}
            {stage === 3 && (
                <div className="relative animate-in zoom-in duration-500 flex flex-col items-center">
                    <div className="hex-box mb-8">
                        <div className="hex-inner flex items-center justify-center">
                            <Box size={32} className="text-white" />
                        </div>
                    </div>
                    <Truck size={32} className="text-amber-500 animate-bounce" />
                </div>
            )}
            {stage >= 4 && (
                <div className="relative animate-in zoom-in duration-1000">
                     <div className="w-48 h-48 bg-gradient-to-br from-slate-900 to-slate-800 rounded-[3rem] flex items-center justify-center shadow-[0_0_80px_rgba(20,184,166,0.3)] border border-teal-500/30 relative overflow-hidden group">
                         <Stethoscope size={96} className="text-white drop-shadow-2xl relative z-10" strokeWidth={2} />
                     </div>
                </div>
            )}
         </div>
         <div className="h-32 flex flex-col items-center justify-end pb-8 w-full max-w-md">
             {stage < 4 ? (
                 <div className="flex flex-col items-center gap-4 w-full">
                    <div className="flex items-center gap-3 bg-slate-900/80 px-8 py-3 rounded-full border border-slate-800 shadow-2xl backdrop-blur-xl">
                         <Loader2 className="text-teal-400 animate-spin" size={16} />
                         <span className="text-teal-400 font-mono text-xs tracking-[0.2em] font-bold">{log}</span>
                    </div>
                    <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden relative">
                        <div className="h-full bg-gradient-to-r from-teal-600 to-teal-400 transition-all duration-[2500ms] ease-linear relative z-10 shadow-[0_0_10px_#2dd4bf]" style={{ width: `${((stage + 1) / 4) * 100}%` }}></div>
                    </div>
                 </div>
             ) : (
                 <div className="text-center animate-in slide-in-up fade-in duration-1000">
                    <h1 className="text-7xl font-black text-white tracking-tighter mb-4 glitch-text leading-none" data-text="MediZen">Medi<span className="text-teal-400">Zen</span></h1>
                 </div>
             )}
         </div>
      </div>
    </div>
  );
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewState>(ViewState.LANDING);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [voiceInput, setVoiceInput] = useState<{ text: string, timestamp: number } | null>(null);
  
  // Alerts State
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<any[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);

  // Reorder Cart State
  const [reorderCart, setReorderCart] = useState<Partial<ReorderItem>[]>([]);

  useEffect(() => {
    const seedDatabase = async () => {
      const existingPatients = await db.collection('patients').countDocuments();
      if (existingPatients === 0) {
        const syntheticData = await generateSyntheticMedicalData();
        for (const patient of syntheticData) {
          await db.collection('patients').insertOne(patient);
        }
      }
    };
    seedDatabase();
  }, []);

  useEffect(() => {
    if (user && user.role === UserRole.MEDOWNER) {
      const refreshAlerts = async () => {
        const { data: { user: supabaseUser } } = await supabase.auth.getUser();
        if (!supabaseUser) return;
        const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', supabaseUser.id).single();
        const token = profile?.medical_token || supabaseUser.id;

        const { data: inventory } = await supabase.from('inventory_stock').select('*').eq('owner_token', token);
        const { data: sales } = await supabase.from('sales_history').select('*').eq('owner_token', token).order('sale_date', { ascending: true });

        if (inventory) {
          setLowStock(inventory.filter(i => i.quantity <= 30));
          const today = new Date();
          const ninetyDaysFromNow = new Date(today.getTime() + (90 * 24 * 60 * 60 * 1000));
          setExpiringSoon(inventory.filter(i => {
            if (!i.expiry_date) return false;
            const exp = new Date(i.expiry_date);
            return exp <= ninetyDaysFromNow && exp >= today;
          }));
        }

        if (sales && sales.length > 2) {
          const forecast = await getDemandForecast(sales);
          if (forecast.price_alerts) setPriceAlerts(forecast.price_alerts);
        }
      };
      refreshAlerts();
    }
  }, [user, view]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 11000); 
    return () => clearTimeout(timer);
  }, []);

  const handleLoginSuccess = (name: string, role: 'user' | 'medowner', token?: string) => {
    setUser({ name, email: 'user@example.com', role, medicalToken: token });
    setView(ViewState.DASHBOARD);
  };

  const handleLogout = () => {
    setUser(null);
    setView(ViewState.LANDING);
    setIsMobileMenuOpen(false);
  };

  const navigateTo = (newView: ViewState) => {
    setView(newView);
    setIsMobileMenuOpen(false);
  };

  const handleVoiceInput = (text: string) => {
    setVoiceInput({ text, timestamp: Date.now() });
  };

  const addToReorder = (item: Partial<ReorderItem>) => {
      const exists = reorderCart.find(r => r.medicine_name === item.medicine_name);
      if (!exists) {
          setReorderCart([...reorderCart, item]);
      } else {
          // If already in cart, maybe update its qty?
          setReorderCart(prev => prev.map(p => p.medicine_name === item.medicine_name ? {...p, requested_qty: (p.requested_qty || 1) + (item.requested_qty || 1)} : p));
      }
  };

  const updateReorderQty = (name: string, newQty: number) => {
      setReorderCart(prev => prev.map(item => {
          if (item.medicine_name === name) {
              const qty = Math.max(1, newQty);
              return {
                  ...item,
                  requested_qty: qty,
                  total_estimate: qty * (item.unit_price || 0)
              };
          }
          return item;
      }));
  };

  const Navbar = () => {
    const navLinkClasses = (targetView: ViewState) => `relative px-4 py-2 text-sm font-bold transition-all duration-300 flex items-center gap-2 rounded-full ${view === targetView ? 'text-indigo-700 bg-indigo-50 shadow-sm ring-1 ring-indigo-100/50' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`;
    // Removed PROCUREMENT from hiding nav to keep it accessible
    const hideNav = view === ViewState.MEDICINE_CABINET || view === ViewState.SALES_TERMINAL || view === ViewState.TRANSACTION_HISTORY || view === ViewState.FORECASTING || view === ViewState.SEASONAL_STRATEGY;
    
    const alertCount = lowStock.length + expiringSoon.length + priceAlerts.length;

    return (
      <div className={`fixed top-0 left-0 right-0 z-50 flex justify-center p-4 pointer-events-none transition-transform duration-500 ${hideNav ? '-translate-y-full' : 'translate-y-0'}`}>
        <nav className={`pointer-events-auto w-full max-w-7xl bg-white shadow-xl shadow-slate-200/10 border-slate-100 rounded-[2rem] py-4 px-6 md:px-8 border relative flex items-center justify-between`}>
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigateTo(user ? ViewState.DASHBOARD : ViewState.LANDING)}>
              <div className="bg-gradient-to-br from-indigo-500 to-blue-600 p-2 rounded-xl text-white"><Stethoscope size={24} strokeWidth={2.5} /></div>
              <div className="flex flex-col"><span className="text-2xl font-black text-slate-800 tracking-tight leading-none">Medi<span className="text-indigo-600">Zen</span></span><span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block pl-0.5">Clinical Protocol</span></div>
            </div>
            <div className="hidden lg:flex items-center gap-1 bg-slate-50/50 p-1.5 rounded-full border border-slate-100/50">
              {user && <button onClick={() => navigateTo(ViewState.DASHBOARD)} className={navLinkClasses(ViewState.DASHBOARD)}><LayoutDashboard size={16} /> Dashboard</button>}
              <button onClick={() => navigateTo(ViewState.BODY_EXPLORER)} className={navLinkClasses(ViewState.BODY_EXPLORER)}><Search size={16} /> Analysis</button>
              <button onClick={() => navigateTo(ViewState.EXPLORE)} className={navLinkClasses(ViewState.EXPLORE)}><Globe size={16} /> Map</button>
              <button onClick={() => navigateTo(ViewState.SCANNER)} className={navLinkClasses(ViewState.SCANNER)}><ScanLine size={16} /> Scanner</button>
            </div>
            <div className="hidden lg:flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4 pl-4 border-l border-slate-100 ml-2">
                  
                  {/* Global Alert Bell */}
                  {user.role === UserRole.MEDOWNER && (
                    <button 
                      onClick={() => setIsNotificationsOpen(true)}
                      className="relative p-2.5 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all group"
                    >
                      <Bell size={20} className={alertCount > 0 ? 'animate-swing' : ''} />
                      {alertCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                          {alertCount}
                        </span>
                      )}
                    </button>
                  )}

                  {/* Reorder Cart Button - ALWAYS VISIBLE for owners */}
                  {user.role === UserRole.MEDOWNER && (
                      <button 
                        onClick={() => navigateTo(ViewState.PROCUREMENT)}
                        className={`relative p-2.5 rounded-full transition-all ${view === ViewState.PROCUREMENT ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`}
                      >
                        <Truck size={20} />
                        {reorderCart.length > 0 && (
                          <span className={`absolute top-1.5 right-1.5 w-4 h-4 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white ${view === ViewState.PROCUREMENT ? 'bg-slate-900' : 'bg-blue-500'}`}>
                            {reorderCart.length}
                          </span>
                        )}
                      </button>
                  )}

                  <div className="w-10 h-10 rounded-full bg-indigo-600 border-[3px] border-white shadow-md flex items-center justify-center text-white font-bold text-sm ring-1 ring-slate-100">{user.name.charAt(0)}</div>
                  <button onClick={handleLogout} className="p-2.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"><LogOut size={18} /></button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button onClick={() => setView(ViewState.LOGIN)} className="px-5 py-2.5 rounded-full text-sm font-bold text-slate-600">Log In</button>
                  <button onClick={() => setView(ViewState.REGISTER)} className="px-6 py-2.5 rounded-full text-sm font-bold bg-slate-900 text-white flex items-center gap-2 shadow-lg">Join Elite <ArrowRight size={16} /></button>
                </div>
              )}
            </div>
        </nav>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#fdfdfe] font-sans text-slate-900">
      <IntroOverlay isVisible={showIntro} />
      <Navbar />
      <main className="min-h-screen flex flex-col">
        {view === ViewState.LANDING && (
            <div className="flex-1 relative overflow-hidden flex flex-col justify-end p-20 bg-black">
                <video autoPlay loop muted playsInline className="absolute top-0 left-0 w-full h-full object-cover z-0 opacity-30"><source src="https://videos.pexels.com/video-files/4074432/4074432-hd_1280_720_25fps.mp4" type="video/mp4" /></video>
                <div className="relative z-20 max-w-4xl animate-in slide-in-from-bottom-12 duration-1000">
                    <h1 className="text-9xl font-black text-white leading-none tracking-tighter mb-10">Clinical <br/> Intelligence.</h1>
                    <button onClick={() => navigateTo(ViewState.BODY_EXPLORER)} className="px-12 py-6 bg-indigo-600 text-white font-black rounded-full text-2xl shadow-2xl hover:scale-105 transition-transform flex items-center gap-4">Initialize Session <ArrowRight size={28} /></button>
                </div>
            </div>
        )}
        
        {view === ViewState.DASHBOARD && user && <div className="pt-28"><Dashboard onNavigate={navigateTo} /></div>}
        {view === ViewState.EXPLORE && <div className="w-full bg-black overflow-hidden relative h-screen"><GlobePage onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} voiceInput={voiceInput} /></div>}
        {view === ViewState.SCANNER && <div className="flex-1 bg-slate-50 min-h-screen pt-28"><MedicineScanner onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} /></div>}
        {view === ViewState.BODY_EXPLORER && <div className="flex-1 bg-slate-50 min-h-screen pt-28"><BodyExplorer onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} voiceInput={voiceInput} /></div>}
        {view === ViewState.MEDICINE_CABINET && <div className="w-full min-h-screen bg-white"><MedicineCupboard onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} /></div>}
        {view === ViewState.SALES_TERMINAL && <div className="w-full min-h-screen bg-slate-900"><SalesTerminal onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} /></div>}
        {view === ViewState.TRANSACTION_HISTORY && <div className="w-full min-h-screen bg-slate-50"><TransactionHistory onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} /></div>}
        {view === ViewState.FORECASTING && <div className="w-full min-h-screen"><Forecasting onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} onAddToReorder={addToReorder} /></div>}
        {view === ViewState.SEASONAL_STRATEGY && <div className="w-full min-h-screen"><SeasonalStrategy onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} onAddToReorder={addToReorder} /></div>}
        {view === ViewState.PROCUREMENT && (
            <ProcurementTerminal 
                onBack={() => setView(user ? ViewState.DASHBOARD : ViewState.LANDING)} 
                reorderCart={reorderCart} 
                onClearCart={() => setReorderCart([])} 
                onRemoveFromCart={(name) => setReorderCart(reorderCart.filter(c => c.medicine_name !== name))}
                onUpdateQty={updateReorderQty}
            />
        )}
        
        {(view === ViewState.LOGIN || view === ViewState.REGISTER) && (
          <div className="flex-1 flex items-center justify-center p-4 bg-slate-50 pt-28">
             <AuthForm view={view} onSuccess={handleLoginSuccess} onSwitchMode={(v) => setView(v)} voiceInput={voiceInput} />
          </div>
        )}

        <VoiceAssistant onNavigate={navigateTo} onLogout={handleLogout} isLoggedIn={!!user} currentView={view} onInput={handleVoiceInput} />
        {user && user.role === UserRole.MEDOWNER && (
          <>
            <InventoryChatbot onNavigate={navigateTo} />
            <NotificationPanel 
              isOpen={isNotificationsOpen} 
              onClose={() => setIsNotificationsOpen(false)} 
              lowStock={lowStock}
              expiringSoon={expiringSoon}
              priceAlerts={priceAlerts}
              onAddToReorder={addToReorder}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
