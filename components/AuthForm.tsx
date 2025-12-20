
import React, { useState, useEffect } from 'react';
import { 
    Mail, 
    Lock, 
    User as UserIcon, 
    ArrowRight, 
    ShieldCheck, 
    Eye, 
    EyeOff, 
    AlertTriangle, 
    Loader2, 
    Store, 
    Stethoscope, 
    Key,
    Inbox,
    Copy,
    Check,
    RefreshCw
} from 'lucide-react';
import { ViewState, UserRole } from '../types';
import { supabase } from '../services/supabase';

interface AuthFormProps {
  view: ViewState;
  onSuccess: (name: string, role: 'user' | 'medowner', token?: string) => void;
  onSwitchMode: (view: ViewState) => void;
  voiceInput?: { text: string, timestamp: number } | null;
}

export const AuthForm: React.FC<AuthFormProps> = ({ view, onSuccess, onSwitchMode, voiceInput }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginToken, setLoginToken] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.USER);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [verificationPending, setVerificationPending] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isLogin = view === ViewState.LOGIN;

  const generateMedicalToken = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let token = 'MED-';
    for (let i = 0; i < 8; i++) {
        token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  };

  const copyKey = () => {
    if (generatedKey) {
        navigator.clipboard.writeText(generatedKey);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }
  };

  const resendVerification = async () => {
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
        const { error } = await supabase.auth.resend({
            type: 'signup',
            email: email,
            options: { emailRedirectTo: window.location.origin }
        });
        if (error) throw error;
        setSuccessMsg("Verification email re-sent. Check your spam folder.");
    } catch (e: any) {
        setErrorMsg(e.message || "Failed to resend email.");
    } finally {
        setIsLoading(false);
    }
  };

  const submitAuth = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!email || !password) {
        setErrorMsg("All credentials are required.");
        return;
    }

    setIsLoading(true);

    try {
        if (isLogin) {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            
            if (error) {
                setErrorMsg(error.message);
                setIsLoading(false);
                return;
            }

            if (data.user) {
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', data.user.id)
                    .single();

                if (profileError || !profile) {
                    setErrorMsg("Account profile not found. Please verify your email first.");
                    await supabase.auth.signOut();
                    setIsLoading(false);
                    return;
                }

                if (profile.role !== role) {
                    setErrorMsg(`Access denied. Terminal locked to ${role.toUpperCase()} roles.`);
                    await supabase.auth.signOut();
                    setIsLoading(false);
                    return;
                }

                if (role === UserRole.MEDOWNER && profile.medical_token !== loginToken) {
                    setErrorMsg("Security Violation: Invalid Medical Key.");
                    await supabase.auth.signOut();
                    setIsLoading(false);
                    return;
                }

                onSuccess(profile.full_name || 'User', role, profile.medical_token);
            }
        } else {
            if (!name) {
                setErrorMsg("Legal name required.");
                setIsLoading(false);
                return;
            }
            
            const newKey = role === UserRole.MEDOWNER ? generateMedicalToken() : null;
            setGeneratedKey(newKey);
            
            const { data, error: authError } = await supabase.auth.signUp({
                email,
                password,
                options: { 
                    emailRedirectTo: window.location.origin,
                    data: { 
                        full_name: name, 
                        role: role,
                        medical_token: newKey 
                    } 
                }
            });

            if (authError) {
                setErrorMsg(authError.message);
                setIsLoading(false);
                return;
            }

            if (data.user) {
                setVerificationPending(true);
            }
        }
    } catch (e: any) {
        setErrorMsg("The medical gateway is non-responsive. Please retry.");
    } finally {
        setIsLoading(false);
    }
  };

  if (verificationPending) {
    return (
        <div className="w-full flex flex-col items-center justify-center bg-white rounded-[3rem] shadow-2xl p-12 min-h-[500px] text-center animate-in zoom-in border border-slate-100">
            <div className="w-20 h-20 bg-teal-50 text-teal-500 rounded-full flex items-center justify-center mb-6 shadow-inner border border-teal-100">
                <Inbox size={40} className="animate-bounce" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tighter">Verify Your Credentials</h2>
            <p className="text-slate-500 max-w-sm mb-4 leading-relaxed font-medium">
                A verification link was dispatched to <br/>
                <span className="text-slate-900 font-bold">{email}</span>.
            </p>

            {successMsg && <div className="text-xs font-bold text-green-600 mb-4 bg-green-50 px-4 py-2 rounded-full border border-green-100">{successMsg}</div>}
            {errorMsg && <div className="text-xs font-bold text-rose-600 mb-4 bg-rose-50 px-4 py-2 rounded-full border border-rose-100">{errorMsg}</div>}

            <div className="flex flex-col gap-3 mb-8">
                <button 
                    onClick={resendVerification}
                    disabled={isLoading}
                    className="flex items-center justify-center gap-2 text-xs font-black text-teal-600 hover:text-teal-700 transition-all uppercase tracking-widest disabled:opacity-50"
                >
                    {isLoading ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    Resend Email
                </button>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Check your spam or junk folder.</p>
            </div>

            {generatedKey && (
                <div className="w-full max-w-sm bg-slate-50 border-2 border-dashed border-teal-200 rounded-3xl p-8 mb-8 relative group">
                    <div className="text-[10px] font-black text-teal-600 uppercase mb-2 tracking-[0.2em]">Private Pharmacy Key</div>
                    <div className="text-3xl font-mono font-black text-slate-800 tracking-tighter mb-4">{generatedKey}</div>
                    <button 
                        onClick={copyKey}
                        className="flex items-center gap-2 mx-auto px-4 py-2 bg-white border border-slate-200 rounded-full text-[10px] font-black text-slate-500 hover:text-teal-600 transition-all shadow-sm"
                    >
                        {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                        {copied ? 'COPIED' : 'COPY KEY'}
                    </button>
                </div>
            )}

            <button onClick={() => onSwitchMode(ViewState.LOGIN)} className="px-10 py-4 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">
                Continue to Login
            </button>
        </div>
    );
  }

  return (
    <div className="w-full flex flex-col md:flex-row bg-white rounded-[3rem] shadow-2xl overflow-hidden min-h-[700px] animate-in fade-in duration-1000 border border-slate-100">
      <div className="w-full md:w-5/12 bg-slate-900 relative p-10 text-white flex flex-col justify-between overflow-hidden">
         <div className="absolute inset-0 opacity-40">
            <img src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80" className="w-full h-full object-cover" alt="medical" />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900/40 to-teal-900/80" />
         </div>
         <div className="relative z-10">
            <h2 className="text-4xl lg:text-5xl font-black leading-tight mb-4 tracking-tighter">MediZen <br/>Terminal</h2>
            <p className="text-slate-300 text-sm leading-relaxed max-w-xs opacity-90 font-medium">Gateway to professional clinical diagnostics, pharmacy inventory, and medical intelligence.</p>
         </div>
         <div className="relative z-10 flex items-center gap-2">
            <ShieldCheck className="text-teal-400" size={18} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Biometric Verification Protocol</span>
         </div>
      </div>

      <div className="w-full md:w-7/12 p-10 md:p-14 lg:p-16 flex flex-col justify-center bg-white">
        <div className="max-w-md mx-auto w-full">
          <div className="flex items-center justify-between mb-10">
             <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{isLogin ? 'Sign In' : 'Sign Up'}</h3>
             <div className="bg-slate-50 p-1.5 rounded-2xl flex border border-slate-100">
                <button onClick={() => { setErrorMsg(''); setSuccessMsg(''); onSwitchMode(ViewState.LOGIN); }} className={`px-6 py-2.5 text-[10px] font-black rounded-xl transition-all ${isLogin ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>LOGIN</button>
                <button onClick={() => { setErrorMsg(''); setSuccessMsg(''); onSwitchMode(ViewState.REGISTER); }} className={`px-6 py-2.5 text-[10px] font-black rounded-xl transition-all ${!isLogin ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>JOIN</button>
             </div>
          </div>

          <div className="mb-8">
            <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setRole(UserRole.USER)} className={`flex flex-col items-center justify-center gap-3 p-6 rounded-3xl border-2 transition-all ${role === UserRole.USER ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-lg' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}>
                    <Stethoscope size={24} /> <span className="text-[10px] font-black uppercase tracking-wider">Clinical</span>
                </button>
                <button onClick={() => setRole(UserRole.MEDOWNER)} className={`flex flex-col items-center justify-center gap-3 p-6 rounded-3xl border-2 transition-all ${role === UserRole.MEDOWNER ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-lg' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}>
                    <Store size={24} /> <span className="text-[10px] font-black uppercase tracking-wider">Pharmacy</span>
                </button>
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); submitAuth(); }} className="space-y-5">
                {!isLogin && (
                    <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Legal Full Name</label>
                        <div className="relative">
                            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 outline-none text-sm font-bold transition-all shadow-sm" placeholder="Dr. John Doe" />
                        </div>
                    </div>
                )}
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-11 pr-4 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 outline-none text-sm font-bold transition-all shadow-sm" placeholder="med@zen-clinical.com" />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Master Password</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-11 pr-11 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 outline-none text-sm font-bold transition-all shadow-sm" placeholder="••••••••" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>

                {isLogin && role === UserRole.MEDOWNER && (
                    <div className="space-y-1 animate-in slide-in-from-top-2">
                        <label className="text-[10px] font-black text-rose-600 uppercase tracking-widest ml-1 flex items-center gap-1.5">
                           <Key size={12} /> Pharmacy Key Token
                        </label>
                        <div className="relative">
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-300" size={18} />
                            <input type="text" value={loginToken} onChange={(e) => setLoginToken(e.target.value.toUpperCase())} className="w-full pl-11 pr-4 py-4 rounded-2xl bg-rose-50/20 border border-rose-100 focus:bg-white focus:border-rose-500 outline-none text-sm font-mono font-black shadow-sm" placeholder="MED-XXXXXXXX" />
                        </div>
                    </div>
                )}

                {errorMsg && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-700 flex items-start gap-3 animate-in shake duration-300">
                        <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-500" />
                        <div className="text-[11px] font-bold uppercase">{errorMsg}</div>
                    </div>
                )}

                <button type="submit" disabled={isLoading} className={`w-full text-white font-black py-5 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 mt-6 ${role === UserRole.MEDOWNER ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-900 hover:bg-slate-800'}`}>
                    {isLoading ? <Loader2 size={22} className="animate-spin" /> : (isLogin ? 'Establish Session' : 'Create Credentials')}
                    {!isLoading && <ArrowRight size={22} />}
                </button>
            </form>
        </div>
      </div>
    </div>
  );
};
