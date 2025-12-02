
import React, { useState, useRef, useEffect } from 'react';
import { Activity, Play, RotateCcw, Smartphone, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { VoiceService } from '../services/voiceService';
import { TremorAnalysisResult } from '../types';

interface TremorCheckProps {
  onBack: () => void;
  onSaveResult: (score: number, severity: string) => void;
}

const TremorCheck: React.FC<TremorCheckProps> = ({ onBack, onSaveResult }) => {
  const [step, setStep] = useState<'INTRO' | 'CAMERA_SETUP' | 'MEASURING' | 'RESULT'>('INTRO');
  const [countdown, setCountdown] = useState(0);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<TremorAnalysisResult & { hz?: number, amp?: number } | null>(null);
  const [debugMsg, setDebugMsg] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisIntervalRef = useRef<number | null>(null);

  // Advanced Analysis Vectors
  const motionSignalRef = useRef<number[]>([]); // Stores frame-to-frame difference (Motion Flux)
  const blurScoreHistoryRef = useRef<number[]>([]); // Stores sharpness metric
  const prevFrameDataRef = useRef<Float32Array | null>(null);

  // Cleanup
  useEffect(() => {
    return () => stopCamera();
  }, []);

  const stopCamera = () => {
    if (analysisIntervalRef.current) clearInterval(analysisIntervalRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    setStep('CAMERA_SETUP');
    setDebugMsg("Khởi động camera...");
    
    try {
      if (streamRef.current) stopCamera();

      // Priority: Environment (Rear) -> User (Front)
      // Loose constraints to avoid OverconstrainedError on some Androids
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' }, 
          audio: false 
        });
      } catch (err) {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Explicit play for mobile browser compatibility
        videoRef.current.onloadedmetadata = () => {
            setDebugMsg("Sẵn sàng.");
            videoRef.current?.play().catch(e => console.error("Play error:", e));
        };
      }
      VoiceService.speak("Camera đã bật. Hãy đặt điện thoại cố định và đưa tay vào.");
    } catch (err) {
      console.error(err);
      alert("Không thể mở Camera. Vui lòng cấp quyền.");
    }
  };

  const startMeasurement = () => {
    setCountdown(3);
    let count = 3;
    const countTimer = setInterval(() => {
        count--;
        setCountdown(count);
        if (count === 0) {
            clearInterval(countTimer);
            runComputerVisionAnalysis();
        }
    }, 1000);
  };

  // --- CORE ALGORITHM: OPTICAL FLOW & BLUR DETECTION ---
  const runComputerVisionAnalysis = () => {
    setStep('MEASURING');
    motionSignalRef.current = [];
    blurScoreHistoryRef.current = [];
    prevFrameDataRef.current = null;
    
    let frames = 0;
    const FPS = 30;
    const DURATION_SEC = 5;
    const TOTAL_FRAMES = FPS * DURATION_SEC; 
    const WARMUP = 10;

    if (!videoRef.current || !canvasRef.current) return;
    
    const vid = videoRef.current;
    const cvs = canvasRef.current;
    const W = 320; // Downscale for performance
    const H = 240;
    
    cvs.width = W;
    cvs.height = H;
    const ctx = cvs.getContext('2d', { willReadFrequently: true });

    analysisIntervalRef.current = window.setInterval(() => {
        if (!ctx || vid.readyState < 2) return;

        // 1. Capture Frame
        ctx.drawImage(vid, 0, 0, W, H);
        const frame = ctx.getImageData(0, 0, W, H);
        const data = frame.data;
        const len = data.length;

        // 2. Grayscale & Edge Detection (Laplacian Variant for Blur)
        // Using Float32 for precision
        const luma = new Float32Array(len / 4);
        let edgeEnergy = 0;

        for (let i = 0; i < len; i += 4) {
            // Rec. 601 Luma
            const val = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            luma[i / 4] = val;
        }

        // Calculate Laplacian Variance (Focus/Sharpness Measure)
        // We scan rows to estimate sharpness. 
        // A blurry image has low variance in intensity changes between neighbors.
        let laplacianSum = 0;
        let count = 0;
        const stride = 2; // Check every 2nd pixel for speed
        
        for (let y = 1; y < H - 1; y += stride) {
            for (let x = 1; x < W - 1; x += stride) {
                const idx = y * W + x;
                // Simple 1D Laplacian Kernel [-1, 2, -1] horizontal
                const val = luma[idx];
                const left = luma[idx - 1];
                const right = luma[idx + 1];
                const lap = Math.abs(left - 2 * val + right);
                
                laplacianSum += lap;
                count++;
            }
        }
        const sharpnessMetric = count > 0 ? laplacianSum / count : 0;
        blurScoreHistoryRef.current.push(sharpnessMetric);

        // 3. Optical Flow Approximation (Frame Differencing)
        if (frames > WARMUP && prevFrameDataRef.current) {
            let diffSum = 0;
            let pixelCount = 0;
            
            // Stride 4 for motion detection speed
            for (let i = 0; i < luma.length; i += 4) {
                const delta = Math.abs(luma[i] - prevFrameDataRef.current[i]);
                // NOISE GATE: Filter out sensor noise (ISO grain)
                // Threshold 15 ensures we capture subtle movement but ignore static grain
                if (delta > 15) { 
                    diffSum += delta;
                    pixelCount++;
                }
            }
            
            // Normalize motion: Average intensity change per pixel
            // "Motion Flux" - represents velocity/displacement magnitude
            const flux = diffSum / (W * H / 4); 
            motionSignalRef.current.push(flux);
        }

        prevFrameDataRef.current = luma;
        frames++;
        
        setProgress(Math.min((frames / TOTAL_FRAMES) * 100, 100));

        if (frames >= TOTAL_FRAMES) {
            computeResults();
        }
    }, 1000 / FPS);
  };

  // --- POST-PROCESSING: FREQUENCY & AMPLITUDE ---
  const computeResults = () => {
      if (analysisIntervalRef.current) clearInterval(analysisIntervalRef.current);
      stopCamera();

      const signal = motionSignalRef.current;
      if (signal.length === 0) return;

      // 1. Calculate RMS Amplitude (Intensity of Shake)
      // Root Mean Square of the Motion Flux signal
      const sumSquares = signal.reduce((a, b) => a + (b * b), 0);
      const rmsAmplitude = Math.sqrt(sumSquares / signal.length);

      // 2. Frequency Analysis (Peak Counting)
      // High-pass filter signal to remove slow drift (DC offset)
      const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
      const centered = signal.map(v => v - mean);
      
      // Zero Crossing Rate (ZCR) to estimate dominant frequency
      let zeroCrossings = 0;
      for (let i = 1; i < centered.length; i++) {
          if ((centered[i-1] < 0 && centered[i] >= 0) || (centered[i-1] >= 0 && centered[i] < 0)) {
              zeroCrossings++;
          }
      }
      
      // Hz = (Crossings / 2) / Duration
      const duration = 5; // seconds
      const hz = (zeroCrossings / 2) / duration;

      // 3. Blur Analysis
      const avgSharpness = blurScoreHistoryRef.current.reduce((a,b)=>a+b,0) / blurScoreHistoryRef.current.length || 0;
      // Heuristic: Sharp images usually have LapVar > 5.0 (depending on texture). 
      // If < 2.0, it's likely blurry or looking at a blank wall.
      const isBlurry = avgSharpness < 2.0 && rmsAmplitude > 2.0;

      // --- STRICT SCORING LOGIC ---
      console.log(`RMS: ${rmsAmplitude.toFixed(3)}, Hz: ${hz.toFixed(2)}, Sharpness: ${avgSharpness.toFixed(2)}`);

      let score = 100;
      let severity: TremorAnalysisResult['severity'] = 'Bình thường';
      let advice = "Tay rất ổn định.";

      // Scoring Table (Calibrated for Flux Metric)
      // RMS < 0.2: Stable
      // RMS 0.2 - 1.0: Mild
      // RMS 1.0 - 3.0: Moderate
      // RMS > 3.0: Severe

      // Penalty 1: Amplitude (Displacement)
      if (rmsAmplitude > 0.2) {
          // Exponential decay for score
          const deduction = Math.min((rmsAmplitude - 0.2) * 25, 100);
          score -= deduction;
      }

      // Penalty 2: Frequency (Pathological range 3-7Hz)
      // Parkinsonian/Essential is 3-7Hz
      // Physiological tremor is 8-12Hz (less concerning usually, but still deducted)
      if (rmsAmplitude > 0.5 && hz >= 3 && hz <= 7) {
          score -= 10; // Extra penalty for "Danger Zone" frequency
          advice = "Phát hiện tần số rung 3-7Hz (Cần lưu ý).";
      }

      // Penalty 3: Motion Blur
      if (isBlurry) {
          score = Math.min(score, 40); // Cap at 40 if blurry due to high motion
          advice = "Ảnh bị mờ do chuyển động mạnh.";
      }

      // Final Classification & Hard Caps
      if (score < 50) severity = 'Nặng';
      else if (score < 75) severity = 'Trung bình';
      else if (score < 90) severity = 'Nhẹ';

      // Text generation
      if (severity === 'Bình thường') advice = "Tay bác rất ổn định (Biên độ thấp).";
      else if (severity === 'Nhẹ') advice = `Rung nhẹ (Biên độ ${rmsAmplitude.toFixed(1)}). Tần số ~${hz.toFixed(1)}Hz.`;
      else if (severity === 'Trung bình') advice = `Rung trung bình. Tần số ~${hz.toFixed(1)}Hz. Bác nên nghỉ ngơi.`;
      else advice = `Rung nặng (Biên độ ${rmsAmplitude.toFixed(1)}). Kết quả bị ảnh hưởng bởi chuyển động lớn.`;

      // Clamp score
      score = Math.max(0, Math.floor(score));

      setResult({ score, severity, advice, hz, amp: rmsAmplitude });
      setStep('RESULT');
      onSaveResult(score, severity);
      VoiceService.speak(`Kết quả ${score} điểm. ${advice}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4"><button onClick={onBack} className="text-emerald-600 font-bold">← Quay lại</button><h2 className="text-2xl font-bold text-slate-800">Phân Tích Run Tay (Nâng cao)</h2></div>
      
      {step === 'INTRO' && (
          <div className="text-center py-12 bg-white rounded-3xl border border-slate-100 shadow-sm">
              <Activity className="w-24 h-24 text-emerald-600 mx-auto mb-6"/>
              <div className="bg-blue-50 p-6 rounded-2xl mb-8 text-left max-w-sm mx-auto border border-blue-100">
                  <h4 className="font-bold text-blue-800 mb-2 flex items-center"><Info className="w-5 h-5 mr-2"/> Công nghệ Vision AI:</h4>
                  <ul className="list-disc list-inside text-blue-800 space-y-1 text-sm">
                      <li>Đo <strong>Biên độ</strong> (Độ lệch pixel).</li>
                      <li>Đo <strong>Tần số</strong> (Hz - Số lần rung/giây).</li>
                      <li>Phát hiện <strong>Độ mờ</strong> (Motion Blur).</li>
                  </ul>
              </div>
              <button onClick={startCamera} className="bg-emerald-600 text-white font-bold py-4 px-12 rounded-full text-xl shadow-lg">Bắt đầu đo</button>
          </div>
      )}

      {(step === 'CAMERA_SETUP' || step === 'MEASURING') && (
          <div className="relative w-full max-w-md mx-auto bg-black rounded-3xl overflow-hidden aspect-[4/3] shadow-2xl border-4 border-slate-800">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover"/>
              <div className="absolute inset-0 border-4 border-emerald-500/30 rounded-3xl pointer-events-none"></div>
              
              {step === 'CAMERA_SETUP' && !countdown && (
                  <div className="absolute bottom-8 left-0 right-0 flex justify-center pointer-events-auto">
                      <button onClick={startMeasurement} className="bg-red-600 text-white font-bold py-3 px-8 rounded-full shadow-lg animate-bounce">Ghi lại (5 giây)</button>
                  </div>
              )}

              {countdown > 0 && <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white text-9xl font-black z-20">{countdown}</div>}
              
              {step === 'MEASURING' && (
                  <>
                    <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded animate-pulse font-bold z-20 text-xs">REC</div>
                    <div className="absolute bottom-0 left-0 right-0 h-4 bg-slate-800">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-100 ease-linear" style={{ width: `${progress}%` }}></div>
                    </div>
                  </>
              )}
              <div className="absolute top-4 left-4 text-xs text-white/70 bg-black/40 px-2 rounded">{debugMsg}</div>
          </div>
      )}

      {step === 'RESULT' && result && (
          <div className="bg-white p-6 rounded-3xl text-center shadow-sm border border-emerald-100 animate-in zoom-in-95">
              <div className={`text-8xl font-black mb-2 ${result.score >= 80 ? 'text-emerald-500' : result.score >= 50 ? 'text-orange-500' : 'text-red-500'}`}>{result.score}</div>
              <div className="text-xl font-bold text-slate-500 uppercase tracking-widest mb-6">{result.severity}</div>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <p className="text-xs text-slate-500 uppercase font-bold">Biên độ (RMS)</p>
                      <p className="text-xl font-black text-slate-800">{result.amp?.toFixed(2)}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <p className="text-xs text-slate-500 uppercase font-bold">Tần số</p>
                      <p className="text-xl font-black text-slate-800">{result.hz?.toFixed(1)} Hz</p>
                  </div>
              </div>

              <p className="text-lg text-slate-700 bg-blue-50 p-4 rounded-xl mb-6">{result.advice}</p>
              <button onClick={() => {setStep('INTRO'); setResult(null);}} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl hover:bg-emerald-700">Đo lại</button>
          </div>
      )}
      <canvas ref={canvasRef} className="hidden"/>
    </div>
  );
};

export default TremorCheck;
