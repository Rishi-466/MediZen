

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../services/supabase';
import * as XLSX from 'xlsx';
import { sendOwnerStockAlert } from '../services/mailService';
import { 
  Plus, 
  Search, 
  ArrowLeft, 
  Package, 
  X, 
  RefreshCw, 
  Loader2, 
  Trash2,
  Pencil,
  Save,
  Activity,
  FileDown,
  BarChart3,
  TrendingUp,
  Zap,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Tag,
  Stethoscope,
  FlaskConical,
  Truck,
  Hash,
  BadgePercent,
  Calendar,
  ShoppingCart,
  Minus,
  Check,
  ReceiptText,
  Mail,
  ShieldAlert,
  ArrowDownRight,
  History,
  Pill,
  TrendingDown
} from 'lucide-react';
// Imported central MedicineItem interface
import { MedicineItem } from '../types';

interface CartItem {
    medicine: MedicineItem;
    qty: number;
}

interface MedicineCupboardProps {
    onBack: () => void;
}

export const MedicineCupboard: React.FC<MedicineCupboardProps> = ({ onBack }) => {
  const [stock, setStock] = useState<MedicineItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  const [isSalesMode, setIsSalesMode] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isProcessingSale, setIsProcessingSale] = useState(false);

  const [formData, setFormData] = useState<Partial<MedicineItem>>({
    medicine_name: '',
    generic_name: '',
    brand: '',
    category: 'General',
    dosage_form: 'Tablet',
    strength: '',
    batch_no: '',
    quantity: 100,
    price: 0,
    discount_percent: 0,
    final_price: 0,
    expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    is_fast_moving: false,
    prescription_required: false,
    reorder_level: 20
  });

  useEffect(() => {
    const p = Number(formData.price) || 0;
    const d = Number(formData.discount_percent) || 0;
    const final = p - (p * (d / 100));
    const roundedFinal = parseFloat(final.toFixed(2));
    if (formData.final_price !== roundedFinal) setFormData(prev => ({ ...prev, final_price: roundedFinal }));
  }, [formData.price, formData.discount_percent]);

  const fetchStock = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
        const token = profile?.medical_token || user.id;
        setOwnerToken(token);
        const { data, error } = await supabase.from('inventory_stock').select('*').eq('owner_token', token).order('medicine_name', { ascending: true });
        if (error) throw error;
        if (data) setStock(data);
    } catch (e: any) {
        console.error("Fetch Error:", e.message);
    } finally {
        setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchStock(); }, [fetchStock]);

  const addToCart = (medicine: MedicineItem) => {
      const existing = cart.find(c => c.medicine.id === medicine.id);
      if (existing) {
          if (existing.qty + 1 > medicine.quantity) return;
          setCart(cart.map(c => c.medicine.id === medicine.id ? { ...c, qty: c.qty + 1 } : c));
      } else {
          if (medicine.quantity < 1) return;
          setCart([...cart, { medicine, qty: 1 }]);
      }
  };

  const finalizeSale = async () => {
    if (cart.length === 0) return;
    setIsProcessingSale(true);
    try {
        for (const item of cart) {
            const newQuantity = item.medicine.quantity - item.qty;
            const { error } = await supabase.from('inventory_stock').update({ quantity: newQuantity }).eq('id', item.medicine.id);
            if (error) throw error;
            await sendOwnerStockAlert(item.medicine.medicine_name, newQuantity, item.medicine.batch_no, item.qty);
        }
        setCart([]);
        setIsSalesMode(false);
        await fetchStock(true);
    } catch (err: any) {
        alert("Transaction Failed: " + err.message);
    } finally {
        setIsProcessingSale(false);
    }
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.medicine_name || !formData.batch_no || !ownerToken) return;
    setIsSaving(true);
    try {
        const { error } = await supabase.from('inventory_stock').upsert([{ ...formData, owner_token: ownerToken }], { onConflict: 'batch_no, owner_token' });
        if (error) throw error;
        await fetchStock(true);
        setShowAddModal(false);
    } catch (err: any) {
        alert(`Registry Error: ${err.message}`);
    } finally { setIsSaving(false); }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Confirm Record Write-off? This action removes the entry from the active ledger.")) return;
    setDeletingId(id);
    try {
        const { error } = await supabase.from('inventory_stock').delete().eq('id', id);
        if (error) throw error;
        setStock(prev => prev.filter(item => item.id !== id));
    } catch (err: any) { alert(err.message); } finally { setDeletingId(null); }
  };

  const getExpiryStatus = (dateStr: string) => {
    if (!dateStr) return { label: 'NO DATA', color: 'text-slate-400', bg: 'bg-slate-50', level: 'safe', daysLeft: 999 };
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return { label: 'EXPIRED', color: 'text-rose-600', bg: 'bg-rose-50', level: 'critical', daysLeft: days };
    if (days < 90) return { label: `${days}D LEFT`, color: 'text-amber-600', bg: 'bg-amber-50', level: 'warning', daysLeft: days };
    return { label: 'HEALTHY', color: 'text-emerald-600', bg: 'bg-emerald-50', level: 'safe', daysLeft: days };
  };

  const filteredStock = useMemo(() => 
    stock.filter(item => 
        item.medicine_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.batch_no.toLowerCase().includes(searchQuery.toLowerCase())
    ), [stock, searchQuery]
  );

  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + (item.medicine.final_price * item.qty), 0), [cart]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative font-sans">
      
      {/* HEADER SECTION */}
      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 px-8 py-6 pt-24 shadow-sm">
        <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <button onClick={onBack} className="p-3 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all text-slate-500 shadow-sm">
                <ArrowLeft size={22} />
            </button>
            <div>
              <div className="flex items-center gap-2 mb-1">
                 <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-widest rounded-md border border-indigo-100">Live Ledger</span>
                 <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Protocol V4.0</span>
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">Stock <span className="text-teal-600 italic">Inventory</span></h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
             <div className="relative flex-grow lg:flex-grow-0">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="text" placeholder="Search product or batch..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-11 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:bg-white focus:border-indigo-500 outline-none w-full lg:w-96 transition-all shadow-inner" />
             </div>
             <button onClick={() => setIsSalesMode(!isSalesMode)} className={`px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg ${isSalesMode ? 'bg-rose-600 text-white shadow-rose-200' : 'bg-slate-900 text-white shadow-slate-200'}`}>
                {isSalesMode ? <X size={20} /> : <ShoppingCart size={20} />}
                {isSalesMode ? 'Stop Terminal' : 'Quick Sale'}
             </button>
             <button onClick={() => setShowAddModal(true)} className="px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-500 transition-all flex items-center gap-3 text-xs uppercase tracking-widest">
                <Plus size={22} /> Register Batch
             </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="p-8 pb-32 flex flex-col gap-10 max-w-[1600px] mx-auto w-full">
        
        {/* LEDGER TABLE */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="flex-1 w-full overflow-hidden">
                <div className="bg-white rounded-[3rem] border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden">
                    <table className="w-full text-left border-collapse min-w-[1200px]">
                        <thead className="bg-slate-50/50 border-b border-slate-100">
                            <tr>
                                <th className="px-10 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product Information</th>
                                <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Batch ID</th>
                                <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Inventory Status</th>
                                <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Expiry Monitor</th>
                                <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Unit Rate (INR)</th>
                                <th className="px-10 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                <tr><td colSpan={6} className="py-32 text-center"><Loader2 size={36} className="animate-spin text-indigo-500 mx-auto" /></td></tr>
                            ) : filteredStock.length === 0 ? (
                                <tr><td colSpan={6} className="py-32 text-center text-slate-300 font-black uppercase tracking-widest">No matching records detected</td></tr>
                            ) : filteredStock.map((item) => {
                                const expiry = getExpiryStatus(item.expiry_date);
                                const isCritical = item.quantity <= 30;
                                const isExpClearance = expiry.daysLeft < 90 && item.discount_percent > 0;
                                
                                return (
                                    <tr key={item.id} className="hover:bg-indigo-50/30 transition-all group">
                                        <td className="px-10 py-7">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100 shadow-inner group-hover:scale-110 transition-transform">
                                                   <Pill size={22} />
                                                </div>
                                                <div>
                                                   <div className="font-black text-slate-900 text-base tracking-tight mb-0.5">{item.medicine_name}</div>
                                                   <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.brand || 'No Brand Info'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-7">
                                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-xl text-slate-600 font-mono text-xs font-bold border border-slate-200">
                                                <Hash size={12} className="text-slate-400" /> {item.batch_no}
                                            </div>
                                        </td>
                                        <td className="px-6 py-7">
                                            <div className="flex flex-col gap-2 max-w-[120px]">
                                                <div className={`text-sm font-black flex items-center gap-2 ${isCritical ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
                                                    {isCritical && <AlertCircle size={14} />} {item.quantity} Units
                                                </div>
                                                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full transition-all duration-1000 ${isCritical ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                                                        style={{ width: `${Math.min((item.quantity/500)*100, 100)}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-7 text-center">
                                            <div className={`inline-flex flex-col items-center gap-1 px-4 py-2 rounded-2xl border ${expiry.bg} ${expiry.color.replace('text', 'border').replace('600', '200')}`}>
                                                <span className={`text-[10px] font-black uppercase tracking-widest ${expiry.color}`}>{expiry.label}</span>
                                                <span className="text-[9px] font-bold text-slate-400 tabular-nums">{item.expiry_date || 'N/A'}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-7 text-right">
                                            <div className="flex flex-col items-end">
                                                {isExpClearance && (
                                                    <div className="mb-2 flex items-center gap-1 px-2 py-0.5 bg-rose-500 text-white text-[8px] font-black uppercase tracking-widest rounded shadow-sm">
                                                        <Zap size={8} fill="currentColor" /> Clearance Price
                                                    </div>
                                                )}
                                                {item.discount_percent > 0 ? (
                                                    <div className="flex flex-col items-end">
                                                        <span className="text-[10px] text-slate-400 line-through font-bold">Market: ₹{item.price}</span>
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex items-center gap-1 text-[9px] font-black text-rose-500 bg-rose-50 px-1.5 py-0.5 rounded uppercase">
                                                                <TrendingDown size={10} /> -{item.discount_percent}%
                                                            </div>
                                                            <span className="text-xl font-black text-emerald-600 font-mono tracking-tight">₹{item.final_price}</span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-xl font-black text-slate-900 font-mono tracking-tight">₹{item.price}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-10 py-7 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => isSalesMode ? addToCart(item) : deleteItem(item.id)}
                                                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm transition-all flex items-center gap-2 ${
                                                        isSalesMode 
                                                            ? 'bg-emerald-600 text-white hover:bg-emerald-500' 
                                                            : 'text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100'
                                                    }`}
                                                >
                                                    {isSalesMode ? <Plus size={14} /> : <Trash2 size={14} />}
                                                    {isSalesMode ? 'Add to Bill' : 'Write-off'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* QUICK BILLING TERMINAL */}
            {isSalesMode && cart.length > 0 && (
                <div className="w-full lg:w-[450px] shrink-0 animate-in slide-in-from-right-8 duration-500">
                    <div className="bg-slate-950 rounded-[3.5rem] p-10 text-white shadow-2xl sticky top-48 border border-white/5">
                        <div className="flex items-center justify-between mb-10">
                            <h3 className="text-2xl font-black tracking-tighter flex items-center gap-3"><ReceiptText className="text-emerald-400" /> Ledger Receipt</h3>
                            <div className="p-2 bg-white/5 rounded-xl text-slate-500"><History size={20} /></div>
                        </div>
                        
                        <div className="space-y-4 mb-10 max-h-[400px] overflow-y-auto no-scrollbar pr-2">
                            {cart.map(item => (
                                <div key={item.medicine.id} className="flex justify-between items-center p-5 bg-white/5 rounded-[2rem] border border-white/10 group">
                                    <div className="flex-1">
                                        <div className="font-black text-sm text-white mb-0.5">{item.medicine.medicine_name}</div>
                                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                                            <BadgePercent size={12} className="text-rose-400" /> ₹{item.medicine.final_price} / unit
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="px-3 py-1.5 bg-black/50 rounded-xl text-emerald-400 font-mono font-black text-xs border border-white/5">
                                            x{item.qty}
                                        </div>
                                        <button onClick={() => setCart(cart.filter(c => c.medicine.id !== item.medicine.id))} className="text-slate-700 hover:text-rose-400 transition-colors">
                                            <X size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-white/10 pt-10 flex flex-col gap-6 mb-8">
                            <div className="flex justify-between items-end">
                                <div>
                                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Bill Amount</div>
                                    <div className="text-sm font-bold text-slate-400 uppercase tracking-widest">Confirmed Inventory Release</div>
                                </div>
                                <div className="text-4xl font-black text-white font-mono tracking-tighter">₹{cartTotal.toFixed(2)}</div>
                            </div>
                            
                            <button 
                                onClick={finalizeSale} 
                                disabled={isProcessingSale} 
                                className="w-full py-6 bg-emerald-600 text-white font-black rounded-[2rem] hover:bg-emerald-500 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-sm shadow-xl shadow-emerald-900/40 group"
                            >
                                {isProcessingSale ? <Loader2 className="animate-spin" /> : <ShieldCheck size={22} className="group-hover:scale-110 transition-transform" />} 
                                Finalize Transaction
                            </button>
                        </div>
                        <p className="text-[9px] text-center text-slate-600 font-black uppercase tracking-[0.4em]">Audit logs: nanilucky1103@gmail.com</p>
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* REGISTRATION MODAL */}
      {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-2xl p-6 overflow-y-auto">
              <div className="bg-white w-full max-w-2xl rounded-[4rem] shadow-2xl overflow-hidden border border-white/10 animate-in zoom-in duration-500">
                  <div className="bg-slate-900 p-14 text-white relative">
                      <button onClick={() => setShowAddModal(false)} className="absolute top-12 right-12 p-3 text-slate-500 hover:text-white transition-colors hover:bg-white/10 rounded-full"><X size={28} /></button>
                      <h3 className="text-4xl font-black tracking-tighter leading-none mb-4">Batch Registry</h3>
                      <p className="text-[10px] font-black uppercase tracking-[0.5em] text-indigo-400">Clinical Protocol Interface</p>
                  </div>
                  
                  <form onSubmit={handleSaveStock} className="p-14 space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Tag size={12} /> Product Name</label>
                            <input type="text" required value={formData.medicine_name} onChange={e => setFormData({...formData, medicine_name: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:bg-white focus:border-indigo-500 transition-all outline-none" placeholder="e.g. Paracetamol" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Hash size={12} /> Batch ID</label>
                            <input type="text" required value={formData.batch_no} onChange={e => setFormData({...formData, batch_no: e.target.value.toUpperCase()})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-mono font-black focus:bg-white focus:border-indigo-500 transition-all outline-none" placeholder="BTCH-X99" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Package size={12} /> Unit Count</label>
                            <input type="number" required value={formData.quantity} onChange={e => setFormData({...formData, quantity: parseInt(e.target.value)})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:bg-white focus:border-indigo-500 transition-all outline-none" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Calendar size={12} /> Expiry Vector</label>
                            <input type="date" required value={formData.expiry_date} onChange={e => setFormData({...formData, expiry_date: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:bg-white focus:border-indigo-500 transition-all outline-none" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2"><ArrowDownRight size={12} /> Base Price (INR)</label>
                            <input type="number" required value={formData.price} onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:bg-white focus:border-indigo-500 transition-all outline-none" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-rose-500 uppercase tracking-widest ml-1 flex items-center gap-2"><BadgePercent size={12} /> Discount (%)</label>
                            <input type="number" value={formData.discount_percent} onChange={e => setFormData({...formData, discount_percent: parseFloat(e.target.value)})} className="w-full p-4 bg-rose-50/20 border border-rose-100 rounded-2xl text-sm font-bold focus:bg-white focus:border-rose-500 transition-all outline-none" />
                        </div>
                      </div>

                      <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 flex items-center justify-between">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm"><CheckCircle2 size={24} /></div>
                            <div>
                               <div className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Calculated Final Rate</div>
                               <div className="text-2xl font-black text-slate-900 font-mono">₹{formData.final_price?.toFixed(2)}</div>
                            </div>
                         </div>
                         <ShieldCheck className="text-emerald-300" size={40} />
                      </div>

                      <button type="submit" disabled={isSaving} className="w-full py-7 bg-indigo-600 text-white font-black rounded-3xl shadow-2xl shadow-indigo-200 hover:bg-indigo-500 transition-all flex items-center justify-center gap-4 uppercase tracking-[0.2em] text-sm group">
                          {isSaving ? <Loader2 className="animate-spin" /> : <Save size={22} className="group-hover:scale-110 transition-transform" />} Commit To Active Ledger
                      </button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
