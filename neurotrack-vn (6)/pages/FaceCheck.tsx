
import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCw, CheckCircle, AlertTriangle, Smile, ChevronRight, User, AlertCircle, Scan } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { FaceAnalysisResult } from '../types';
import { VoiceService } from '../services/voiceService';

interface FaceCheckProps {
  onBack: () => void;
  onSaveResult: (score: number) => void;
}

const FaceCheck: React.FC<FaceCheckProps> = ({ onBack, onSaveResult }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Steps: NEUTRAL (Thả lỏng) -> SMILE (Cười) -> ANALYZING -> RESULT
  const [step, setStep] = useState<'NEUTRAL' | 'SMILE' | 'ANALYZING' | 'RESULT'>('NEUTRAL');
  const [imgNeutral, setImgNeutral] = useState<string | null>(null);
  const [imgSmile, setImgSmile] = useState<string | null>(null);
  const [result, setResult] = useState<FaceAnalysisResult | null>(null);
  
  // Tilt Warning
  const [isTilted, setIsTilted] = useState(false);

  // Initialize Camera & Sensors
  useEffect(() => {
    startCamera();
    
    // Simple orientation check
    const handleOrientation = (event: DeviceOrientationEvent) => {
        const { gamma } = event; // gamma: left-right tilt
        if (gamma === null) return;
        const isLandscape = window.innerWidth > window.innerHeight;
        
        let tiltDetected = false;
        if (!isLandscape && Math.abs(gamma) > 15) tiltDetected = true;
        setIsTilted(tiltDetected);
    };

    if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', handleOrientation);
    }
    
    VoiceService.speak("Bước 1. Hãy giữ mặt thẳng và thả lỏng.");

    return () => {
        stopCamera();
        if (window.DeviceOrientationEvent) {
            window.removeEventListener('deviceorientation', handleOrientation);
        }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 1280, height: 720 } });
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch (err) {
      alert("Không thể truy cập camera.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const base64 = canvas.toDataURL('image/jpeg');
        
        if (step === 'NEUTRAL') {
            setImgNeutral(base64);
            setStep('SMILE');
            VoiceService.speak("Tốt lắm. Bước 2. Hãy cười thật tươi để hở răng.");
        } else if (step === 'SMILE') {
            setImgSmile(base64);
            analyzePhotos(imgNeutral!, base64);
        }
      }
    }
  };

  const analyzePhotos = async (neutral: string, smile: string) => {
    stopCamera();
    setStep('ANALYZING');
    try {
      const analysis = await GeminiService.analyzeFace(neutral, smile);
      setResult(analysis);
      VoiceService.speak(`Đã có kết quả. ${analysis.advice}`);
      onSaveResult(analysis.score);
      setStep('RESULT');
    } catch (error) {
      alert("Có lỗi xảy ra. Vui lòng thử lại.");
      reset();
    }
  };

  const reset = () => {
    setImgNeutral(null);
    setImgSmile(null);
    setResult(null);
    setStep('NEUTRAL');
    startCamera();
    VoiceService.speak("Làm lại từ đầu. Hãy thả lỏng mặt.");
  };

  // Helper to determine color based on score
  const getStatusStyles = (score: number) => {
      if (score >= 90) return { bg: 'bg-emerald-100', text: 'text-emerald-800', icon: CheckCircle }; // Tốt
      if (score >= 70) return { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: AlertTriangle }; // Trung bình
      return { bg: 'bg-red-100', text: 'text-red-800', icon: AlertCircle }; // Tệ
  };

  return (
    <div className="space-y-6">
       <div className="flex items-center space-x-4 mb-4">
        <button onClick={onBack} className="text-emerald-600 font-bold hover:underline">← Quay lại</button>
        <h2 className="text-2xl font-bold text-slate-800">Kiểm Tra Cơ Mặt</h2>
      </div>

      <div className="grid grid-cols-1 gap-8">
        
        {/* CAMERA AREA */}
        {step !== 'RESULT' && step !== 'ANALYZING' && (
            <div className="relative bg-black rounded-3xl overflow-hidden shadow-xl aspect-[3/4] max-w-md mx-auto w-full">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                
                {/* --- OVERLAYS --- */}
                
                {/* 1. UI UPGRADE: FACE BOUNDING BOX */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-80 border-2 border-emerald-400/50 rounded-[40px] relative">
                        {/* Scanning Line Animation */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-400 shadow-[0_0_10px_#34d399] animate-[scan_2s_ease-in-out_infinite] opacity-50"></div>
                        
                        {/* Corner Accents */}
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400 rounded-tl-2xl"></div>
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400 rounded-tr-2xl"></div>
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400 rounded-bl-2xl"></div>
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400 rounded-br-2xl"></div>
                        
                        <div className="absolute top-2 left-0 right-0 text-center">
                            <span className="bg-emerald-500/80 text-white text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-widest flex items-center justify-center w-fit mx-auto">
                                <Scan className="w-3 h-3 mr-1" /> Face Detect
                            </span>
                        </div>
                    </div>
                </div>

                {/* 3. Tilt Warning */}
                {isTilted && (
                    <div className="absolute top-4 left-0 right-0 flex justify-center z-50">
                        <div className="bg-red-600/90 text-white px-6 py-2 rounded-full font-bold animate-pulse flex items-center shadow-lg">
                            <AlertTriangle className="w-5 h-5 mr-2" />
                            Giữ điện thoại thẳng đứng!
                        </div>
                    </div>
                )}

                {/* 4. Controls */}
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent flex flex-col items-center">
                    <p className="text-white text-xl font-bold mb-6 text-center drop-shadow-md">
                        {step === 'NEUTRAL' ? "1. Thả lỏng khuôn mặt" : "2. Cười nhe răng thật tươi"}
                    </p>
                    
                    <button 
                        onClick={capturePhoto} 
                        className="bg-white rounded-full p-1.5 shadow-2xl active:scale-95 transition-transform"
                    >
                        <div className="w-16 h-16 rounded-full border-4 border-emerald-500 bg-white flex items-center justify-center">
                            <div className="w-14 h-14 bg-emerald-50 rounded-full"></div>
                        </div>
                    </button>
                    <p className="text-white/70 text-sm mt-4 font-medium">
                        Đặt khuôn mặt vào trong khung
                    </p>
                </div>
            </div>
        )}

        {/* LOADING */}
        {step === 'ANALYZING' && (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                <RefreshCw className="w-16 h-16 text-emerald-500 animate-spin mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-slate-800">Đang phân tích...</h3>
                <p className="text-slate-500 mt-2">AI đang so sánh hai trạng thái.</p>
            </div>
        )}

        {/* RESULTS */}
        {step === 'RESULT' && result && (
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 animate-in slide-in-from-bottom">
                
                {/* Images Review */}
                <div className="flex gap-4 mb-6 justify-center">
                    {imgNeutral && (
                        <div className="w-24 h-32 rounded-xl overflow-hidden border-2 border-slate-200 relative">
                            <img src={imgNeutral} className="w-full h-full object-cover" alt="Neutral" />
                            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] text-center py-1">Thả lỏng</div>
                        </div>
                    )}
                    {imgSmile && (
                        <div className="w-24 h-32 rounded-xl overflow-hidden border-2 border-slate-200 relative">
                            <img src={imgSmile} className="w-full h-full object-cover" alt="Smile" />
                            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] text-center py-1">Cười</div>
                        </div>
                    )}
                </div>

                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-xl font-bold text-slate-800">Kết quả</h3>
                    <div className={`text-4xl font-black ${result.score >= 90 ? 'text-emerald-500' : result.score >= 70 ? 'text-yellow-500' : 'text-red-500'}`}>
                        {result.score}/100
                    </div>
                </div>

                <div className="space-y-4">
                    {[
                        { label: 'Mắt (Sụp mi/Nhắm kín)', data: result.details.eyes },
                        { label: 'Miệng (Độ nhếch mép)', data: result.details.mouth },
                        { label: 'Rãnh mũi má', data: result.details.jaw }
                    ].map((item, idx) => {
                        const style = getStatusStyles(item.data.score || 0);
                        const Icon = style.icon;
                        
                        return (
                            <div key={idx} className="bg-slate-50 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-2">
                                <span className="font-bold text-slate-700">{item.label}</span>
                                <div className={`px-4 py-2 rounded-lg text-sm font-bold flex items-start md:items-center ${style.bg} ${style.text}`}>
                                    <Icon className="w-5 h-5 mr-2 shrink-0 mt-0.5 md:mt-0" />
                                    <span>{item.data.status}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="bg-blue-50 p-5 rounded-xl border border-blue-100 mt-6">
                    <h4 className="font-bold text-blue-800 mb-2 flex items-center">
                        <User className="w-5 h-5 mr-2" />
                        Lời khuyên của AI
                    </h4>
                    <p className="text-blue-900 text-sm leading-relaxed">
                        {result.advice}
                    </p>
                </div>

                <button onClick={reset} className="w-full mt-6 bg-emerald-600 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-emerald-700">
                    Kiểm tra lại
                </button>
            </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <style>{`
        @keyframes scan {
            0% { top: 0; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default FaceCheck;
