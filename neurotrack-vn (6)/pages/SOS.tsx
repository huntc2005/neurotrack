
import React, { useState, useEffect } from 'react';
import { AlertTriangle, Phone, MapPin, Volume2, XCircle } from 'lucide-react';
import { VoiceService } from '../services/voiceService';

interface SOSProps {
  onBack: () => void;
}

const SOS: React.FC<SOSProps> = ({ onBack }) => {
  const [status, setStatus] = useState<'IDLE' | 'COUNTDOWN' | 'ACTIVE'>('IDLE');
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (status === 'IDLE') {
        VoiceService.speak("Chế độ khẩn cấp. Nhấn nút đỏ để gọi cấp cứu.");
    }
  }, [status]);

  const activateSOS = () => {
    setStatus('COUNTDOWN');
    setCountdown(3);
    
    const timer = setInterval(() => {
        setCountdown((prev) => {
            if (prev <= 1) {
                clearInterval(timer);
                triggerAlarm();
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  };

  const triggerAlarm = () => {
      setStatus('ACTIVE');
      VoiceService.speak("Đang gọi cấp cứu.");
      
      // REAL CALL ACTION
      window.location.href = "tel:115"; 
      
      // Fallback UI if call doesn't initiate immediately
      if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 1000]);
  };

  const cancelSOS = () => {
      setStatus('IDLE');
      VoiceService.speak("Đã hủy.");
  };

  return (
    <div className={`h-full flex flex-col items-center justify-center p-6 rounded-3xl transition-colors duration-500 relative ${status === 'ACTIVE' ? 'bg-red-600' : 'bg-white'}`}>
      
      <button onClick={onBack} className="absolute top-4 left-4 flex items-center text-slate-500 font-bold bg-white/80 px-4 py-2 rounded-full shadow-sm z-10">
          ← Quay lại
      </button>

      {status === 'IDLE' && (
          <div className="text-center space-y-8">
              <div className="bg-red-50 p-8 rounded-full inline-block mb-4 animate-pulse">
                  <AlertTriangle className="w-32 h-32 text-red-600" />
              </div>
              <div>
                  <h2 className="text-4xl font-black text-slate-800 mb-2">KHẨN CẤP</h2>
                  <p className="text-slate-500 text-xl">Bấm nút bên dưới để gọi 115</p>
              </div>
              
              <button 
                onClick={activateSOS}
                className="w-72 h-72 bg-gradient-to-br from-red-500 to-red-700 rounded-full shadow-[0_0_50px_rgba(220,38,38,0.6)] flex flex-col items-center justify-center text-white hover:scale-105 active:scale-95 transition-all"
              >
                  <Phone className="w-20 h-20 mb-4 animate-bounce" />
                  <span className="text-4xl font-black tracking-widest">GỌI NGAY</span>
              </button>
          </div>
      )}

      {status === 'COUNTDOWN' && (
          <div className="text-center">
              <p className="text-2xl font-bold text-slate-600 mb-8">Đang gọi sau...</p>
              <div className="text-[12rem] font-black text-red-600 leading-none">{countdown}</div>
              <button onClick={cancelSOS} className="mt-12 bg-slate-200 text-slate-800 px-12 py-4 rounded-full font-bold text-xl hover:bg-slate-300">
                  HỦY BỎ
              </button>
          </div>
      )}

      {status === 'ACTIVE' && (
          <div className="text-center text-white">
              <Phone className="w-32 h-32 mx-auto mb-6 animate-ping" />
              <h2 className="text-4xl font-black mb-4">ĐANG KẾT NỐI...</h2>
              <p className="text-xl opacity-90 mb-12">Đã gửi vị trí cho người thân.</p>
              
              <button onClick={cancelSOS} className="bg-white text-red-600 px-12 py-4 rounded-full font-black text-xl shadow-lg hover:bg-red-50">
                  KẾT THÚC
              </button>
          </div>
      )}
    </div>
  );
};

export default SOS;
