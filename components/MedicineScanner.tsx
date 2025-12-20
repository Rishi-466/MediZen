
import React, { useState, useRef } from 'react';
import { analyzeMedicine } from '../services/geminiService';
import { MedicineAnalysis } from '../types';
import { 
  Camera, 
  Upload, 
  X, 
  ScanLine, 
  CheckCircle2, 
  AlertTriangle, 
  Activity, 
  Info,
  RefreshCcw,
  ArrowLeft,
  Video,
  PlayCircle,
  ExternalLink
} from 'lucide-react';

interface MedicineScannerProps {
  onBack: () => void;
}

export const MedicineScanner: React.FC<MedicineScannerProps> = ({ onBack }) => {
  const [image, setImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MedicineAnalysis | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraOpen(true);
      setResult(null);
      setImage(null);
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Unable to access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const captureImage = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const base64Data = canvas.toDataURL('image/jpeg').split(',')[1];
        setImage(base64Data);
        stopCamera();
        analyzeImage(base64Data);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setImage(base64String);
        setResult(null);
        analyzeImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64: string) => {
    setLoading(true);
    try {
      const data = await analyzeMedicine(base64);
      setResult(data);
    } catch (error) {
      console.error(error);
      alert("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    setImage(null);
    setResult(null);
    stopCamera();
  };

  React.useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="min-h-full bg-slate-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-2 rounded-full bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <ScanLine className="text-teal-500" /> Medicine Scanner
                    </h1>
                    <p className="text-slate-500 text-sm">Advanced OCR and drug identification</p>
                </div>
            </div>
            
            {(image || result) && !loading && (
                <button onClick={resetScanner} className="text-sm font-medium text-teal-600 hover:underline flex items-center gap-1">
                    <RefreshCcw size={14} /> New Scan
                </button>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left Col: Camera/Image Area */}
            <div className="flex flex-col gap-4">
                <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden relative aspect-[3/4] md:aspect-square flex flex-col items-center justify-center">
                    
                    {isCameraOpen ? (
                        <div className="relative w-full h-full bg-black">
                            <video 
                                ref={videoRef} 
                                autoPlay 
                                playsInline 
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute bottom-6 left-0 right-0 flex justify-center">
                                <button 
                                    onClick={captureImage} 
                                    className="w-16 h-16 rounded-full bg-white border-4 border-slate-200 shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
                                >
                                    <div className="w-12 h-12 rounded-full bg-teal-500"></div>
                                </button>
                            </div>
                            <button 
                                onClick={stopCamera} 
                                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    ) : image ? (
                        <div className="relative w-full h-full group">
                            <img 
                                src={`data:image/jpeg;base64,${image}`} 
                                alt="Captured Medicine" 
                                className="w-full h-full object-cover"
                            />
                            {loading && (
                                <div className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                                    <ScanLine size={48} className="animate-pulse mb-4 text-teal-400" />
                                    <p className="font-semibold text-lg">Scanning Label...</p>
                                    <p className="text-sm text-slate-300">Extracting text & analyzing structure</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center p-8 space-y-6">
                            <div className="w-20 h-20 bg-teal-50 rounded-full flex items-center justify-center mx-auto text-teal-500 mb-4">
                                <Camera size={32} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">Capture Medicine</h3>
                                <p className="text-slate-500 text-sm mt-2 max-w-xs mx-auto">
                                    Take a clear photo of the medicine box, bottle label, or blister pack.
                                </p>
                            </div>
                            
                            <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                                <button 
                                    onClick={startCamera}
                                    className="w-full py-3 px-4 bg-teal-600 text-white rounded-xl font-semibold shadow-lg shadow-teal-500/20 hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
                                >
                                    <Camera size={20} /> Open Camera
                                </button>
                                <div className="relative">
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={handleFileUpload}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                    <button className="w-full py-3 px-4 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                                        <Upload size={20} /> Upload Image
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Col: Results Area */}
            <div className="flex flex-col">
                {result ? (
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden h-full flex flex-col animate-in slide-in-from-right-8 duration-700">
                        <div className="bg-gradient-to-r from-teal-500 to-blue-600 p-6 text-white">
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="text-teal-100 text-sm font-semibold uppercase tracking-wider mb-1">{result.type}</div>
                                    <h2 className="text-3xl font-bold">{result.name}</h2>
                                </div>
                                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-md">
                                    <CheckCircle2 size={24} />
                                </div>
                            </div>
                        </div>

                        <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                            
                            {/* Uses */}
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">
                                    <Info size={16} className="text-blue-500" /> Usage
                                </h3>
                                <p className="text-slate-700 leading-relaxed bg-blue-50 p-4 rounded-xl border border-blue-100">
                                    {result.usage}
                                </p>
                            </div>

                            {/* Mechanism */}
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">
                                    <Activity size={16} className="text-teal-500" /> How it Works
                                </h3>
                                <p className="text-slate-600 leading-relaxed text-sm">
                                    {result.mechanism_of_action}
                                </p>
                            </div>

                            {/* Warnings */}
                            <div>
                                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">
                                    <AlertTriangle size={16} className="text-amber-500" /> Safety Warnings
                                </h3>
                                <ul className="space-y-2">
                                    {result.warnings.map((warning, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
                                            {warning}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Video Resources - NEW SECTION */}
                            {result.youtube_queries && result.youtube_queries.length > 0 && (
                                <div className="pt-6 border-t border-slate-100">
                                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
                                        <Video size={16} className="text-red-500" /> Video Guides
                                    </h3>
                                    <div className="grid gap-3">
                                        {result.youtube_queries.map((q, i) => (
                                            <a 
                                                key={i}
                                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-md transition-all group"
                                            >
                                                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
                                                    <PlayCircle size={20} fill="currentColor" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-semibold text-slate-800 line-clamp-1">{q}</div>
                                                    <div className="text-xs text-slate-500">Watch on YouTube</div>
                                                </div>
                                                <ExternalLink size={14} className="text-slate-400" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                ) : (
                    <div className="h-full bg-white rounded-3xl border border-dashed border-slate-300 flex flex-col items-center justify-center p-8 text-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-300">
                            <ScanLine size={32} />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-400">Ready to Scan</h3>
                        <p className="text-slate-400 text-sm max-w-xs mt-2">
                            Scan a medicine to reveal its composition, usage, and biological effects on the body.
                        </p>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};
