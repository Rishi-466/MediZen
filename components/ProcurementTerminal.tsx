
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { 
  ArrowLeft, 
  Truck, 
  Package, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Loader2,
  FileText,
  ShieldCheck,
  Send,
  History,
  TrendingUp,
  CreditCard,
  Building2,
  ShieldX,
  XCircle,
  BellRing,
  ShieldAlert,
  AlertTriangle,
  X
} from 'lucide-react';
import { ReorderItem } from '../types';

interface ProcurementTerminalProps {
    onBack: () => void;
    reorderCart: Partial<ReorderItem>[];
    onClearCart: () => void;
    onRemoveFromCart: (name: string) => void;
    onUpdateQty: (name: string, newQty: number) => void;
}

export const ProcurementTerminal: React.FC<ProcurementTerminalProps> = ({ onBack, reorderCart, onClearCart, onRemoveFromCart, onUpdateQty }) => {
    const [history, setHistory] = useState<ReorderItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
    const [showSuccessNotice, setShowSuccessNotice] = useState(false);
    
    // Cancellation Interface State
    const [orderToCancel, setOrderToCancel] = useState<ReorderItem | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    const cartTotal = useMemo(() => reorderCart.reduce((sum, item) => sum + (item.total_estimate || 0), 0), [reorderCart]);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
            const token = profile?.medical_token || user.id;

            const { data } = await supabase
                .from('reorder_ledger')
                .select('*')
                .eq('owner_token', token)
                .order('created_at', { ascending: false });
            
            if (data) setHistory(data);
        } catch (e) {
            console.error("Ledger Fetch Error:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const handleConfirmOrder = async () => {
        if (reorderCart.length === 0) return;
        setIsProcessing(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
            const token = profile?.medical_token || user.id;

            const orderRef = 'PO-' + Math.random().toString(36).slice(2, 7).toUpperCase();

            const orders = reorderCart.map(item => ({
                ...item,
                owner_token: token,
                status: 'ORDERED',
                is_placed: true,
                order_reference: orderRef
            }));

            const { error } = await supabase.from('reorder_ledger').insert(orders);
            if (error) throw error;

            onClearCart();
            setShowSuccessNotice(true);
            setTimeout(() => setShowSuccessNotice(false), 5000);
            setActiveTab('history');
            await fetchHistory();
        } catch (err: any) {
            alert("Order Protocol Failed: " + err.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const executeCancellation = async () => {
        if (!orderToCancel || !orderToCancel.id) return;
        
        setIsCancelling(true);
        try {
            const { error } = await supabase
                .from('reorder_ledger')
                .update({ status: 'CANCELLED', is_placed: false })
                .eq('id', orderToCancel.id);
            
            if (error) throw error;
            
            // Update local state for immediate feedback
            setHistory(prev => prev.map(h => h.id === orderToCancel.id ? { ...h, status: 'CANCELLED' } : h));
            setOrderToCancel(null);
        } catch (err: any) {
            alert("Revocation Failed: " + err.message);
        } finally {
            setIsCancelling(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col relative">
            
            {/* CANCELLATION INTERFACE (MODAL) */}
            {orderToCancel && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-950/90 backdrop-blur-2xl animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border border-white/10 animate-in zoom-in duration-300">
                        <div className="bg-rose-600 p-10 text-white relative">
                            <button 
                                onClick={() => setOrderToCancel(null)} 
                                className="absolute top-8 right-8 p-2 hover:bg-white/10 rounded-full transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-md border border-white/20">
                                <ShieldAlert size={32} />
                            </div>
                            <h3 className="text-3xl font-black tracking-tighter leading-none mb-2">Revocation Protocol</h3>
                            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-rose-200">Security Clearance Required</p>
                        </div>
                        
                        <div className="p-10 space-y-8">
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Target Order Specification</div>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold text-slate-500">Order ID:</span>
                                        <span className="text-xs font-black text-slate-900 font-mono">{(orderToCancel as any).order_reference || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold text-slate-500">Product:</span>
                                        <span className="text-xs font-black text-slate-900">{orderToCancel.medicine_name}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold text-slate-500">Liquidity:</span>
                                        <span className="text-sm font-black text-rose-600 font-mono">₹{orderToCancel.total_estimate.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                                <AlertTriangle size={20} className="text-amber-500 shrink-0 mt-0.5" />
                                <p className="text-[10px] font-bold text-amber-800 leading-relaxed uppercase tracking-wider">
                                    By confirming revocation, this purchase request will be terminated in the global ledger. This action is recorded in the clinical audit history.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4 pt-4">
                                <button 
                                    onClick={() => setOrderToCancel(null)}
                                    className="py-5 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 transition-all uppercase tracking-widest text-[10px]"
                                >
                                    Abort
                                </button>
                                <button 
                                    onClick={executeCancellation}
                                    disabled={isCancelling}
                                    className="py-5 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-500 shadow-xl shadow-rose-900/20 transition-all uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
                                >
                                    {isCancelling ? <Loader2 size={16} className="animate-spin" /> : <ShieldX size={16} />}
                                    Confirm Revocation
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* SUCCESS NOTIFICATION TOAST */}
            {showSuccessNotice && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-10 py-5 rounded-[2rem] shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-10 duration-500 ring-8 ring-emerald-500/10 border border-emerald-400">
                    <BellRing className="animate-bounce" size={24} />
                    <div>
                        <div className="text-sm font-black uppercase tracking-widest leading-none mb-1">Procurement Confirmed</div>
                        <p className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest opacity-80">Database updated: is_placed = true.</p>
                    </div>
                    <button onClick={() => setShowSuccessNotice(false)} className="ml-4 p-1 hover:bg-white/10 rounded-full"><XCircle size={20} /></button>
                </div>
            )}

            <header className="sticky top-0 z-50 bg-white border-b border-slate-200 px-8 py-6 pt-24 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-500 hover:bg-slate-50 transition-all shadow-sm">
                        <ArrowLeft size={22} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tighter leading-none">Procurement <span className="text-blue-600">Terminal</span></h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mt-1 flex items-center gap-2">
                            <Truck size={12} /> B2B Supply Chain Gateway
                        </p>
                    </div>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                    <button onClick={() => setActiveTab('pending')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'pending' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}>Queue</button>
                    <button onClick={() => setActiveTab('history')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}>History</button>
                </div>
            </header>

            <main className="p-8 max-w-[1500px] mx-auto w-full flex flex-col lg:flex-row gap-10 pb-32">
                
                <div className="flex-1 space-y-6">
                    {activeTab === 'pending' ? (
                        <>
                            <div className="flex items-center justify-between px-4">
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Package size={16} /> Reorder Queue</h3>
                                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded">Validation Mode</span>
                            </div>

                            {reorderCart.length === 0 ? (
                                <div className="bg-white rounded-[3rem] border border-dashed border-slate-200 p-32 text-center">
                                    <Truck size={64} className="mx-auto text-slate-200 mb-6" strokeWidth={1} />
                                    <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-sm">Supply Queue Empty</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {reorderCart.map((item, i) => (
                                        <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between group animate-in slide-in-from-left duration-500">
                                            <div className="flex items-center gap-6">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${item.urgency === 'CRITICAL' ? 'bg-rose-50 text-rose-500 border-rose-100' : 'bg-blue-50 text-blue-500 border-blue-100'}`}>
                                                    <Package size={24} />
                                                </div>
                                                <div>
                                                    <h4 className="text-lg font-black text-slate-900 tracking-tight">{item.medicine_name}</h4>
                                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Rate: ₹{item.unit_price}</div>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-8">
                                                <div className="flex flex-col items-center gap-2">
                                                    <div className="text-[9px] font-black text-slate-400 uppercase">Demand Qty</div>
                                                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
                                                        <button onClick={() => onUpdateQty(item.medicine_name!, (item.requested_qty || 1) - 1)} className="p-1.5 hover:bg-white hover:text-blue-600 rounded-lg text-slate-400 transition-all"><Minus size={14} strokeWidth={3} /></button>
                                                        <div className="px-3 min-w-[50px] text-center"><span className="text-sm font-black text-slate-900 font-mono">{item.requested_qty}</span></div>
                                                        <button onClick={() => onUpdateQty(item.medicine_name!, (item.requested_qty || 1) + 1)} className="p-1.5 hover:bg-white hover:text-blue-600 rounded-lg text-slate-400 transition-all"><Plus size={14} strokeWidth={3} /></button>
                                                    </div>
                                                </div>
                                                <div className="text-right min-w-[120px]">
                                                    <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Est. Cost</div>
                                                    <div className="text-xl font-black text-blue-600 font-mono tracking-tighter">₹{item.total_estimate?.toFixed(2)}</div>
                                                </div>
                                                <button onClick={() => onRemoveFromCart(item.medicine_name!)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors bg-slate-50 rounded-xl"><Trash2 size={18} /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="w-full space-y-6">
                            <div className="flex items-center justify-between px-4">
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><History size={16} /> Procurement Ledger</h3>
                            </div>

                            <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-sm">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-slate-50/50 border-b border-slate-100">
                                        <tr>
                                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Registry Info</th>
                                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product / Demand</th>
                                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Liquidity</th>
                                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Protocol Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {loading ? (
                                            <tr><td colSpan={4} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" /></td></tr>
                                        ) : history.length === 0 ? (
                                            <tr><td colSpan={4} className="py-20 text-center text-slate-300 font-black uppercase tracking-widest">No order logs detected</td></tr>
                                        ) : history.map((item, i) => (
                                            <tr key={item.id || i} className="hover:bg-slate-50/50 transition-colors group">
                                                <td className="px-10 py-6">
                                                    <div className="text-xs font-bold text-slate-600">{new Date(item.created_at || '').toLocaleDateString()}</div>
                                                    <div className="text-[9px] font-black text-blue-500 uppercase mt-1 tracking-widest">REF: {(item as any).order_reference || 'PO-PROT'}</div>
                                                </td>
                                                <td className="px-10 py-6">
                                                    <div className="font-black text-slate-900 text-sm tracking-tight">{item.medicine_name}</div>
                                                    <div className="text-[9px] font-black text-slate-400 uppercase mt-1">{item.requested_qty} Units Ordered</div>
                                                </td>
                                                <td className="px-10 py-6 font-mono font-black text-blue-600">₹{item.total_estimate.toLocaleString()}</td>
                                                <td className="px-10 py-6 text-right">
                                                    {item.status === 'CANCELLED' ? (
                                                        <span className="px-4 py-1.5 bg-rose-50 text-rose-500 text-[9px] font-black uppercase tracking-widest rounded-lg border border-rose-100">REVOKED</span>
                                                    ) : item.status === 'RECEIVED' ? (
                                                        <span className="px-4 py-1.5 bg-teal-50 text-teal-600 text-[9px] font-black uppercase tracking-widest rounded-lg border border-teal-100">RESTOCKED</span>
                                                    ) : (
                                                        <div className="flex items-center justify-end gap-3">
                                                            <span className="px-4 py-1.5 bg-blue-50 text-blue-600 text-[9px] font-black uppercase tracking-widest rounded-lg border border-blue-100 animate-pulse">DISPATCHED</span>
                                                            <button 
                                                                onClick={() => setOrderToCancel(item)}
                                                                className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100 group/btn"
                                                                title="Cancel Order"
                                                            >
                                                                <ShieldX size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                <div className="w-full lg:w-[400px] shrink-0">
                    <div className="bg-slate-950 rounded-[3.5rem] p-10 text-white shadow-2xl sticky top-48 border border-white/5 overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-blue-600/10 blur-3xl pointer-events-none"></div>
                        <h3 className="text-2xl font-black tracking-tighter flex items-center gap-3 mb-10"><FileText className="text-blue-400" /> Purchase Order</h3>
                        
                        <div className="max-h-[300px] overflow-y-auto no-scrollbar mb-8 space-y-4 pr-2">
                            {reorderCart.length > 0 ? reorderCart.map((item, i) => (
                                <div key={i} className="bg-white/5 p-4 rounded-2xl border border-white/5 flex justify-between items-center group animate-in slide-in-from-right-2">
                                    <div>
                                        <div className="text-sm font-bold text-white truncate max-w-[150px]">{item.medicine_name}</div>
                                        <div className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Qty: {item.requested_qty}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs font-black text-blue-400 font-mono">₹{item.total_estimate?.toFixed(2)}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-10 opacity-30">
                                    <Clock size={32} className="mx-auto mb-2" />
                                    <p className="text-[10px] font-black uppercase tracking-widest">Queue Empty</p>
                                </div>
                            )}
                        </div>

                        <div className="space-y-6 mb-10 border-t border-white/10 pt-10">
                            <div className="flex justify-between items-end">
                                <div>
                                    <div className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] mb-1">Total Liquidity Required</div>
                                    <div className="text-4xl font-black text-white font-mono tracking-tighter">₹{cartTotal.toFixed(2)}</div>
                                </div>
                            </div>
                        </div>

                        <button 
                            onClick={handleConfirmOrder}
                            disabled={reorderCart.length === 0 || isProcessing}
                            className={`w-full py-6 rounded-[2rem] font-black uppercase tracking-[0.3em] text-xs shadow-xl transition-all flex items-center justify-center gap-3 ${reorderCart.length === 0 ? 'bg-slate-800 text-slate-500' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-blue-900/40 group'}`}
                        >
                            {isProcessing ? <Loader2 className="animate-spin" /> : <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />}
                            Finalize Rebook Order
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};
