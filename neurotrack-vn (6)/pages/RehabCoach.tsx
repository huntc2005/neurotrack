
import React, { useState, useRef } from 'react';
import { Accessibility, Video, Play, CheckCircle, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { VoiceService } from '../services/voiceService';
import { RehabResult } from '../types';

interface RehabCoachProps {
  onBack: () => void;
  onSaveResult: (reps: number, exerciseName: string) => void;
}

const EXERCISES = [
    { id: 1, name: "Giơ hai tay lên cao", desc: "Đưa hai tay thẳng lên qua đầu, sau đó hạ xuống.", duration: 30 },
    { id: 2, name: "Đứng lên ngồi xuống", desc: "Ngồi xuống ghế ảo rồi đứng dậy (Squat).", duration: 30 },
    { id: 3, name: "Vươn vai", desc: "Giang tay sang ngang rồi vươn cao.", duration: 30 },
    { id: 4, name: "Nhón gót chân", desc: "Tăng cường cơ bắp chân.", duration: 30 }
];

const RehabCoach: React.FC<RehabCoachProps> = ({ onBack, onSaveResult }) => {
  const [step, setStep] = useState<'SELECT' | 'PREVIEW' | 'RECORDING' | 'ANALYZING' | 'RESULT'>('SELECT');
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [countdown, setCountdown] = useState(0);
  const [result, setResult] = useState<RehabResult | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIntervalRef = useRef<number | null>(null);
  
  // Audio Context for Beep Feedback
  const audioContextRef = useRef<AudioContext | null>(null);

  const playBeep = () => {
      try {
          if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          const ctx = audioContextRef.current;
          if (ctx.state === 'suspended') ctx.resume();
          
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.connect(gain);
          gain.connect(ctx.destination);
          
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
          gain.gain.setValueAtTime(0.1, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.1);
          
          osc.start();
          osc.stop(ctx.currentTime + 0.1);
      } catch (e) { console.error("Audio error", e); }
  };

  const startCamera = async () => {
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
              video: { width: 640, height: 480 } 
          });
          if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (e) {
          alert("Không thể mở Camera.");
      }
  };

  const handleSelect = (ex: typeof EXERCISES[0]) => {
      setSelectedExercise(ex);
      setStep('PREVIEW');
      startCamera();
      VoiceService.speak(`Bài tập: ${ex.name}. ${ex.desc}`);
  };

  const startRecording = () => {
      setCountdown(3);
      const timer = setInterval(() => {
          setCountdown(prev => {
              if (prev <= 1) {
                  clearInterval(timer);
                  recordFrames();
                  return 0;
              }
              return prev - 1;
          });
      }, 1000);
  };

  const recordFrames = () => {
      setStep('RECORDING');
      const capturedFrames: string[] = [];
      let count = 0;
      let lastBeepTime = 0;
      
      // Capture 1 frame every 500ms for 10 seconds (20 frames total)
      frameIntervalRef.current = window.setInterval(() => {
          const now = Date.now();
          // FEATURE: Beep every ~1 second to keep rhythm
          if (now - lastBeepTime > 1000) {
              playBeep();
              lastBeepTime = now;
          }

          if (videoRef.current && canvasRef.current) {
              const ctx = canvasRef.current.getContext('2d');
              canvasRef.current.width = videoRef.current.videoWidth;
              canvasRef.current.height = videoRef.current.videoHeight;
              ctx?.drawImage(videoRef.current, 0, 0);
              capturedFrames.push(canvasRef.current.toDataURL('image/jpeg', 0.5));
          }
          
          count++;
          if (count >= 20) { // Stop after ~10 seconds
              finishRecording(capturedFrames);
          }
      }, 500);
  };

  const finishRecording = async (capturedFrames: string[]) => {
      if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
      setStep('ANALYZING');
      
      if (videoRef.current?.srcObject) {
          (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }

      try {
          const res = await GeminiService.analyzeRehabVideo(capturedFrames, selectedExercise.name);
          setResult(res);
          setStep('RESULT');
          onSaveResult(res.reps, selectedExercise.name);
          VoiceService.speak(`Hoàn thành. Bác làm được ${res.reps} lần. ${res.feedback}`);
      } catch (e) {
          alert("Lỗi phân tích video. Vui lòng thử lại.");
          setStep('SELECT');
      }
  };

  return (
    <div className="space-y-6">
        <div className="flex items-center space-x-4 mb-4">
            <button onClick={onBack} className="text-emerald-600 font-bold hover:underline">← Quay lại</button>
            <h2 className="text-2xl font-bold text-slate-800">Vật Lý Trị Liệu (AI Coach)</h2>
        </div>

        {step === 'SELECT' && (
            <div className="grid grid-cols-1 gap-4">
                {EXERCISES.map(ex => (
                    <button key={ex.id} onClick={() => handleSelect(ex)} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center hover:bg-emerald-50 text-left">
                        <div className="bg-emerald-100 p-4 rounded-full mr-4 text-emerald-600"><Accessibility className="w-8 h-8"/></div>
                        <div>
                            <h3 className="font-bold text-xl text-slate-800">{ex.name}</h3>
                            <p className="text-slate-500">{ex.desc}</p>
                        </div>
                    </button>
                ))}
            </div>
        )}

        {(step === 'PREVIEW' || step === 'RECORDING') && (
            <div className="relative w-full max-w-2xl mx-auto bg-black rounded-3xl overflow-hidden shadow-2xl">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                <canvas ref={canvasRef} className="hidden" />
                
                {step === 'PREVIEW' && !countdown && (
                    <div className="absolute bottom-10 left-0 right-0 flex justify-center z-30">
                        <button onClick={startRecording} className="bg-emerald-600 text-white font-bold py-4 px-12 rounded-full shadow-lg text-xl hover:scale-105 transition-transform flex items-center">
                            <Play className="w-6 h-6 mr-2" /> Bắt đầu tập
                        </button>
                    </div>
                )}

                {countdown > 0 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-40">
                        <span className="text-9xl font-black text-white animate-ping">{countdown}</span>
                    </div>
                )}

                {step === 'RECORDING' && (
                    <div className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full font-bold animate-pulse flex items-center">
                        <div className="w-3 h-3 bg-white rounded-full mr-2"></div> Đang ghi hình...
                    </div>
                )}
            </div>
        )}

        {step === 'ANALYZING' && (
            <div className="text-center py-20 bg-white rounded-3xl">
                <RefreshCw className="w-16 h-16 text-emerald-500 animate-spin mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-slate-800">AI đang phân tích động tác...</h3>
                <p className="text-slate-500 mt-2">Bác chờ một chút nhé</p>
            </div>
        )}

        {step === 'RESULT' && result && (
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-center animate-in slide-in-from-bottom">
                <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-600">
                    <CheckCircle className="w-12 h-12" />
                </div>
                <h3 className="text-3xl font-black text-slate-800 mb-2">Hoàn Thành!</h3>
                <p className="text-xl text-slate-600 mb-8">Tổng số lần: <strong className="text-emerald-600 text-3xl">{result.reps}</strong></p>
                
                <div className="bg-slate-50 p-6 rounded-2xl mb-8 text-left">
                    <p className="text-lg text-slate-800 mb-2"><strong>Nhận xét:</strong> {result.feedback}</p>
                    <p className="text-lg text-slate-800"><strong>Lời khuyên:</strong> {result.correction}</p>
                </div>

                <button onClick={() => setStep('SELECT')} className="bg-white border-2 border-emerald-600 text-emerald-700 font-bold py-3 px-8 rounded-full">
                    Tập bài khác
                </button>
            </div>
        )}
    </div>
  );
};

export default RehabCoach;
