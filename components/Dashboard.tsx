
import React, { useEffect, useState, useMemo } from 'react';
import { 
  Users, 
  Heart, 
  Calendar, 
  TrendingUp,
  AlertCircle,
  Package,
  ArrowRight,
  Globe,
  ScanLine,
  Search,
  Box,
  ClipboardList,
  ShoppingCart,
  CreditCard,
  History,
  ReceiptText,
  Bell,
  AlertTriangle,
  Zap,
  ShieldAlert,
  BrainCircuit,
  BarChart3,
  Stethoscope,
  Activity,
  ShieldCheck,
  ChevronRight,
  Grip,
  LineChart,
  CalendarDays,
  Waves
} from 'lucide-react';
import { db } from '../services/mongo';
import { supabase } from '../services/supabase';
import { ViewState } from '../types';

interface DashboardProps {
  onNavigate: (view: ViewState) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState({ total: 0, critical: 0, appointments: 0, sales: 0 });
  const [alerts, setAlerts] = useState<{ lowStock: any[], expiringSoon: any[] }>({ lowStock: [], expiringSoon: [] });

  useEffect(() => {
    const fetchData = async () => {
      const docs = await db.collection('patients').find({});
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
      const token = profile?.medical_token || user.id;

      const { count } = await supabase
        .from('sales_history')
        .select('*', { count: 'exact', head: true })
        .eq('owner_token', token);

      const { data: inventory } = await supabase
        .from('inventory_stock')
        .select('*')
        .eq('owner_token', token);

      if (inventory) {
        const lowStock = inventory.filter(item => item.quantity <= 30);
        const today = new Date();
        const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));
        const expiringSoon = inventory.filter(item => {
          if (!item.expiry_date) return false;
          const exp = new Date(item.expiry_date);
          return exp <= thirtyDaysFromNow && exp >= today;
        });
        setAlerts({ lowStock, expiringSoon });
      }

      setStats({
        total: docs.length,
        critical: inventory?.filter(item => item.quantity <= 30).length || 0,
        appointments: docs.length,
        sales: count || 0
      });
    };
    fetchData();
  }, []);

  const ActionCard = ({ title, icon: Icon, color, view, sub, gradient }: { title: string, icon: any, color: string, view: ViewState, sub: string, gradient?: string }) => (
    <button 
      onClick={() => onNavigate(view)}
      className="group relative bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:border-indigo-100 transition-all duration-700 text-left flex flex-col h-full hover:-translate-y-2 overflow-hidden"
    >
      {gradient && <div className={`absolute -right-10 -top-10 w-32 h-32 blur-[60px] opacity-20 transition-opacity group-hover:opacity-40 ${gradient}`} />}
      <div className={`w-16 h-16 rounded-[2rem] ${color} flex items-center justify-center text-white mb-8 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-xl`}>
        <Icon size={30} />
      </div>
      <h3 className="text-2xl font-black text-slate-900 mb-3 tracking-tighter">{title}</h3>
      <p className="text-xs font-semibold text-slate-400 mb-10 leading-relaxed uppercase tracking-wider">{sub}</p>
      <div className="mt-auto flex items-center justify-between text-[11px] font-black uppercase tracking-[0.2em] text-indigo-600 group-hover:text-indigo-800">
        Execute Protocol <ChevronRight size={16} className="group-hover:translate-x-2 transition-transform" />
      </div>
    </button>
  );

  return (
    <div className="max-w-[1700px] mx-auto p-6 md:p-12 space-y-16 animate-in fade-in duration-1000 pb-40">
      
      {/* HEADER: ELITE COMMAND INTERFACE */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="px-5 py-2 bg-indigo-600 text-white text-[11px] font-black uppercase tracking-[0.3em] rounded-full shadow-2xl shadow-indigo-500/40">Nexus v4.2.0</div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Link Active</span>
            </div>
          </div>
          <h2 className="text-6xl md:text-7xl font-black text-slate-900 tracking-tighter leading-none">Command <span className="text-indigo-600 italic">Center</span></h2>
          <p className="text-slate-500 text-lg font-medium flex items-center gap-3">
            <Activity size={20} className="text-emerald-500" /> Professional Gateway for Clinical Operations
          </p>
        </div>
        
        <div className="flex gap-6">
            <div className="px-10 py-7 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl flex items-center gap-6 group hover:border-emerald-200 transition-all">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-[1.8rem] flex items-center justify-center border border-emerald-100 shadow-inner group-hover:scale-110 transition-transform">
                    <Users size={32} />
                </div>
                <div>
                    <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Live Patients</div>
                    <div className="text-4xl font-black text-slate-900 tabular-nums tracking-tighter">{stats.total}</div>
                </div>
            </div>
            <div className="px-10 py-7 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl flex items-center gap-6 group hover:border-amber-200 transition-all">
                <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-[1.8rem] flex items-center justify-center border border-amber-100 shadow-inner group-hover:scale-110 transition-transform">
                    <ShieldAlert size={32} />
                </div>
                <div>
                    <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Critical Alerts</div>
                    <div className="text-4xl font-black text-amber-600 tabular-nums tracking-tighter">{alerts.lowStock.length + alerts.expiringSoon.length}</div>
                </div>
            </div>
        </div>
      </header>

      {/* PRIMARY OPERATIONAL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        
        {/* HERO: PHARMACY LEDGER (8 COLS) */}
        <div className="lg:col-span-8">
            <button 
                onClick={() => onNavigate(ViewState.MEDICINE_CABINET)}
                className="w-full h-full relative overflow-hidden bg-slate-950 rounded-[4.5rem] p-16 text-left group hover:shadow-[0_80px_130px_-20px_rgba(99,102,241,0.2)] transition-all duration-700 border border-white/5"
            >
                <div className="absolute inset-0 cyber-grid opacity-[0.07] pointer-events-none"></div>
                <div className="absolute top-0 right-0 w-[700px] h-[700px] bg-indigo-600/15 blur-[180px] rounded-full"></div>
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-600/10 blur-[150px] rounded-full"></div>
                
                <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-center gap-6 mb-12">
                        <div className="w-20 h-20 bg-indigo-600 rounded-[2.2rem] flex items-center justify-center text-white shadow-2xl group-hover:rotate-6 group-hover:scale-110 transition-all duration-700">
                            <Package size={40} />
                        </div>
                        <div className="px-6 py-2.5 bg-white/5 backdrop-blur-xl rounded-full border border-white/10 text-[11px] font-black text-indigo-400 uppercase tracking-[0.3em]">Registry Protocol V4.2</div>
                    </div>
                    
                    <h3 className="text-5xl md:text-7xl font-black text-white mb-8 leading-[1.05] tracking-tighter">
                        Pharmacy <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-emerald-400 italic font-medium">Global Ledger</span>
                    </h3>
                    
                    <p className="text-slate-400 text-xl max-w-xl mb-16 font-medium leading-relaxed opacity-80">
                        Autonomous control over clinical stock depth. Track batch velocity, monitor temporal expiry vectors, and ensure regulatory compliance with neural precision.
                    </p>

                    <div className="mt-auto flex items-center gap-6 text-sm font-black text-white uppercase tracking-[0.4em]">
                        Initialize Inventory Matrix <ArrowRight size={28} className="text-indigo-400 group-hover:translate-x-4 transition-transform" />
                    </div>
                </div>
            </button>
        </div>

        {/* ANALYTICS: RETAIL FLOW (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col">
            <div className="flex-1 bg-white border border-slate-100 rounded-[4.5rem] p-12 shadow-2xl flex flex-col justify-center items-center hover:shadow-[0_60px_100px_-20px_rgba(0,0,0,0.1)] transition-all duration-700 group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-600 to-emerald-500" />
                
                <div className="w-full flex justify-between items-center mb-12 relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shadow-inner">
                            <BarChart3 size={20} />
                        </div>
                        <span className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-900">Retail Flow</span>
                    </div>
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] bg-emerald-50 px-4 py-2 rounded-full border border-emerald-100">Synchronized</span>
                </div>

                <div className="relative w-64 h-64 mb-12 group-hover:scale-105 transition-transform duration-700">
                    <svg viewBox="-1.2 -1.2 2.4 2.4" className="w-full h-full -rotate-90 drop-shadow-2xl">
                        <circle cx="0" cy="0" r="1.1" fill="none" stroke="#f8fafc" strokeWidth="0.15" />
                        <circle cx="0" cy="0" r="1.1" fill="none" stroke="url(#dash-grad)" strokeWidth="0.15" strokeLinecap="round" strokeDasharray="3.14 10" className="animate-[spin_10s_linear_infinite]" />
                        <path d="M 1.1 0 A 1.1 1.1 0 0 1 -0.55 0.95" fill="none" stroke="#6366f1" strokeWidth="0.15" strokeLinecap="round" className="group-hover:stroke-indigo-400 transition-colors" />
                        <defs>
                            <linearGradient id="dash-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#6366f1" />
                                <stop offset="100%" stopColor="#10b981" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <div className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">Processed</div>
                        <span className="text-7xl font-black text-slate-900 tracking-tighter tabular-nums leading-none">{stats.sales}</span>
                        <div className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">Units Sold</div>
                    </div>
                </div>

                <div className="w-full pt-10 border-t border-slate-50 flex items-center justify-between text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">
                    <span>Efficiency Rating</span>
                    <div className="flex items-center gap-2 text-indigo-600">
                         <TrendingUp size={16} /> 94%
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* OPERATIONS SECTION */}
      <section className="space-y-12">
        <div className="flex items-center justify-between px-8">
            <h3 className="text-4xl font-black tracking-tighter flex items-center gap-6 text-slate-900">
                <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center shadow-xl">
                    <ShieldCheck size={32} />
                </div>
                Clinical Operations
            </h3>
            <div className="flex items-center gap-6">
                 <span className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] flex items-center gap-3">
                    <Grip size={18} className="text-indigo-600" /> Modular System Architecture
                </span>
            </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <ActionCard 
                title="Sales Terminal" 
                sub="High-Velocity Checkout Matrix"
                icon={ShoppingCart}
                color="bg-slate-900"
                view={ViewState.SALES_TERMINAL}
                gradient="bg-indigo-500"
            />
            <ActionCard 
                title="Audit History" 
                sub="Temporal Transaction Ledger"
                icon={History}
                color="bg-indigo-600"
                view={ViewState.TRANSACTION_HISTORY}
                gradient="bg-emerald-500"
            />
            <ActionCard 
                title="Demand Forecast" 
                sub="Neural Supply Chain Analysis"
                icon={LineChart}
                color="bg-emerald-600"
                view={ViewState.FORECASTING}
                gradient="bg-blue-500"
            />
            <ActionCard 
                title="Seasonal Strategy" 
                sub="Temporal Disease Wave Prep"
                icon={Waves}
                color="bg-amber-500"
                view={ViewState.SEASONAL_STRATEGY}
                gradient="bg-rose-500"
            />
        </div>
      </section>

    </div>
  );
};
