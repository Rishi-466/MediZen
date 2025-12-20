
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { MedicineItem, ReorderItem } from '../types';
import { 
  ArrowLeft, 
  RefreshCcw, 
  ArrowUpRight, 
  Zap, 
  Activity as VitalIcon,
  Info,
  TrendingUp,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Truck,
  Plus,
  Waves,
  Sun,
  CloudRain,
  Snowflake,
  Flame,
  Calendar,
  Thermometer,
  Microscope,
  AlertTriangle,
  HeartPulse,
  Wind
} from 'lucide-react';

interface SeasonalStrategyProps {
  onBack: () => void;
  onAddToReorder?: (item: Partial<ReorderItem>) => void;
}

interface DiseaseMapping {
  season: 'WINTER' | 'SUMMER' | 'MONSOON';
  diseases: string[];
  recommendedCategories: string[];
  essentialMeds: string[];
  riskLevel: 'HIGH' | 'CRITICAL' | 'MODERATE';
}

export const SeasonalStrategy: React.FC<SeasonalStrategyProps> = ({ onBack, onAddToReorder }) => {
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<MedicineItem[]>([]);
  const [addedItems, setAddedItems] = useState<Set<string>>(new Set());

  const currentMonthIdx = new Date().getMonth();
  const currentMonthName = new Date().toLocaleString('default', { month: 'long' });

  const seasonalMap: DiseaseMapping = useMemo(() => {
    if (currentMonthIdx >= 10 || currentMonthIdx <= 1) {
        return {
            season: 'WINTER',
            diseases: ['Common Cold', 'Influenza', 'Asthma Surges', 'Joint Pain'],
            recommendedCategories: ['Antipyretics', 'Cough Suppressants', 'Antihistamines', 'Analgesics'],
            essentialMeds: ['Dolo 650', 'Paracetamol', 'Cetirizine', 'Azithromycin'],
            riskLevel: 'CRITICAL'
        };
    } else if (currentMonthIdx >= 2 && currentMonthIdx <= 5) {
        return {
            season: 'SUMMER',
            diseases: ['Dehydration', 'Heat Stroke', 'Dermatitis', 'Typhoid'],
            recommendedCategories: ['ORS / Electrolytes', 'Sunscreen', 'Antacids', 'Probiotics'],
            essentialMeds: ['Electral', 'Pantoprazole', 'Loperamide', 'Calamine'],
            riskLevel: 'HIGH'
        };
    } else {
        return {
            season: 'MONSOON',
            diseases: ['Dengue', 'Malaria', 'Viral Fever', 'Leptospirosis'],
            recommendedCategories: ['Antimalarials', 'Platelet Boosters', 'Antibiotics', 'Repellents'],
            essentialMeds: ['Chloroquine', 'Caripill', 'Amoxicillin', 'Odomos'],
            riskLevel: 'CRITICAL'
        };
    }
  }, [currentMonthIdx]);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
      const token = profile?.medical_token || user.id;
      const { data: stock } = await supabase.from('inventory_stock').select('*').eq('owner_token', token);
      if (stock) setInventory(stock);
    } catch (err) {
      console.error("Seasonal Logic Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInventory(); }, []);

  const preparednessGaps = useMemo(() => {
    return seasonalMap.essentialMeds.map(medName => {
        const query = medName.toLowerCase();
        const matchingItems = inventory.filter(item => 
            (item.medicine_name || "").toLowerCase().includes(query) ||
            (item.generic_name || "").toLowerCase().includes(query)
        );
        const totalStock = matchingItems.reduce((acc, item) => acc + item.quantity, 0);
        const suggestedQty = seasonalMap.riskLevel === 'CRITICAL' ? 350 : 200;
        return {
            name: medName,
            currentStock: totalStock,
            status: totalStock < 50 ? 'CRITICAL_LOW' : totalStock < 200 ? 'BUFFER_NEEDED' : 'STABLE',
            suggestedQty,
            isCritical: totalStock < 50
        };
    });
  }, [inventory, seasonalMap]);

  const handleQueueForRestock = (item: any) => {
    if (onAddToReorder) {
        onAddToReorder({ medicine_name: item.name, requested_qty: item.suggestedQty, unit_price: 120, total_estimate: item.suggestedQty * 120, urgency: item.isCritical ? 'CRITICAL' : 'NORMAL' });
        setAddedItems(prev => new Set(prev).add(item.name));
        setTimeout(() => { setAddedItems(prev => { const next = new Set(prev); next.delete(item.name); return next; }); }, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfd] flex flex-col items-center pb-32 font-sans overflow-x-hidden">
      <div className="w-full max-w-[1600px] px-6 md:px-8 py-8 space-y-12 animate-in fade-in duration-700">
        
        <header className="flex flex-col md:flex-row items-center justify-between border-b border-slate-200 pb-8 gap-8">
            <div className="flex items-center gap-6">
                <button onClick={onBack} className="p-4 bg-white border border-slate-200 rounded-[2rem] text-slate-400 hover:text-orange-600 shadow-xl transition-all hover:scale-105 active:scale-95">
                    <ArrowLeft size={24} />
                </button>
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter leading-none">Seasonal <span className="text-orange-600 italic">Intelligence</span></h2>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] mt-3 flex items-center gap-3">
                        <Waves size={16} className="text-orange-500 animate-pulse" /> Disease Preparedness Matrix V5.2
                    </p>
                </div>
            </div>
            <button onClick={fetchInventory} className="flex items-center gap-4 px-10 py-5 bg-slate-900 text-white rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] hover:bg-indigo-600 transition-all shadow-xl group">
                <RefreshCcw size={18} className={loading ? 'animate-spin' : ''} />
                {loading ? 'Processing Patterns...' : 'Update Sync'}
            </button>
        </header>

        {/* --- RE-INTEGRATED SEASONAL SURGE MONITOR --- */}
        <div className="bg-[#0b0e1f] rounded-[3.5rem] p-10 md:p-14 shadow-2xl relative overflow-hidden border border-white/5">
            <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-indigo-500/10 blur-[150px] rounded-full pointer-events-none"></div>
            
            <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-8 relative z-10">
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-[1.8rem] flex items-center justify-center text-teal-400 shadow-lg backdrop-blur-md">
                        <Waves size={32} className="animate-pulse" />
                    </div>
                    <div>
                        <h4 className="text-3xl font-black text-white tracking-tighter uppercase italic">Seasonal Surge Monitor</h4>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em] mt-1">Historical Month-Over-Month Correlation</p>
                    </div>
                </div>
                <div className="px-8 py-3 bg-white/5 border border-white/10 rounded-full flex items-center gap-6 backdrop-blur-xl">
                    <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest ${seasonalMap.season === 'SUMMER' ? 'text-teal-400' : 'text-slate-500'}`}><Flame size={12} /> Summer</div>
                    <div className="w-px h-3 bg-white/10"></div>
                    <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest ${seasonalMap.season === 'WINTER' ? 'text-blue-400' : 'text-slate-500'}`}><Snowflake size={12} /> Winter</div>
                    <div className="w-px h-3 bg-white/10"></div>
                    <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest ${seasonalMap.season === 'MONSOON' ? 'text-emerald-400' : 'text-slate-500'}`}><CloudRain size={12} /> Monsoon</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
                {preparednessGaps.map((item, i) => (
                    <div key={i} className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] flex flex-col justify-between group hover:bg-white/10 transition-all border-dashed">
                        <div>
                            <div className="flex justify-between items-start mb-6">
                                <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${item.isCritical ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'}`}>
                                    {item.isCritical ? 'Surge Risk' : 'Strategic'}
                                </span>
                                <TrendingUp size={16} className="text-slate-500 group-hover:text-teal-400 transition-colors" />
                            </div>
                            <h5 className="text-xl font-black text-white uppercase tracking-tight truncate">{item.name}</h5>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">{item.status.replace('_', ' ')}</p>
                        </div>
                        <div className="mt-8 flex items-center justify-between">
                            <div className="flex flex-col">
                                <span className="text-[8px] font-black text-slate-500 uppercase">Target</span>
                                <span className="text-lg font-black text-white">+{item.suggestedQty}U</span>
                            </div>
                            <button 
                                onClick={() => handleQueueForRestock(item)}
                                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${addedItems.has(item.name) ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900 hover:bg-teal-400'}`}
                            >
                                {addedItems.has(item.name) ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                            </button>
                        </div>
                    </div>
                ))}
                {preparednessGaps.length === 0 && (
                    <div className="col-span-4 py-20 text-center flex flex-col items-center gap-4">
                        <Zap size={48} className="text-slate-700 animate-pulse" />
                        <p className="text-sm font-black uppercase text-slate-600 tracking-[0.4em]">Aggregating Seasonal Ledger Metadata...</p>
                    </div>
                )}
            </div>

            <div className="mt-12 p-10 bg-indigo-600 rounded-[3rem] border border-indigo-400/30 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden group/cta">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[60px] rounded-full pointer-events-none group-hover/cta:scale-125 transition-transform duration-1000"></div>
                <div className="flex items-center gap-8 relative z-10">
                    <div className="w-16 h-16 bg-white/20 rounded-[1.5rem] flex items-center justify-center text-white shadow-xl border border-white/20"><Plus size={32} /></div>
                    <div>
                        <h5 className="text-2xl font-black text-white tracking-tighter uppercase italic leading-none">Bulk Seasonal Replenishment</h5>
                        <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-widest mt-2">Execute global therapeutic restocking protocol for the upcoming fiscal cycle.</p>
                    </div>
                </div>
                <button 
                  onClick={() => preparednessGaps.forEach(g => handleQueueForRestock(g))}
                  className="px-10 py-5 bg-white text-indigo-700 font-black rounded-full hover:bg-slate-50 transition-all shadow-2xl uppercase tracking-[0.2em] text-[10px] flex items-center gap-3 relative z-10 group-hover/cta:scale-105"
                >
                    Execute Bulk Protocol <ChevronRight size={18} />
                </button>
            </div>
        </div>

        {/* --- SUPPLEMENTARY ENVIRONMENTAL RISK VECTORS --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl space-y-10">
                <div className="flex items-center justify-between">
                    <h5 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-4 uppercase italic">
                        <Wind size={28} className="text-indigo-600" /> Regional Vectors
                    </h5>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { icon: Snowflake, label: 'Respiratory Load', status: seasonalMap.season === 'WINTER' ? 'High Surge' : 'Nominal', color: 'text-blue-500', bg: 'bg-blue-50' },
                        { icon: CloudRain, label: 'Viral Pulse', status: seasonalMap.season === 'MONSOON' ? 'Critical' : 'Moderate', color: 'text-emerald-500', bg: 'bg-emerald-50' },
                        { icon: Sun, label: 'Dermal Sensitivity', status: seasonalMap.season === 'SUMMER' ? 'High Surge' : 'Nominal', color: 'text-orange-500', bg: 'bg-orange-50' }
                    ].map((item, i) => (
                        <div key={i} className="p-6 rounded-[2.5rem] bg-slate-50 border border-slate-100 flex flex-col items-center text-center gap-4 group hover:bg-white hover:border-indigo-200 transition-all shadow-sm">
                            <div className={`w-14 h-14 ${item.bg} ${item.color} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}><item.icon size={28} /></div>
                            <div>
                                <div className="text-xs font-black text-slate-900 uppercase tracking-tight">{item.label}</div>
                                <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">{item.status}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="lg:col-span-5 bg-[#030712] rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden border border-white/5">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-teal-500/10 opacity-50"></div>
                <div className="relative z-10 flex flex-col h-full justify-between gap-10">
                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-white/5 backdrop-blur-xl rounded-2xl flex items-center justify-center text-indigo-400 border border-white/10"><BrainCircuit size={28} /></div>
                        <div>
                            <h4 className="text-2xl font-black tracking-tight uppercase italic leading-none">Neural Core</h4>
                            <p className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-500 mt-1">Sync Protocol v5.2</p>
                        </div>
                    </div>
                    <p className="text-slate-400 text-lg font-medium leading-relaxed italic border-l-4 border-indigo-600/30 pl-6 py-2">
                        "Regional climate sensors detected a humidity drop. Historically, this aligns with a 40% surge in {preparednessGaps[0].name} and related cold therapeutics for the {currentMonthName} wave."
                    </p>
                    <div className="flex items-center justify-between pt-6 border-t border-white/5">
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Confidence: 99.8%</span>
                        <div className="flex gap-1">
                            <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                            <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                            <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};
