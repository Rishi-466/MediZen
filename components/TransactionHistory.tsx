
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';
import * as XLSX from 'xlsx';
import { 
  ArrowLeft, 
  Search, 
  History, 
  TrendingUp, 
  Download, 
  User, 
  ReceiptText,
  Loader2,
  Package,
  Calendar,
  Wallet,
  FileUp,
  FileSpreadsheet,
  FileJson,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock
} from 'lucide-react';
import { SaleRecord } from '../types';

interface TransactionHistoryProps {
    onBack: () => void;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ onBack }) => {
    const [history, setHistory] = useState<SaleRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isImporting, setIsImporting] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [ownerToken, setOwnerToken] = useState<string | null>(null);
    const [importStatus, setImportStatus] = useState<string>('');

    const fetchHistory = async () => {
        setIsLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data: profile } = await supabase.from('profiles').select('medical_token').eq('id', user.id).single();
            const token = profile?.medical_token || user.id;
            setOwnerToken(token);

            const { data, error } = await supabase
                .from('sales_history')
                .select('*')
                .eq('owner_token', token)
                .order('sale_date', { ascending: false });

            if (data) setHistory(data);
        } catch (e: any) {
            console.error(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const formatDate = (dateStr: string) => {
        const date = dateStr ? new Date(dateStr) : new Date();
        const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayMonth = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return { weekday, dayMonth };
    };

    const processImportedSales = async (data: any[]) => {
        if (!ownerToken) return;
        setIsImporting(true);
        setImportStatus('Validating Transaction Data...');

        try {
            const sanitizedSales = data.map(item => {
                const qty = parseInt(item.quantity_sold || item.Quantity || item.qty || 1);
                const unitPrice = parseFloat(item.unit_price || item.Price || item.Rate || 0);
                const disc = parseFloat(item.discount_percent || item.Discount || 0);
                const calcFinal = parseFloat((unitPrice * qty * (1 - disc / 100)).toFixed(2));
                
                return {
                    sale_id: item.sale_id || `SL-IMP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
                    medicine_name: item.medicine_name || item.Medicine || "Imported Drug",
                    batch_no: item.batch_no || item.Batch || "N/A",
                    quantity_sold: qty,
                    unit_price: unitPrice,
                    discount_percent: disc,
                    final_price: parseFloat(item.final_price || calcFinal),
                    sale_date: item.sale_date || item.Date || new Date().toISOString(),
                    payment_mode: item.payment_mode || item.Payment || "Unknown",
                    customer_type: item.customer_type || item.Type || "Walk-in",
                    customer_name: item.customer_name || item.Customer || "Guest",
                    customer_email: item.customer_email || item.Email || "",
                    customer_phone: item.customer_phone || item.Phone || "",
                    owner_token: ownerToken
                };
            });

            const { error } = await supabase.from('sales_history').insert(sanitizedSales);
            if (error) throw error;
            
            setImportStatus('Success! Ledger Updated.');
            await fetchHistory();
            setTimeout(() => {
                setImportStatus('');
                setShowImportModal(false);
            }, 1500);
        } catch (err: any) {
            alert(`Import Failed: ${err.message}`);
            setImportStatus('');
        } finally {
            setIsImporting(false);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'xlsx' | 'json') => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                if (type === 'xlsx') {
                    const data = new Uint8Array(event.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
                    processImportedSales(jsonData);
                } else {
                    const jsonData = JSON.parse(event.target?.result as string);
                    processImportedSales(Array.isArray(jsonData) ? jsonData : [jsonData]);
                }
            } catch (err) {
                alert("File corruption or invalid format detected.");
            }
        };

        if (type === 'xlsx') reader.readAsArrayBuffer(file);
        else reader.readAsText(file);
        e.target.value = '';
    };

    const handleExport = () => {
        if (history.length === 0) return;
        const worksheet = XLSX.utils.json_to_sheet(history);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "SalesHistory");
        XLSX.writeFile(workbook, `MediZen_Sales_Export_${new Date().toISOString().slice(0,10)}.xlsx`);
    };

    const filteredHistory = history.filter(h => 
        h.medicine_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.sale_id?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalRevenue = useMemo(() => history.reduce((sum, h) => sum + h.final_price, 0), [history]);

    return (
        <div className="bg-slate-50 flex flex-col relative w-full h-auto">
            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 px-8 py-6 flex items-center justify-between pt-20 shadow-sm">
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 hover:bg-slate-100 transition-all shadow-sm">
                        <ArrowLeft size={22} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tighter leading-none">Pharma <span className="text-teal-600">History Ledger</span></h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mt-2 flex items-center gap-2">
                            <History size={12} /> Full Clinical Audit Log
                        </p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-4">
                        <div className="text-right">
                            <div className="text-[9px] font-black text-teal-400 uppercase tracking-widest leading-none">Gross Revenue</div>
                            <div className="text-lg font-black font-mono">₹{totalRevenue.toLocaleString()}</div>
                        </div>
                        <TrendingUp size={24} className="text-teal-400" />
                    </div>
                </div>
            </header>

            <main className="p-8 max-w-[1600px] mx-auto w-full space-y-8 pb-32">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-grow">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search by ID, Patient or Medicine..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-11 pr-6 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold shadow-sm outline-none focus:border-teal-500"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setShowImportModal(true)}
                            className="px-6 py-4 bg-teal-600 text-white rounded-2xl text-sm font-black uppercase tracking-widest hover:bg-teal-700 transition-all flex items-center gap-2 shadow-lg shadow-teal-500/20"
                        >
                            <FileUp size={18} /> Import Dataset
                        </button>
                        <button 
                            onClick={handleExport}
                            className="px-6 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-500 hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-all"
                        >
                            <Download size={18} /> Export Data
                        </button>
                    </div>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden">
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse min-w-[1200px]">
                            <thead className="bg-slate-50/50 border-b border-slate-100">
                                <tr>
                                    <th className="px-10 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Registry Timestamp</th>
                                    <th className="px-8 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Patient / Client</th>
                                    <th className="px-8 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product Batch</th>
                                    <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Qty x Rate</th>
                                    <th className="px-6 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Transaction Meta</th>
                                    <th className="px-10 py-7 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Final Credit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="py-40 text-center">
                                            <div className="flex flex-col items-center gap-5">
                                                <Loader2 className="animate-spin text-teal-500" size={48} />
                                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Compiling Clinical Records...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredHistory.length > 0 ? (
                                    filteredHistory.map((report) => {
                                        const dateInfo = formatDate(report.sale_date);
                                        return (
                                            <tr key={report.id} className="hover:bg-slate-50/50 transition-colors group">
                                                <td className="px-10 py-7">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 rounded-2xl bg-slate-900 flex flex-col items-center justify-center text-white shadow-lg border border-white/5">
                                                            <span className="text-[10px] font-black uppercase text-teal-400 leading-none mb-1">{dateInfo.weekday}</span>
                                                            <span className="text-xs font-black leading-none">{dateInfo.dayMonth.split(' ')[1]}</span>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-black text-slate-800 uppercase tracking-wider">{dateInfo.dayMonth}</div>
                                                            <div className="text-[10px] text-slate-400 font-mono mt-1 flex items-center gap-1">
                                                                <Clock size={10} /> {new Date(report.sale_date || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-7">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-100">
                                                            <User size={18} />
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-900 text-sm mb-1">{report.customer_name}</div>
                                                            <div className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{report.sale_id}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-7">
                                                    <div className="flex items-center gap-3">
                                                        <Package size={16} className="text-teal-500" />
                                                        <div>
                                                            <div className="font-bold text-slate-800 text-sm">{report.medicine_name}</div>
                                                            <div className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">{report.batch_no}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-7 text-center">
                                                    <div className="font-black text-slate-900 text-base">
                                                        {report.quantity_sold} <span className="text-[9px] text-slate-400 font-bold">UNITS</span>
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-mono font-bold">@ ₹{report.unit_price}</div>
                                                </td>
                                                <td className="px-6 py-7 text-center">
                                                    <div className="flex flex-col items-center gap-1.5">
                                                        <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[9px] font-black uppercase rounded-lg border border-blue-100 shadow-sm">
                                                            {report.payment_mode}
                                                        </span>
                                                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{report.customer_type}</span>
                                                    </div>
                                                </td>
                                                <td className="px-10 py-7 text-right">
                                                    <div className="text-xl font-black font-mono text-teal-700">₹{report.final_price.toLocaleString()}</div>
                                                    {report.discount_percent > 0 && (
                                                        <div className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">-{report.discount_percent}% SAVED</div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="py-40 text-center">
                                            <div className="flex flex-col items-center gap-6 text-slate-300">
                                                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100 shadow-inner">
                                                    <History size={40} strokeWidth={1} />
                                                </div>
                                                <p className="text-sm font-black uppercase tracking-[0.3em]">No Records Found</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* IMPORT MODAL */}
            {showImportModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-xl p-4 animate-in fade-in duration-200">
                    <div className="bg-white w-full max-w-3xl rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-white/20">
                        <div className="bg-slate-900 p-10 text-white relative">
                            <button onClick={() => setShowImportModal(false)} className="absolute top-8 right-8 p-3 text-slate-500 hover:text-white hover:bg-white/10 rounded-full transition-all">
                                <X size={24} />
                            </button>
                            <h3 className="text-3xl font-black tracking-tighter leading-none mb-2">Import Sales Dataset</h3>
                            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.4em] mt-3">
                                Transaction Sync Protocol v4.0
                            </p>
                        </div>

                        <div className="p-10 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <label className="p-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] flex flex-col items-center text-center group hover:bg-teal-50 hover:border-teal-500 transition-all cursor-pointer relative shadow-inner">
                                    <input 
                                        type="file" 
                                        accept=".csv,.xlsx,.xls" 
                                        onChange={(e) => handleFileUpload(e, 'xlsx')} 
                                        className="absolute inset-0 opacity-0 cursor-pointer" 
                                    />
                                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 group-hover:text-teal-600 shadow-sm mb-4 transition-all group-hover:scale-110">
                                        <FileSpreadsheet size={32} />
                                    </div>
                                    <div className="text-sm font-black text-slate-700 uppercase tracking-widest">CSV / Spreadsheet</div>
                                    <div className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">.CSV or .XLSX</div>
                                </label>

                                <label className="p-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2.5rem] flex flex-col items-center text-center group hover:bg-blue-50 hover:border-blue-500 transition-all cursor-pointer relative shadow-inner">
                                    <input 
                                        type="file" 
                                        accept=".json" 
                                        onChange={(e) => handleFileUpload(e, 'json')} 
                                        className="absolute inset-0 opacity-0 cursor-pointer" 
                                    />
                                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 group-hover:text-blue-600 shadow-sm mb-4 transition-all group-hover:scale-110">
                                        <FileJson size={32} />
                                    </div>
                                    <div className="text-sm font-black text-slate-700 uppercase tracking-widest">JSON Objects</div>
                                    <div className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-widest">Direct Data Feed</div>
                                </label>
                            </div>

                            {importStatus && (
                                <div className="p-6 bg-teal-50 border border-teal-100 rounded-2xl flex items-center gap-4 animate-pulse">
                                    <Loader2 className="text-teal-500 animate-spin" size={24} />
                                    <div className="text-sm font-black text-teal-800 uppercase tracking-widest">{importStatus}</div>
                                </div>
                            )}

                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                    <AlertCircle size={14} /> Expected Dataset Map
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        'sale_id', 'medicine_name', 'batch_no', 'quantity_sold', 
                                        'unit_price', 'discount_percent', 'final_price', 'sale_date', 
                                        'payment_mode', 'customer_type', 'customer_name'
                                    ].map(col => (
                                        <span key={col} className="px-2 py-1 bg-white border border-slate-200 rounded text-[9px] font-mono text-slate-500 font-bold">
                                            {col}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
