
import React, { useState, useEffect, useRef } from 'react';
import { ViewState, Medicine, ActivityLog, PrescriptionPack, Reminder } from './types';
import { Layout } from './components/Layout';
import { Bell, Check, X } from 'lucide-react'; // Import icons for alert modal
import { VoiceService } from './services/voiceService';

// Pages
import Dashboard from './pages/Dashboard';
import TremorCheck from './pages/TremorCheck';
import FaceCheck from './pages/FaceCheck';
import MedicineManager from './pages/MedicineManager';
import Nutrition from './pages/Nutrition';
import Assistant from './pages/Assistant';
import RehabCoach from './pages/RehabCoach';
import ActivityHistory from './pages/ActivityHistory';
import CognitiveGame from './pages/CognitiveGame';
import MemoryVoiceTherapy from './pages/MemoryVoiceTherapy';
import SOS from './pages/SOS'; // Ensure SOS is imported if not already

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('HOME');

  // --- STATE WITH PERSISTENCE ---
  
  const [medicines, setMedicines] = useState<Medicine[]>(() => {
    const saved = localStorage.getItem('medicines');
    return saved ? JSON.parse(saved) : [
      { id: '1', name: 'Panadol Extra', description: 'Giảm đau, hạ sốt', interactions: [] },
      { id: '2', name: 'Amlodipine 5mg', description: 'Trị cao huyết áp', interactions: [] }
    ];
  });

  const [prescriptions, setPrescriptions] = useState<PrescriptionPack[]>(() => {
    const saved = localStorage.getItem('prescriptions');
    return saved ? JSON.parse(saved) : [
      { 
          id: 'p1', 
          diseaseName: 'Đơn Huyết Áp (Mẫu)', 
          medicines: [
              { id: 'm1', name: 'Amlodipine', description: 'Ổn định huyết áp' },
              { id: 'm2', name: 'Losartan', description: 'Giãn mạch' }
          ],
          dateAdded: new Date().toISOString()
      }
    ];
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem('activityLogs');
    return saved ? JSON.parse(saved) : [
      { id: '1', date: new Date(Date.now() - 86400000).toISOString(), type: 'TREMOR', score: 85, note: 'Run Nhẹ' },
      { id: '2', date: new Date(Date.now() - 172800000).toISOString(), type: 'FACE', score: 92, note: 'Bình thường' }
    ];
  });

  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem('reminders');
    return saved ? JSON.parse(saved) : [
       { id: 'r1', diseaseName: 'Huyết áp sáng', targetName: 'Đơn Huyết Áp (Mẫu)', targetType: 'PACK', targetId: 'p1', timesPerDay: 1, dosesPerTime: 1, times: ['08:00'] }
    ];
  });

  // --- REAL-TIME ALERT STATE ---
  const [activeAlert, setActiveAlert] = useState<Reminder | null>(null);
  const lastCheckedMinute = useRef<string>("");

  // --- PERSISTENCE EFFECTS ---
  useEffect(() => { localStorage.setItem('medicines', JSON.stringify(medicines)); }, [medicines]);
  useEffect(() => { localStorage.setItem('prescriptions', JSON.stringify(prescriptions)); }, [prescriptions]);
  useEffect(() => { localStorage.setItem('activityLogs', JSON.stringify(activityLogs)); }, [activityLogs]);
  useEffect(() => { localStorage.setItem('reminders', JSON.stringify(reminders)); }, [reminders]);

  // --- CLOCK TICKER FOR REMINDERS ---
  useEffect(() => {
    const timer = setInterval(() => {
        const now = new Date();
        const currentMinute = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); // HH:mm format

        // Prevent multiple alerts in the same minute
        if (currentMinute === lastCheckedMinute.current) return;
        lastCheckedMinute.current = currentMinute;

        // Check for matches
        const match = reminders.find(r => r.times.includes(currentMinute));
        if (match) {
            setActiveAlert(match);
            VoiceService.speak(`Đến giờ uống thuốc rồi bác ơi. Hãy uống ${match.targetName}.`);
            // Vibrate if supported
            if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 1000]);
        }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(timer);
  }, [reminders]);

  // --- HANDLERS ---
  const handleAddMedicine = (med: Medicine) => {
    if (medicines.some(m => m.name.toLowerCase() === med.name.toLowerCase())) {
        alert(`Thuốc '${med.name}' đã có trong tủ thuốc!`);
        return;
    }
    setMedicines(prev => [...prev, med]);
    alert(`Đã thêm '${med.name}' vào tủ thuốc thành công.`);
  };

  const handleAddPrescription = (pack: PrescriptionPack) => {
      setPrescriptions(prev => [...prev, { ...pack, dateAdded: new Date().toISOString() }]);
      alert(`Đã lưu đơn thuốc "${pack.diseaseName}" vào tủ.`);
  };

  const handleAddLog = (logData: Omit<ActivityLog, 'id' | 'date'>) => {
      const newLog: ActivityLog = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          ...logData
      };
      setActivityLogs(prev => [newLog, ...prev]);
  };

  const handleAddReminder = (r: Reminder) => setReminders(prev => [...prev, r]);
  const handleRemoveReminder = (id: string) => setReminders(prev => prev.filter(r => r.id !== id));

  // --- RENDERERS ---
  const renderView = () => {
    switch (currentView) {
      case 'HOME': return <Dashboard onNavigate={setCurrentView} />;
      
      case 'TREMOR': return <TremorCheck onBack={() => setCurrentView('HOME')} onSaveResult={(score, severity) => handleAddLog({ type: 'TREMOR', score, note: severity })} />;
      case 'FACE': return <FaceCheck onBack={() => setCurrentView('HOME')} onSaveResult={(score) => handleAddLog({ type: 'FACE', score, note: 'Kiểm tra cơ mặt' })} />;
      case 'REHAB': return <RehabCoach onBack={() => setCurrentView('HOME')} onSaveResult={(reps, exerciseName) => handleAddLog({ type: 'REHAB', reps, note: exerciseName })} />;
      case 'MEDICINE': 
        return <MedicineManager 
                  onBack={() => setCurrentView('HOME')} 
                  medicines={medicines}
                  setMedicines={setMedicines}
                  onAddMedicine={handleAddMedicine}
                  prescriptions={prescriptions}
                  onAddPrescription={handleAddPrescription}
                  reminders={reminders}
                  onAddReminder={handleAddReminder}
                  onRemoveReminder={handleRemoveReminder}
               />;
      case 'NUTRITION': return <Nutrition onBack={() => setCurrentView('HOME')} onSaveResult={(dish, calories) => handleAddLog({ type: 'NUTRITION', score: calories, note: dish })} />;
      case 'ASSISTANT': return <Assistant onBack={() => setCurrentView('HOME')} onAddMedicine={handleAddMedicine} />;
      case 'HISTORY': return <ActivityHistory onBack={() => setCurrentView('HOME')} logs={activityLogs} />;
      case 'COGNITIVE': return <CognitiveGame onBack={() => setCurrentView('HOME')} onSaveResult={(res) => handleAddLog({ type: 'COGNITIVE', note: res })} />;
      case 'MEMORY_VOICE': return <MemoryVoiceTherapy onBack={() => setCurrentView('HOME')} onSaveResult={(n) => handleAddLog({ type: 'MEMORY', note: n })} />;
      case 'SOS': return <SOS onBack={() => setCurrentView('HOME')} />;
      default: return <Dashboard onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans relative">
      <Layout currentView={currentView} onNavigate={setCurrentView}>
        {renderView()}
      </Layout>

      {/* --- REAL-TIME ALERT MODAL --- */}
      {activeAlert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in zoom-in duration-300">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
                  <div className="bg-red-500 p-6 text-white text-center">
                      <Bell className="w-16 h-16 mx-auto mb-2 animate-bounce" />
                      <h2 className="text-3xl font-black uppercase">Đến giờ uống thuốc!</h2>
                  </div>
                  <div className="p-8 text-center space-y-4">
                      <div>
                          <p className="text-slate-500 text-sm font-bold uppercase mb-1">Thuốc cần uống</p>
                          <p className="text-3xl font-black text-slate-800">{activeAlert.targetName}</p>
                          {activeAlert.targetType === 'SINGLE' && <p className="text-xl text-emerald-600 font-bold">{activeAlert.dosesPerTime} viên</p>}
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl">
                          <p className="text-slate-600 italic">"{activeAlert.diseaseName}"</p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-4">
                          <button 
                            onClick={() => { setActiveAlert(null); VoiceService.stop(); }}
                            className="bg-slate-200 text-slate-700 py-4 rounded-xl font-bold flex flex-col items-center justify-center hover:bg-slate-300"
                          >
                              <X className="w-6 h-6 mb-1" />
                              Để sau
                          </button>
                          <button 
                            onClick={() => { setActiveAlert(null); VoiceService.stop(); }}
                            className="bg-emerald-600 text-white py-4 rounded-xl font-bold flex flex-col items-center justify-center hover:bg-emerald-700 shadow-lg"
                          >
                              <Check className="w-6 h-6 mb-1" />
                              Đã uống
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default App;
