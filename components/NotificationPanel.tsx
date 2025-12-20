
import React, { useState } from 'react';
import { 
  X, 
  Bell, 
  TrendingUp, 
  AlertCircle, 
  Zap, 
  Package, 
  ShieldAlert, 
  ArrowUpRight, 
  TrendingDown,
  Clock,
  ShoppingCart,
  CheckCircle2,
  Calendar,
  Sparkles,
  Plus,
  ShieldX,
  FileWarning,
  Bug,
  Check
} from 'lucide-react';
import { MedicineItem, PriceAlert, ReorderItem } from '../types';

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  lowStock: any[];
  expiringSoon: any[];
  priceAlerts: PriceAlert[];
  onAddToReorder: (item: Partial<ReorderItem>) => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ 
  isOpen, 
  onClose, 
  lowStock, 
  expiringSoon, 
  priceAlerts,
  onAddToReorder
}) => {
  const [addedItems, setAddedItems] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const handleAdd = (item: Partial<ReorderItem>) => {
      onAddToReorder(item);
      if (item.medicine_name) {
          setAddedItems(prev => new Set(prev).add(item.medicine_name!));
          setTimeout(() => {
              setAddedItems(prev => {
                  const next = new Set(prev);
                  next.delete(item.medicine_name!);
                  return next;
              });
          }, 2000);
      }
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 border-l border-slate-200">
        
        <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/20 blur-[80px] rounded-full pointer-events-none"></div>
          <button onClick={onClose} className="absolute top-8 right-8 p-2 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-full">
            <X size={20} />
          </button>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-indigo-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-900/40">
                <Bell size={24} className="animate-swing" />
              </div>
              <div>
                <h3 className="text-2xl font-black tracking-tighter">Command Alerts</h3>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400">Categorized Intelligence</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-10 no-scrollbar bg-slate-50/50">
          
          {/* CATEGORY 1: MARKET BUY SIGNALS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-2">
              <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Sparkles size={14} /> Market Buy Opportunities
              </h4>
              <span className="text-[9px] font-black bg-amber-100 text-amber-700 px-2 py-0.5 rounded">Strategy</span>
            </div>
            {priceAlerts.length > 0 ? priceAlerts.map((alert, i) => {
              const isAdded = addedItems.has(alert.medicine_name);
              return (
                <div key={i} className="bg-white border border-amber-100 rounded-[2rem] p-5 shadow-sm group relative overflow-hidden">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center border border-amber-100">
                        <TrendingDown size={20} />
                      </div>
                      <div className="flex-1">
                        <div className="font-black text-slate-900 text-sm">{alert.medicine_name}</div>
                        <div className="text-[9px] font-black text-emerald-600 uppercase">Cost Declined / Predicted Hike +{alert.estimated_hike_percent}%</div>
                      </div>
                   </div>
                   <button 
                    onClick={() => handleAdd({ medicine_name: alert.medicine_name, requested_qty: 100, unit_price: 150, total_estimate: 15000, urgency: 'NORMAL' })}
                    disabled={isAdded}
                    className={`w-full mt-3 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 ${isAdded ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white hover:bg-amber-600'}`}
                   >
                      {isAdded ? <Check size={12} /> : <ShoppingCart size={12} />}
                      {isAdded ? 'Added to Cart' : 'Buy Now & Reserve'}
                   </button>
                </div>
              );
            }) : <p className="text-[10px] text-slate-400 italic text-center py-2">No active market signals.</p>}
          </section>

          {/* CATEGORY 2: INVENTORY REPLENISHMENT */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
              <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Package size={14} /> Replenishment Required
              </h4>
              <span className="text-[9px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">{lowStock.length} Items</span>
            </div>
            {lowStock.map((item, i) => {
               const isAdded = addedItems.has(item.medicine_name);
               return (
                <div key={i} className="bg-white border border-slate-200 rounded-[2rem] p-5 shadow-sm flex items-center gap-4">
                   <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100">
                    <Package size={20} />
                   </div>
                   <div className="flex-1">
                      <div className="font-black text-slate-900 text-sm leading-none mb-1">{item.medicine_name}</div>
                      <div className="text-[9px] font-black text-rose-500 uppercase tracking-widest animate-pulse">Critical: {item.quantity} Left</div>
                   </div>
                   <button 
                    onClick={() => handleAdd({ medicine_name: item.medicine_name, requested_qty: 50, unit_price: item.price, total_estimate: 50 * item.price, urgency: 'CRITICAL' })}
                    className={`p-2 rounded-xl shadow-lg transition-all ${isAdded ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                   >
                      {isAdded ? <Check size={18} /> : <Plus size={18} />}
                   </button>
                </div>
               );
            })}
          </section>

          {/* CATEGORY 3: EXPIRY HAZARDS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-rose-100 pb-2">
              <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Clock size={14} /> Expiry Clearance
              </h4>
              <span className="text-[9px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded">Risk</span>
            </div>
            {expiringSoon.map((item, i) => (
              <div key={i} className="bg-white border border-rose-100 rounded-[2rem] p-5 shadow-sm relative overflow-hidden">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center border border-rose-100">
                      <Calendar size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="font-black text-slate-900 text-sm leading-none mb-1">{item.medicine_name}</div>
                      <div className="text-[9px] font-black text-rose-600 uppercase tracking-widest italic">Expires: {item.expiry_date}</div>
                    </div>
                 </div>
              </div>
            ))}
          </section>

          {/* CATEGORY 4: SYSTEM PROTOCOL */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                 <FileWarning size={14} /> Protocol Events
              </h4>
              <span className="text-[9px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded">Logs</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-[2rem] p-5 shadow-sm opacity-60">
               <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center border border-slate-200">
                    <CheckCircle2 size={18} />
                  </div>
                  <div className="flex-1">
                    <div className="text-[10px] font-black text-slate-900 uppercase">System Integrity Check</div>
                    <div className="text-[9px] font-black text-emerald-500 uppercase">Operational - No Errors Captured</div>
                  </div>
               </div>
            </div>
          </section>

        </div>

        <div className="p-8 bg-white border-t border-slate-100 flex items-center justify-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Node Synced: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  );
};
