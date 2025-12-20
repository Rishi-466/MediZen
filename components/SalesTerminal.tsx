
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { sendMedicalEmail, sendOwnerStockAlert } from '../services/mailService';
import { fetchGenericAlternatives } from '../services/geminiService';
import { 
  Search, 
  ArrowLeft, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  CheckCircle2, 
  Package, 
  Zap, 
  AlertCircle,
  Loader2,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  Pill,
  User,
  Mail,
  Phone,
  X,
  Send,
  FileText,
  ExternalLink,
  MailCheck,
  Wallet,
  Users,
  ShieldAlert,
  Clock,
  Dna,
  RefreshCw,
  Info,
  Building2,
  Star
} from 'lucide-react';
import { MedicineItem, SaleRecord } from '../types';

interface CartItem {
    medicine: MedicineItem;
    qty: number;
}

interface SalesTerminalProps {
    onBack: () => void;
}

export const SalesTerminal: React.FC<SalesTerminalProps> = ({ onBack }) => {
    const [stock, setStock] = useState<MedicineItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [ownerToken, setOwnerToken] = useState<string | null>(null);
    const [showSuccess, setShowSuccess] = useState(false);
    
    // Substitution Matrix State
    const [selectedMedForSub, setSelectedMedForSub] = useState<MedicineItem | null>(null);
    const [alternatives, setAlternatives] = useState<any[]>([]);
    const [isFetchingSubs, setIsFetchingSubs] = useState(false);

    const [mailStatus, setMailStatus] = useState<'idle' | 'preparing' | 'sending' | 'delivered'>('idle');
    const [previewSaleItems, setPreviewSaleItems] = useState<SaleRecord[]>([]);
    const [lastSaleId, setLastSaleId] = useState('');

    const [customer, setCustomer] = useState({
        name: '',
        email: '',
        phone: '',
        payment_mode: 'Cash',
        customer_type: 'Walk-in'
    });

    const fetchStock = useCallback(async () => {
        setIsLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
            const token = profile?.medical_token || user.id;
            setOwnerToken(token);
            const { data, error } = await supabase.from('inventory_stock').select('*').eq('owner_token', token);
            if (error) throw error;
            if (data) setStock(data);
        } catch (e: any) { 
            console.error("Stock Fetch Error:", e);
        } finally { 
            setIsLoading(false); 
        }
    }, []);

    useEffect(() => { fetchStock(); }, [fetchStock]);

    const filteredStock = useMemo(() => {
        return stock
            .filter(item => 
                item.medicine_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                item.batch_no.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .sort((a, b) => {
                const dateA = a.expiry_date ? new Date(a.expiry_date).getTime() : Infinity;
                const dateB = b.expiry_date ? new Date(b.expiry_date).getTime() : Infinity;
                return dateA - dateB;
            });
    }, [stock, searchQuery]);

    const addToCart = (medicine: MedicineItem) => {
        if (medicine.quantity < 1) return;
        const existing = cart.find(c => c.medicine.id === medicine.id);
        if (existing) {
            if (existing.qty + 1 > medicine.quantity) return;
            setCart(cart.map(c => c.medicine.id === medicine.id ? { ...c, qty: c.qty + 1 } : c));
        } else {
            setCart([...cart, { medicine, qty: 1 }]);
        }
    };

    const handleOpenSubMatrix = async (med: MedicineItem) => {
        setSelectedMedForSub(med);
        setIsFetchingSubs(true);
        setAlternatives([]);
        try {
            const results = await fetchGenericAlternatives(med.medicine_name, med.generic_name || med.medicine_name);
            setAlternatives(results);
        } catch (e) {
            console.error(e);
        } finally {
            setIsFetchingSubs(false);
        }
    };

    const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + (item.medicine.final_price * item.qty), 0), [cart]);

    const handleCheckout = async () => {
        if (cart.length === 0) return;
        if (!customer.name || !customer.phone) {
            alert("Patient Name and Phone Number are required.");
            return;
        }
        if (!ownerToken) {
            alert("Terminal Authorization Token is missing.");
            return;
        }

        setIsProcessing(true);
        setMailStatus('preparing');
        
        try {
            const sale_id = 'SL-' + Math.random().toString(36).slice(2, 10).toUpperCase();
            const sale_date = new Date().toISOString();
            
            const recordsToInsert = cart.map(item => ({
                sale_id,
                medicine_name: item.medicine.medicine_name,
                batch_no: item.medicine.batch_no,
                quantity_sold: item.qty,
                unit_price: item.medicine.price,
                discount_percent: item.medicine.discount_percent || 0,
                final_price: item.medicine.final_price * item.qty,
                sale_date,
                payment_mode: customer.payment_mode,
                customer_type: customer.customer_type,
                customer_name: customer.name,
                customer_email: customer.email,
                customer_phone: customer.phone,
                owner_token: ownerToken
            }));

            const { error: saleError } = await supabase.from('sales_history').insert(recordsToInsert);
            if (saleError) throw new Error(`Database Rejection: ${saleError.message}`);

            setMailStatus('sending');
            for (const item of cart) {
                const newQuantity = item.medicine.quantity - item.qty;
                const { error: stockError } = await supabase.from('inventory_stock').update({ quantity: newQuantity }).eq('id', item.medicine.id);
                if (stockError) throw new Error(`Stock Update Failed for ${item.medicine.medicine_name}`);
                await sendOwnerStockAlert(item.medicine.medicine_name, newQuantity, item.medicine.batch_no, item.qty);
            }

            if (customer.email) {
                await sendMedicalEmail(recordsToInsert as SaleRecord[], ownerToken);
            }
            
            setMailStatus('delivered');
            setPreviewSaleItems(recordsToInsert as SaleRecord[]);
            setLastSaleId(sale_id);
            setShowSuccess(true);
            setCart([]);
            setCustomer({ name: '', email: '', phone: '', payment_mode: 'Cash', customer_type: 'Walk-in' });
            await fetchStock();

        } catch (err: any) {
            alert("TRANSACTION TERMINATED\n\n" + (err.message || "Unknown error"));
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex flex-col relative overflow-hidden">
            
            {/* SUBSTITUTION MATRIX DRAWER */}
            {selectedMedForSub && (
                <div className="fixed inset-0 z-[110] flex justify-end">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setSelectedMedForSub(null)}></div>
                    <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500 border-l border-white/10">
                        <div className="bg-slate-900 p-10 text-white relative overflow-hidden shrink-0">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 blur-[80px] rounded-full pointer-events-none"></div>
                            <button onClick={() => setSelectedMedForSub(null)} className="absolute top-10 right-10 p-2 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-full">
                                <X size={20} />
                            </button>
                            <div className="flex items-center gap-4 mb-2">
                                <div className="w-12 h-12 bg-teal-500 text-slate-900 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-500/20">
                                    <Dna size={24} className="animate-pulse" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black tracking-tighter">Substitution Protocol</h3>
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-teal-400">Molecular Bio-Equivalence Mapping</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-10 space-y-10 no-scrollbar bg-slate-50">
                            <div className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Target Reference</div>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-lg font-black text-slate-900">{selectedMedForSub.medicine_name}</div>
                                        <div className="text-xs font-bold text-teal-600 uppercase tracking-wider">{selectedMedForSub.generic_name || 'Generic Compound Unspecified'}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs font-black text-slate-400">Local Inventory</div>
                                        <div className={`text-sm font-black ${selectedMedForSub.quantity > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{selectedMedForSub.quantity} Units</div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="flex items-center justify-between px-2">
                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                        <Building2 size={14} /> Bio-Equivalent Brands
                                    </h4>
                                    {isFetchingSubs && <Loader2 size={16} className="animate-spin text-teal-500" />}
                                </div>

                                {alternatives.map((alt, i) => {
                                    // Check if we have this brand in stock
                                    const inStockMatch = stock.find(s => s.medicine_name.toLowerCase().includes(alt.brand.toLowerCase()));
                                    
                                    return (
                                        <div key={i} className="bg-white border border-slate-200 rounded-[2.5rem] p-6 shadow-sm group hover:border-teal-200 transition-all animate-in fade-in slide-in-from-bottom-2">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100">
                                                        <Pill size={22} />
                                                    </div>
                                                    <div>
                                                        <div className="font-black text-slate-900 text-base">{alt.brand}</div>
                                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{alt.manufacturer}</div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {[...Array(5)].map((_, starI) => (
                                                        <Star key={starI} size={10} fill={starI < alt.efficacy_rating ? '#f59e0b' : 'none'} className={starI < alt.efficacy_rating ? 'text-amber-500' : 'text-slate-200'} />
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                                <div className="flex flex-col">
                                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Market Pricing</span>
                                                    <span className="text-xs font-bold text-slate-700">{alt.typical_price_range}</span>
                                                </div>
                                                {inStockMatch ? (
                                                    <button 
                                                        onClick={() => { addToCart(inStockMatch); setSelectedMedForSub(null); }}
                                                        className="px-6 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/20 hover:bg-emerald-500 transition-all flex items-center gap-2"
                                                    >
                                                        <CheckCircle2 size={14} /> Available: Sell Now
                                                    </button>
                                                ) : (
                                                    <div className="px-6 py-2 bg-slate-100 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-200">
                                                        Not in Registry
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {!isFetchingSubs && alternatives.length === 0 && (
                                    <div className="text-center py-20">
                                        <ShieldAlert size={48} className="mx-auto text-slate-200 mb-4" strokeWidth={1} />
                                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Scanning Molecular Database...</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-8 bg-white border-t border-slate-100 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                <Info size={12} className="text-teal-500" /> Professional Grade Mapping
                            </div>
                            <span className="text-[9px] font-bold text-slate-400">MediZen Terminal Intelligence v4.0</span>
                        </div>
                    </div>
                </div>
            )}

            <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-2xl border-b border-white/5 px-8 py-6 flex items-center justify-between pt-24">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-3 bg-white/5 border border-white/10 rounded-2xl text-slate-400 hover:text-white transition-all"><ArrowLeft size={22} /></button>
                    <div>
                        <h1 className="text-2xl font-black text-white tracking-tighter leading-none">Pharmacy <span className="text-teal-400">Terminal</span></h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mt-1 flex items-center gap-2">
                           <Clock size={12} className="text-teal-500" /> FEFO PROTOCOL: EXPIRY-PRIORITY DISPATCH
                        </p>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col lg:flex-row gap-8 p-8 max-w-[1800px] mx-auto w-full">
                <div className="flex-1 flex flex-col gap-6">
                    <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <input type="text" value={customer.name} onChange={e => setCustomer({...customer, name: e.target.value})} className="w-full px-5 py-4 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-bold" placeholder="Patient Name *" />
                            <input type="email" value={customer.email} onChange={e => setCustomer({...customer, email: e.target.value})} className="w-full px-5 py-4 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-bold" placeholder="Email (Receipt)" />
                            <input type="tel" value={customer.phone} onChange={e => setCustomer({...customer, phone: e.target.value})} className="w-full px-5 py-4 bg-slate-900/50 border border-white/10 rounded-2xl text-white font-bold" placeholder="Phone Number *" />
                        </div>
                    </div>

                    <div className="relative group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                        <input type="text" placeholder="Search registry... (Medicines expiring soon are listed first)" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-14 pr-6 py-6 bg-white/5 border border-white/10 rounded-[2.5rem] text-white font-bold outline-none focus:bg-white/10 focus:border-teal-500/30" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[calc(100vh-500px)] overflow-y-auto no-scrollbar pr-2">
                        {filteredStock.map((item, index) => {
                            const isSoonToExpire = item.expiry_date ? new Date(item.expiry_date).getTime() < (Date.now() + 90 * 24 * 60 * 60 * 1000) : false;
                            return (
                                <div key={item.id} className="relative group">
                                    <button 
                                        disabled={item.quantity <= 0} 
                                        onClick={() => addToCart(item)} 
                                        className={`w-full flex items-center gap-5 p-6 rounded-[2rem] border transition-all text-left ${item.quantity <= 0 ? 'bg-slate-950/30 border-white/5 opacity-50' : 'bg-white/5 border-white/5 hover:bg-white/10'} ${index === 0 && searchQuery === '' ? 'ring-2 ring-teal-500/50 bg-teal-500/5' : ''}`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center border border-white/5 ${isSoonToExpire ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-900 text-teal-400'}`}><Package size={20} /></div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h4 className="text-base font-bold text-white leading-none">{item.medicine_name}</h4>
                                                    <div className="text-[9px] font-black uppercase text-slate-500 mt-1">Batch: {item.batch_no}</div>
                                                </div>
                                                <span className="text-teal-400 font-mono font-bold text-sm">₹{item.final_price}</span>
                                            </div>
                                            <div className="flex justify-between items-end mt-2">
                                                <div className={`text-[9px] font-black uppercase tracking-widest ${item.quantity <= 30 ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`}>
                                                    {item.quantity} UNITS LEFT
                                                </div>
                                                <div className={`text-[9px] font-black uppercase tracking-widest ${isSoonToExpire ? 'text-rose-400 font-black' : 'text-slate-600'}`}>
                                                    EXP: {item.expiry_date || 'N/A'} {isSoonToExpire ? '(SELL FIRST)' : ''}
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                    
                                    {/* Substitution Button */}
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleOpenSubMatrix(item); }}
                                        className="absolute top-4 right-4 p-2 bg-indigo-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:scale-110 active:scale-95 z-10"
                                        title="Molecular Alternatives"
                                    >
                                        <Dna size={14} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="w-full lg:w-[480px] shrink-0">
                    <div className="bg-slate-950 border border-white/10 rounded-[3.5rem] p-10 flex flex-col h-full shadow-2xl overflow-hidden relative">
                        {isProcessing && (
                            <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-8">
                                <Loader2 className="text-teal-500 animate-spin mb-6" size={48} />
                                <h4 className="text-xl font-bold text-white">{mailStatus === 'sending' ? 'Logging Transaction...' : 'Syncing History...'}</h4>
                            </div>
                        )}
                        <div className="flex items-center gap-3 mb-10"><ReceiptText className="text-teal-400" /><h3 className="text-2xl font-black text-white tracking-tighter">Bill Summary</h3></div>
                        <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar mb-8">
                            {cart.length > 0 ? cart.map((item) => (
                                <div key={item.medicine.id} className="bg-white/5 rounded-2xl p-5 border border-white/5 relative group animate-in slide-in-from-right-4">
                                    <div className="flex justify-between items-start">
                                        <div><div className="font-bold text-white text-sm">{item.medicine.medicine_name}</div><div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">₹{item.medicine.final_price} / unit</div></div>
                                        <button onClick={() => setCart(cart.filter(c=>c.medicine.id!==item.medicine.id))} className="text-slate-600 hover:text-rose-400 transition-opacity p-1"><X size={14} /></button>
                                    </div>
                                    <div className="flex items-center justify-between mt-4">
                                        <div className="bg-black/40 px-3 py-1.5 rounded-xl border border-white/5 font-black text-teal-400 text-xs">x{item.qty} Qty</div>
                                        <div className="text-base font-black font-mono text-white">₹{(item.medicine.final_price * item.qty).toFixed(2)}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-800"><ShoppingCart size={48} strokeWidth={1} /><p className="text-[10px] font-black uppercase mt-4 tracking-[0.3em] text-slate-600">Basket Empty</p></div>
                            )}
                        </div>
                        <div className="border-t border-white/10 pt-8 space-y-6">
                            <div className="flex justify-between items-end">
                                <div><div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Final Credits</div><div className="text-sm font-bold text-slate-400 uppercase tracking-widest">Total Charge</div></div>
                                <div className="text-4xl font-black text-white tracking-tighter font-mono">₹{cartTotal.toFixed(2)}</div>
                            </div>
                            <button disabled={cart.length === 0 || isProcessing} onClick={handleCheckout} className={`w-full py-7 rounded-[2.5rem] font-black text-lg uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center gap-4 ${cart.length === 0 ? 'bg-slate-800 text-slate-500' : 'bg-teal-600 text-white hover:bg-teal-500 ring-8 ring-teal-500/5'}`}>
                                {isProcessing ? <Loader2 className="animate-spin" size={24} /> : <Send size={24} />}
                                {isProcessing ? 'Syncing...' : 'Finalize & Send'}
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {showSuccess && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-3xl animate-in fade-in duration-500 p-6">
                    <div className="max-w-md w-full flex flex-col items-center text-center animate-in zoom-in duration-700">
                        <div className="w-28 h-28 bg-teal-500 rounded-full flex items-center justify-center text-slate-900 shadow-[0_0_60px_rgba(20,184,166,0.5)] mb-8"><MailCheck size={56} strokeWidth={3} /></div>
                        <h3 className="text-4xl font-black text-white tracking-tighter mb-4">Registry Saved</h3>
                        <p className="text-slate-400 font-bold leading-relaxed mb-6">Record <span className="text-teal-400">{lastSaleId}</span> confirmed.</p>
                        <div className="grid grid-cols-1 gap-4 w-full">
                            <button onClick={() => { setShowSuccess(false); }} className="px-6 py-5 bg-teal-600 text-white font-black rounded-2xl hover:bg-teal-500 transition-all uppercase tracking-widest text-[11px] flex items-center justify-center gap-3">
                                <Plus size={18} /> New Entry
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
