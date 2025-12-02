
import React, { useState, useRef } from 'react';
import { Camera, Search, Trophy, RotateCcw } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { VoiceService } from '../services/voiceService';
import { ScavengerResult } from '../types';

interface CognitiveGameProps { onBack: () => void; onSaveResult: (result: string) => void; }

const CHALLENGES = [
    { target: "Cái Cốc", hint: "Tìm vật để uống nước." },
    { target: "Cây bút", hint: "Tìm vật để viết." },
    { target: "Vật màu Đỏ", hint: "Tìm đồ gì có màu đỏ." }
];

const CognitiveGame: React.FC<CognitiveGameProps> = ({ onBack, onSaveResult }) => {
    const [step, setStep] = useState<'START' | 'SEARCH' | 'VERIFY' | 'RESULT'>('START');
    const [challenge, setChallenge] = useState(CHALLENGES[0]);
    const [result, setResult] = useState<ScavengerResult | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const startGame = () => {
        const rand = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
        setChallenge(rand);
        setStep('SEARCH');
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(s => { if(videoRef.current) videoRef.current.srcObject = s; });
        VoiceService.speak(`Bác tìm giúp con: ${rand.target}. ${rand.hint}`);
    };

    const verify = async () => {
        if (!videoRef.current || !canvasRef.current) return;
        setStep('VERIFY');
        const ctx = canvasRef.current.getContext('2d');
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx?.drawImage(videoRef.current, 0, 0);
        const base64 = canvasRef.current.toDataURL('image/jpeg');
        
        try {
            const res = await GeminiService.verifyScavengerHunt(base64, challenge.target);
            setResult(res);
            setStep('RESULT');
            VoiceService.speak(res.isCorrect ? "Đúng rồi, giỏi quá!" : "Chưa đúng lắm ạ.");
            onSaveResult(res.isCorrect ? "Thắng: " + challenge.target : "Thua: " + challenge.target);
        } catch(e) { setStep('SEARCH'); alert("Lỗi"); }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4"><button onClick={onBack} className="font-bold text-emerald-600">← Quay lại</button><h2 className="text-2xl font-bold">Tìm Đồ Vật</h2></div>
            {step === 'START' && <div className="text-center py-12 bg-white rounded-3xl"><Trophy className="w-24 h-24 text-yellow-500 mx-auto mb-6"/><h3 className="text-2xl font-bold mb-4">Rèn Tư Duy</h3><button onClick={startGame} className="bg-emerald-600 text-white font-bold py-4 px-12 rounded-full">Bắt đầu</button></div>}
            {step === 'SEARCH' && <div className="text-center"><div className="bg-emerald-50 p-4 rounded-xl mb-4"><h3 className="text-3xl font-black text-emerald-800">{challenge.target}</h3></div><div className="bg-black rounded-xl overflow-hidden aspect-[3/4] mb-4"><video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover"/></div><button onClick={verify} className="bg-emerald-600 text-white py-4 px-12 rounded-full font-bold"><Camera className="inline w-6 h-6"/> Chụp hình</button></div>}
            {step === 'VERIFY' && <div className="text-center py-24"><div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"/> AI đang xem...</div>}
            {step === 'RESULT' && result && <div className={`text-center py-12 rounded-3xl ${result.isCorrect?'bg-green-50':'bg-red-50'}`}><h3 className="text-3xl font-black mb-4">{result.isCorrect?"CHÍNH XÁC!":"TIẾC QUÁ!"}</h3><p className="text-xl mb-8">{result.explanation}</p><button onClick={() => setStep('START')} className="bg-white border-2 border-slate-300 py-3 px-8 rounded-full font-bold">Chơi lại</button></div>}
            <canvas ref={canvasRef} className="hidden"/>
        </div>
    );
};
export default CognitiveGame;
