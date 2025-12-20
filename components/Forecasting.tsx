
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { getDemandForecast } from '../services/geminiService';
import { ForecastResult, SaleRecord, MedicineItem, ReorderItem } from '../types';
// Added missing Stethoscope import
import { 
  ArrowLeft, 
  Activity,
  RefreshCcw, 
  ArrowUpRight, 
  MoveUp, 
  MoveRight,
  PieChart as PieChartIcon,
  Zap,
  Activity as VitalIcon,
  BrainCircuit,
  Target,
  CheckCircle2,
  Package,
  Plus,
  TrendingUp,
  Info,
  ChevronRight,
  Stethoscope
} from 'lucide-react';

interface ForecastingProps {
  onBack: () => void;
  onAddToReorder?: (item: Partial<ReorderItem>) => void;
}

export const Forecasting: React.FC<ForecastingProps> = ({ onBack, onAddToReorder }) => {
  const [loading, setLoading] = useState(true);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [history, setHistory] = useState<SaleRecord[]>([]);
  const [inventory, setInventory] = useState<MedicineItem[]>([]);
  const [addedItems, setAddedItems] = useState<Set<string>>(new Set());

  const fetchAndForecast = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
      const token = profile?.medical_token || user.id;

      const { data: sales } = await supabase
        .from('sales_history')
        .select('*')
        .eq('owner_token', token)
        .order('sale_date', { ascending: true });

      const { data: stock } = await supabase
        .from('inventory_stock')
        .select('*')
        .eq('owner_token', token);

      if (sales) {
          setHistory(sales);
          if (stock) setInventory(stock);
          if (sales.length >= 2) {
              const result = await getDemandForecast(sales);
              setForecast(result);
          }
      }
    } catch (err) {
      console.error("Forecasting Node Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAndForecast();
  }, []);

  const handleQueueForRestock = (rec: any) => {
    if (onAddToReorder) {
        const invMatch = inventory.find(i => i.medicine_name.toLowerCase() === rec.name.toLowerCase());
        const price = invMatch?.price || 150;
        const qty = rec.reorder_qty || 100;
        
        onAddToReorder({
            medicine_name: rec.name,
            requested_qty: qty,
            unit_price: price,
            total_estimate: qty * price,
            urgency: (rec.action.includes('CRITICAL') || rec.is_seasonal) ? 'CRITICAL' : 'NORMAL'
        });
        
        setAddedItems(prev => new Set(prev).add(rec.name));
        setTimeout(() => {
            setAddedItems(prev => {
                const next = new Set(prev);
                next.delete(rec.name);
                return next;
            });
        }, 2000);
    }
  };

  const timelineData = useMemo(() => {
    if (!forecast || forecast.demand_curve.length === 0) return [];
    return forecast.demand_curve.map((point, idx) => ({
      ...point,
      index: idx,
      isFuture: point.actual === 0 || point.period.toLowerCase().includes('future') || point.period.toLowerCase().includes('week')
    }));
  }, [forecast]);

  const analytics = useMemo(() => {
    const productMap = new Map<string, number>();
    let totalUnits = 0;

    history.forEach(sale => {
      const qty = Number(sale.quantity_sold) || 0;
      const current = productMap.get(sale.medicine_name) || 0;
      productMap.set(sale.medicine_name, current + qty);
      totalUnits += qty;
    });

    const topMeds = Array.from(productMap.entries())
      .map(([name, units]) => ({ name, units, percentage: totalUnits > 0 ? (units / totalUnits) * 100 : 0 }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);

    return { topMeds, totalUnits };
  }, [history]);

  const PredictivePlotter = ({ data, yLabel, xLabel }: { data: any[], yLabel: string, xLabel: string }) => {
    const maxVal = Math.max(...data.map(d => Math.max(d.actual, d.predicted)), 10);
    const steps = [0, 0.25, 0.5, 0.75, 1];

    return (
      <div className="relative w-full h-full flex flex-col pt-12 pl-16 pr-6 pb-12 bg-white rounded-[2.5rem] border border-slate-50 shadow-inner overflow-hidden">
        <div className="absolute inset-0 pl-16 pr-6 pt-12 pb-12 pointer-events-none">
          {steps.map((step, i) => (
            <div key={i} className="absolute w-full border-t border-slate-100 border-dashed" style={{ bottom: `${step * 100}%`, left: 0 }}>
              <span className="absolute -left-12 top-[-6px] text-[8px] font-black text-slate-300 font-mono">{Math.round(maxVal * step)}</span>
            </div>
          ))}
          <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-slate-200">
             <div className="absolute -left-14 top-1/2 -rotate-90 text-[8px] font-black uppercase text-slate-400 tracking-[0.3em] whitespace-nowrap">{yLabel}</div>
          </div>
        </div>
        <div className="relative flex-1 flex items-end justify-between gap-2 border-b-2 border-slate-200">
          {data.map((item, i) => {
            const histHeight = (item.actual / maxVal) * 100;
            const predHeight = (item.predicted / maxVal) * 100;
            const isProjection = item.actual === 0;
            return (
              <div key={i} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all scale-90 pointer-events-none z-50">
                    <div className="bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-2xl text-[9px] text-center">
                        <div className="font-bold text-teal-400">{item.predicted} Units</div>
                    </div>
                </div>
                <div className="relative w-full max-w-[30px] h-full flex flex-col justify-end">
                    {item.actual > 0 && (
                        <div className="w-full bg-indigo-600 rounded-t-md transition-all duration-1000 z-10" style={{ height: `${Math.max(histHeight, 4)}%` }}></div>
                    )}
                    <div className={`w-full ${item.actual > 0 ? 'absolute opacity-30 translate-x-0.5 translate-y-0.5' : 'bg-teal-500'} rounded-t-md transition-all duration-1000`} style={{ height: `${Math.max(predHeight, 4)}%` }}></div>
                </div>
                <div className={`absolute -bottom-6 text-[7px] font-black uppercase text-center ${isProjection ? 'text-teal-600' : 'text-slate-400'}`}>{item.period.replace('Week ', 'W')}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const MarketShareDonut = ({ meds }: { meds: typeof analytics.topMeds }) => {
    const colors = ['#4f46e5', '#14b8a6', '#f59e0b', '#ef4444', '#3b82f6'];
    let cumulative = 0;
    return (
      <div className="flex flex-col items-center">
        <div className="relative w-40 h-40 mb-6">
           <svg viewBox="-1 -1 2 2" className="transform -rotate-90 w-full h-full">
             {meds.map((m, i) => {
               const startX = Math.cos(2 * Math.PI * cumulative);
               const startY = Math.sin(2 * Math.PI * cumulative);
               cumulative += m.percentage / 100;
               const endX = Math.cos(2 * Math.PI * cumulative);
               const endY = Math.sin(2 * Math.PI * cumulative);
               const largeArc = m.percentage > 50 ? 1 : 0;
               return (<path key={i} d={`M ${startX} ${startY} A 1 1 0 ${largeArc} 1 ${endX} ${endY} L 0 0`} fill={colors[i]} />);
             })}
             <circle cx="0" cy="0" r="0.75" fill="white" />
           </svg>
        </div>
        <div className="w-full space-y-2">
          {meds.map((m, i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colors[i] }}></div>
                <span className="text-[9px] font-black text-slate-700 truncate uppercase">{m.name}</span>
              </div>
              <span className="text-[9px] font-black text-slate-900">{m.percentage.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#fcfcfd] flex flex-col items-center pb-24">
      <div className="w-full max-w-[1400px] px-6 py-8 space-y-8 animate-in fade-in duration-700">
        
        <header className="flex flex-col md:flex-row items-center justify-between border-b border-slate-100 pb-6 gap-6">
            <div className="flex items-center gap-6">
                <button onClick={onBack} className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-indigo-600 shadow-lg transition-all">
                    <ArrowLeft size={24} />
                </button>
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter leading-none">Neural <span className="text-teal-600 italic">Forecasting</span></h2>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2 flex items-center gap-2">
                        <VitalIcon size={14} className="text-teal-500" /> Optimization Terminal V4.8
                    </p>
                </div>
            </div>
            <button onClick={fetchAndForecast} className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-indigo-600 transition-all shadow-xl group">
                <RefreshCcw size={16} className={loading ? 'animate-spin' : ''} />
                {loading ? 'Processing...' : 'Refresh Matrix'}
            </button>
        </header>

        <div className="bg-white rounded-[3rem] p-10 shadow-2xl border border-slate-100 flex flex-col h-[550px] overflow-hidden relative">
            <div className="relative z-10 flex flex-col h-full">
                <div className="flex flex-col lg:flex-row justify-between items-start mb-10 gap-6">
                    <div>
                        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Global Ledger <span className="text-teal-600 italic">Flux</span></h3>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">Multi-Vector Pulse Integration</p>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 shadow-inner flex flex-col items-center min-w-[200px]">
                        <div className="text-[9px] font-black text-slate-400 uppercase mb-2">Total Throughput</div>
                        <div className="text-5xl font-black text-slate-900 font-mono tracking-tighter">{analytics.totalUnits}</div>
                    </div>
                </div>
                <div className="flex-1 min-h-0">
                    {timelineData.length > 0 ? (<PredictivePlotter data={timelineData} yLabel="Intensity" xLabel="Timeline Integration" />) : (<div className="h-full flex items-center justify-center text-slate-300 uppercase font-black text-xs tracking-widest animate-pulse">Syncing Sensors...</div>)}
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 bg-white rounded-[3rem] p-10 shadow-xl border border-slate-100">
                <div className="flex items-center gap-4 mb-10">
                    <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center"><Target size={24} /></div>
                    <h4 className="text-2xl font-black text-slate-900 tracking-tight">Replenishment Protocol</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {forecast?.top_recommendations.map((rec, i) => (
                        <div key={i} className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex flex-col gap-4 group hover:bg-white hover:border-teal-200 transition-all">
                            <div className="flex justify-between items-start">
                                <div className="max-w-[150px]">
                                    <div className="text-[8px] font-black text-slate-400 uppercase mb-1">Target Molecule</div>
                                    <div className="text-lg font-black text-slate-900 truncate tracking-tight">{rec.name}</div>
                                </div>
                                <div className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${rec.is_seasonal ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                    {rec.action.replace('_', ' ')}
                                </div>
                            </div>
                            <p className="text-[10px] font-bold text-slate-500 leading-relaxed uppercase tracking-tighter">{rec.reason}</p>
                            <div className="flex items-center justify-between pt-4 border-t border-slate-200/50">
                                <div><div className="text-[8px] font-black text-slate-400 uppercase">Volume</div><div className="text-xl font-black text-slate-900">+{rec.reorder_qty || 100} U</div></div>
                                <button onClick={() => handleQueueForRestock(rec)} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${addedItems.has(rec.name) ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white hover:bg-teal-600'}`}>
                                    {addedItems.has(rec.name) ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-[3rem] p-10 shadow-xl border border-slate-100 flex flex-col">
                <div className="flex items-center gap-4 mb-10">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center"><PieChartIcon size={24} /></div>
                    <h4 className="text-2xl font-black text-slate-900 tracking-tight">Demand Mix</h4>
                </div>
                <div className="flex-1"><MarketShareDonut meds={analytics.topMeds} /></div>
                <button className="mt-8 w-full py-5 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-[0.3em] rounded-2xl shadow-xl hover:bg-indigo-500 transition-all flex items-center justify-center gap-3">
                    Export Analysis <ArrowUpRight size={18} />
                </button>
            </div>
        </div>

        <div className="bg-slate-950 rounded-[4rem] p-12 text-white shadow-2xl relative overflow-hidden border border-white/5">
            <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/5 blur-3xl rounded-full"></div>
            <div className="flex flex-col xl:flex-row items-center justify-between gap-10 relative z-10">
                <div className="max-w-2xl">
                    <div className="flex items-center gap-6 mb-8">
                        <div className="w-16 h-16 bg-white/5 backdrop-blur-xl rounded-[2rem] flex items-center justify-center text-teal-400 border border-white/10"><Stethoscope size={32} /></div>
                        <div>
                            <h4 className="text-3xl font-black tracking-tighter">Neural Strategy <span className="text-teal-400">Core</span></h4>
                            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-500">Autonomous Clinical Strategy V4.8</p>
                        </div>
                    </div>
                    <p className="text-slate-400 text-xl font-medium leading-relaxed italic border-l-4 border-teal-500/20 pl-8 py-2">
                        "{forecast?.intelligence_briefing || 'Recalibrating seasonal surge monitor vectors...'}"
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full xl:w-auto">
                    <div className="bg-white/5 border border-white/10 p-10 rounded-[3rem] text-center backdrop-blur-xl transition-all hover:scale-105">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Integrity</div>
                        <div className="text-6xl font-black text-white tracking-tighter mb-4">99%</div>
                        <div className="px-4 py-1.5 bg-emerald-500/10 text-emerald-400 text-[9px] font-black uppercase tracking-widest rounded-full border border-emerald-500/20">Optimal</div>
                    </div>
                    <div className="bg-indigo-600 p-10 rounded-[3rem] text-center shadow-xl hover:bg-indigo-500 transition-all hover:scale-105">
                        <div className="text-[10px] font-black text-indigo-100 uppercase tracking-[0.3em] mb-4">Signals</div>
                        <div className="text-6xl font-black text-white font-mono tracking-tighter mb-4">{forecast?.top_recommendations.length || 0}</div>
                        <button className="w-full py-3 bg-black/30 text-white text-[9px] font-black uppercase tracking-widest rounded-xl hover:bg-black/50 transition-all">Analyze Protocol</button>
                    </div>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};
