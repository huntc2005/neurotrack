
import React, { useState } from 'react';
import { Pill, Plus, Camera, Trash2, Clock, AlertCircle, ScanLine, Upload, Package, ChevronDown, ChevronUp, Calendar, Search, CheckCircle2 } from 'lucide-react';
import { Medicine, Reminder, PrescriptionPack } from '../types';
import { GeminiService } from '../services/geminiService';

interface MedicineManagerProps {
  onBack: () => void;
  medicines: Medicine[];
  setMedicines: React.Dispatch<React.SetStateAction<Medicine[]>>;
  onAddMedicine: (med: Medicine) => void;
  prescriptions: PrescriptionPack[];
  onAddPrescription: (pack: PrescriptionPack) => void;
  reminders: Reminder[];
  onAddReminder: (r: Reminder) => void;
  onRemoveReminder: (id: string) => void;
}

type Tab = 'DASHBOARD' | 'SCAN' | 'CABINET' | 'REMINDER';

const MedicineManager: React.FC<MedicineManagerProps> = ({ 
    onBack, medicines, setMedicines, prescriptions, onAddPrescription, reminders, onAddReminder, onRemoveReminder
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('DASHBOARD');
  
  // Scan State
  const [scannedPack, setScannedPack] = useState<PrescriptionPack | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanPreview, setScanPreview] = useState<string | null>(null);

  // Reminder Form State
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [newReminder, setNewReminder] = useState<Partial<Reminder>>({
      timesPerDay: 2, dosesPerTime: 1, diseaseName: '', targetName: '', targetType: 'SINGLE'
  });
  const [manualTimes, setManualTimes] = useState<string[]>(['07:00', '18:00']);

  // Cabinet Expanded State
  const [expandedPackId, setExpandedPackId] = useState<string | null>(null);

  // --- LOGIC ---
  const handleScanInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = async () => {
          const base64 = reader.result as string;
          setScanPreview(base64);
          setIsScanning(true);
          try {
              const pack = await GeminiService.identifyMedicinesFromImage(base64);
              setScannedPack(pack);
          } catch (err) {
              alert("Lỗi khi quét. Vui lòng thử lại.");
          } finally {
              setIsScanning(false);
          }
      };
      reader.readAsDataURL(file);
  };

  const handleAddPackToCabinet = () => {
      if (!scannedPack) return;
      onAddPrescription(scannedPack);
      setScannedPack(null);
      setScanPreview(null);
      setActiveTab('CABINET');
  };

  const handleTimesPerDayChange = (count: number) => {
      if (count < 1 || count > 10) return;
      setNewReminder(prev => ({ ...prev, timesPerDay: count }));
      const newTimes = [...manualTimes];
      if (count > newTimes.length) {
          for (let i = newTimes.length; i < count; i++) newTimes.push("08:00");
      } else {
          newTimes.splice(count);
      }
      setManualTimes(newTimes);
  };

  const handleTimeChange = (index: number, value: string) => {
      const updated = [...manualTimes];
      updated[index] = value;
      setManualTimes(updated);
  };

  const handleTargetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value; 
      const [type, idOrName] = value.split(':');
      if (type === 'PACK') {
          const pack = prescriptions.find(p => p.id === idOrName);
          if (pack) setNewReminder(prev => ({ ...prev, targetType: 'PACK', targetId: pack.id, targetName: pack.diseaseName, diseaseName: pack.diseaseName }));
      } else {
          setNewReminder(prev => ({ ...prev, targetType: 'SINGLE', targetId: idOrName, targetName: idOrName, diseaseName: '' }));
      }
  };

  const handleAddReminderSubmit = () => {
      if (!newReminder.targetName) return;
      const r: Reminder = {
          id: Date.now().toString(),
          diseaseName: newReminder.diseaseName || newReminder.targetName || 'Nhắc thuốc',
          targetName: newReminder.targetName!,
          targetType: newReminder.targetType as 'SINGLE' | 'PACK',
          targetId: newReminder.targetId || 'manual',
          timesPerDay: newReminder.timesPerDay || 1,
          dosesPerTime: newReminder.dosesPerTime || 1,
          times: manualTimes 
      };
      onAddReminder(r);
      setShowAddReminder(false);
      setNewReminder({ timesPerDay: 2, dosesPerTime: 1, diseaseName: '', targetName: '', targetType: 'SINGLE' });
  };

  const groupedReminders = () => {
      const groups = { 'Sáng': [], 'Trưa': [], 'Chiều': [], 'Tối': [] };
      reminders.forEach(r => {
          r.times.forEach(t => {
              const hour = parseInt(t.split(':')[0]);
              let period: keyof typeof groups = 'Tối';
              if (hour >= 4 && hour < 11) period = 'Sáng';
              else if (hour >= 11 && hour < 14) period = 'Trưa';
              else if (hour >= 14 && hour < 18) period = 'Chiều';
              // @ts-ignore
              groups[period].push({ ...r, time: t });
          });
      });
      return groups;
  };

  // Helper for tab styling
  const TabButton = ({ id, label, icon: Icon }: { id: Tab, label: string, icon: any }) => (
      <button
          onClick={() => setActiveTab(id)}
          className={`flex-1 flex flex-col md:flex-row items-center justify-center py-3 px-2 rounded-xl font-bold transition-all duration-200 ${
              activeTab === id 
              ? 'bg-white text-emerald-700 shadow-md transform scale-105' 
              : 'text-slate-500 hover:bg-slate-200/50'
          }`}
      >
          <Icon className={`w-5 h-5 md:mr-2 mb-1 md:mb-0 ${activeTab === id ? 'fill-emerald-100' : ''}`} />
          <span className="text-xs md:text-sm">{label}</span>
      </button>
  );

  return (
    <div className="space-y-6 pb-20">
       {/* Header */}
       <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-3">
                <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm text-emerald-600 hover:bg-emerald-50">
                    <ChevronDown className="w-6 h-6 rotate-90" />
                </button>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Quản Lý Thuốc</h2>
            </div>
            {activeTab !== 'DASHBOARD' && activeTab !== 'SCAN' && (
                <button onClick={() => setActiveTab('SCAN')} className="bg-emerald-600 text-white p-2 rounded-full shadow-lg">
                    <Plus className="w-6 h-6" />
                </button>
            )}
       </div>

       {/* Navigation Tabs */}
       <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-2xl shadow-inner">
            <TabButton id="DASHBOARD" label="Tổng Quan" icon={Package} />
            <TabButton id="CABINET" label="Tủ Thuốc" icon={Pill} />
            <TabButton id="REMINDER" label="Lịch Uống" icon={Clock} />
       </div>

       {/* --- DASHBOARD VIEW --- */}
       {activeTab === 'DASHBOARD' && (
           <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
               {/* Hero Card */}
               <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                   <div className="relative z-10">
                       <h3 className="text-xl font-bold mb-1 opacity-90">Xin chào bác,</h3>
                       <p className="text-3xl font-black mb-6">Hôm nay bác có <span className="text-yellow-300">{reminders.length}</span> lịch uống thuốc.</p>
                       <button onClick={() => setActiveTab('REMINDER')} className="bg-white text-emerald-700 px-6 py-2 rounded-full font-bold shadow hover:bg-emerald-50 transition-colors">
                           Xem chi tiết
                       </button>
                   </div>
                   <Pill className="absolute -bottom-4 -right-4 w-40 h-40 text-white/10 rotate-12" />
               </div>

               {/* Stats Grid */}
               <div className="grid grid-cols-2 gap-4">
                   <div onClick={() => setActiveTab('CABINET')} className="bg-purple-50 p-5 rounded-2xl border border-purple-100 shadow-sm cursor-pointer hover:bg-purple-100 transition-colors group">
                       <div className="flex justify-between items-start mb-2">
                           <div className="p-2 bg-white rounded-xl shadow-sm text-purple-600 group-hover:scale-110 transition-transform"><Package className="w-6 h-6" /></div>
                           <span className="text-3xl font-black text-purple-800">{prescriptions.length}</span>
                       </div>
                       <p className="text-purple-900 font-bold text-sm">Gói Đơn Thuốc</p>
                   </div>

                   <div onClick={() => setActiveTab('CABINET')} className="bg-blue-50 p-5 rounded-2xl border border-blue-100 shadow-sm cursor-pointer hover:bg-blue-100 transition-colors group">
                       <div className="flex justify-between items-start mb-2">
                           <div className="p-2 bg-white rounded-xl shadow-sm text-blue-600 group-hover:scale-110 transition-transform"><Pill className="w-6 h-6" /></div>
                           <span className="text-3xl font-black text-blue-800">{medicines.length}</span>
                       </div>
                       <p className="text-blue-900 font-bold text-sm">Thuốc Lẻ</p>
                   </div>
               </div>

               <button 
                    onClick={() => setActiveTab('SCAN')}
                    className="w-full bg-white border-2 border-dashed border-emerald-300 p-6 rounded-3xl flex flex-col items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-colors"
               >
                   <ScanLine className="w-10 h-10 mb-2" />
                   <span className="text-lg font-bold">Quét đơn thuốc / Hộp thuốc mới</span>
                   <span className="text-sm text-emerald-500">Sử dụng AI Camera</span>
               </button>
           </div>
       )}

       {/* --- SCAN TAB --- */}
       {activeTab === 'SCAN' && (
           <div className="animate-in zoom-in-95 duration-300 flex flex-col h-full">
                {!scannedPack ? (
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex-1 flex flex-col items-center justify-center text-center">
                        <div className="mb-8">
                            <h3 className="text-2xl font-black text-slate-800 mb-2">Thêm Thuốc Mới</h3>
                            <p className="text-slate-500">Chụp ảnh đơn thuốc hoặc vỏ hộp để AI tự động nhập liệu.</p>
                        </div>
                        
                        <div className="grid grid-cols-1 w-full gap-4 max-w-sm">
                            <label className="cursor-pointer bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 p-6 rounded-2xl flex items-center transition-all group">
                                <div className="bg-white p-3 rounded-full shadow-sm text-emerald-600 mr-4 group-hover:scale-110 transition-transform"><Camera className="w-8 h-8" /></div>
                                <div className="text-left">
                                    <span className="block font-bold text-emerald-900 text-lg">Chụp Ảnh</span>
                                    <span className="text-sm text-emerald-600">Dùng Camera điện thoại</span>
                                </div>
                                <input type="file" className="hidden" accept="image/*" capture="environment" onChange={handleScanInput} />
                            </label>

                            <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 p-6 rounded-2xl flex items-center transition-all group">
                                <div className="bg-white p-3 rounded-full shadow-sm text-slate-600 mr-4 group-hover:scale-110 transition-transform"><Upload className="w-8 h-8" /></div>
                                <div className="text-left">
                                    <span className="block font-bold text-slate-800 text-lg">Tải Ảnh Lên</span>
                                    <span className="text-sm text-slate-500">Từ thư viện ảnh</span>
                                </div>
                                <input type="file" className="hidden" accept="image/*" onChange={handleScanInput} />
                            </label>
                        </div>

                        {isScanning && (
                            <div className="mt-8 flex flex-col items-center animate-pulse">
                                <ScanLine className="w-12 h-12 text-emerald-500 mb-2" />
                                <span className="font-bold text-emerald-700">Đang phân tích hình ảnh...</span>
                            </div>
                        )}
                        
                        {scanPreview && !isScanning && (
                            <div className="mt-6 w-full max-w-xs overflow-hidden rounded-xl border-4 border-white shadow-lg">
                                <img src={scanPreview} alt="Preview" className="w-full h-40 object-cover" />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-purple-100 animate-in slide-in-from-bottom">
                        <div className="bg-purple-600 p-6 text-white">
                            <div className="flex items-center space-x-3 mb-1">
                                <CheckCircle2 className="w-8 h-8 text-green-300" />
                                <span className="font-bold text-purple-100 uppercase tracking-wider text-sm">Kết quả quét</span>
                            </div>
                            <h3 className="text-2xl font-black">{scannedPack.diseaseName}</h3>
                        </div>
                        <div className="p-6 max-h-[60vh] overflow-y-auto">
                            <p className="font-bold text-slate-500 mb-4 text-sm uppercase">Danh sách thuốc tìm thấy ({scannedPack.medicines.length})</p>
                            <div className="space-y-3">
                                {scannedPack.medicines.map((m, i) => (
                                    <div key={i} className="flex items-start space-x-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="bg-white p-2 rounded-full shadow-sm"><Pill className="w-5 h-5 text-purple-600" /></div>
                                        <div>
                                            <p className="font-bold text-slate-800 text-lg">{m.name}</p>
                                            <p className="text-sm text-slate-500 mt-1">{m.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100">
                            <button onClick={handleAddPackToCabinet} className="w-full bg-purple-600 text-white font-bold py-4 rounded-xl hover:bg-purple-700 shadow-lg flex justify-center items-center text-lg active:scale-95 transition-transform">
                                <Plus className="w-6 h-6 mr-2" /> Thêm vào Tủ Thuốc
                            </button>
                            <button onClick={() => setScannedPack(null)} className="w-full mt-2 text-slate-500 font-bold py-3">
                                Quét lại
                            </button>
                        </div>
                    </div>
                )}
           </div>
       )}

       {/* --- CABINET TAB --- */}
       {activeTab === 'CABINET' && (
           <div className="space-y-8 animate-in fade-in">
               
               {/* CATEGORY 1: PRESCRIPTION PACKS */}
               <section>
                   <div className="flex items-center space-x-2 mb-4 px-2">
                       <div className="bg-purple-100 p-2 rounded-lg"><Package className="w-5 h-5 text-purple-700" /></div>
                       <h3 className="font-black text-slate-700 text-lg">Gói Đơn Thuốc</h3>
                       <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{prescriptions.length}</span>
                   </div>
                   
                   <div className="space-y-3">
                       {prescriptions.map(pack => (
                           <div key={pack.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group">
                               <button 
                                    onClick={() => setExpandedPackId(expandedPackId === pack.id ? null : pack.id)}
                                    className="w-full p-4 flex items-center justify-between hover:bg-purple-50/50 transition-colors text-left"
                               >
                                   <div className="flex items-center space-x-4">
                                       <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-sm">
                                           <Package className="w-6 h-6"/>
                                       </div>
                                       <div>
                                           <h4 className="font-bold text-slate-800 text-lg leading-tight">{pack.diseaseName}</h4>
                                           <p className="text-xs text-slate-500 mt-1">{pack.medicines.length} loại thuốc</p>
                                       </div>
                                   </div>
                                   <div className={`p-2 rounded-full transition-colors ${expandedPackId === pack.id ? 'bg-purple-100 text-purple-600' : 'text-slate-300'}`}>
                                       {expandedPackId === pack.id ? <ChevronUp className="w-5 h-5"/> : <ChevronDown className="w-5 h-5"/>}
                                   </div>
                               </button>
                               
                               {expandedPackId === pack.id && (
                                   <div className="bg-slate-50/50 p-4 border-t border-slate-100 space-y-2 animate-in slide-in-from-top-2 duration-200">
                                       {pack.medicines.map(m => (
                                           <div key={m.id} className="flex items-center p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                                               <div className="w-2 h-8 bg-purple-400 rounded-full mr-3"></div>
                                               <div className="flex-1">
                                                   <span className="font-bold text-slate-700 block">{m.name}</span>
                                                   <span className="text-xs text-slate-500">{m.description}</span>
                                               </div>
                                           </div>
                                       ))}
                                   </div>
                               )}
                           </div>
                       ))}
                       {prescriptions.length === 0 && (
                           <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                               <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                               <p className="text-slate-400 font-medium text-sm">Chưa có đơn thuốc nào.</p>
                           </div>
                       )}
                   </div>
               </section>

               {/* CATEGORY 2: SINGLE MEDICINES */}
               <section>
                   <div className="flex items-center space-x-2 mb-4 px-2 border-t border-slate-200 pt-6">
                       <div className="bg-blue-100 p-2 rounded-lg"><Pill className="w-5 h-5 text-blue-700" /></div>
                       <h3 className="font-black text-slate-700 text-lg">Thuốc Lẻ</h3>
                       <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{medicines.length}</span>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                       {medicines.map(med => (
                           <div key={med.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center hover:shadow-md transition-shadow">
                               <div className="flex items-center space-x-3 overflow-hidden">
                                   <div className="bg-blue-50 p-3 rounded-xl text-blue-600 shrink-0"><Pill className="w-6 h-6"/></div>
                                   <div className="min-w-0">
                                       <h4 className="font-bold text-slate-800 truncate">{med.name}</h4>
                                       <p className="text-xs text-slate-500 truncate">{med.description || "Không có mô tả"}</p>
                                   </div>
                               </div>
                               <button onClick={() => setMedicines(medicines.filter(m => m.id !== med.id))} className="text-slate-300 hover:text-red-500 p-2 hover:bg-red-50 rounded-full transition-colors shrink-0">
                                   <Trash2 className="w-5 h-5"/>
                               </button>
                           </div>
                       ))}
                       {medicines.length === 0 && (
                           <div className="col-span-full text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                               <Pill className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                               <p className="text-slate-400 font-medium text-sm">Chưa có thuốc lẻ nào.</p>
                           </div>
                       )}
                   </div>
               </section>
           </div>
       )}

       {/* --- REMINDER TAB --- */}
       {activeTab === 'REMINDER' && (
           <div className="space-y-6 animate-in fade-in">
               <div className="flex justify-between items-end bg-gradient-to-r from-orange-50 to-amber-50 p-6 rounded-3xl border border-orange-100">
                   <div>
                       <h3 className="font-black text-orange-900 text-xl">Lịch Uống Thuốc</h3>
                       <p className="text-orange-700/80 text-sm mt-1">Đừng quên uống đúng giờ nhé bác!</p>
                   </div>
                   <button onClick={() => setShowAddReminder(!showAddReminder)} className="bg-orange-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg hover:bg-orange-600 flex items-center active:scale-95 transition-transform">
                       <Plus className="w-5 h-5 mr-1" /> Thêm
                   </button>
               </div>

               {/* Add Reminder Form */}
               {showAddReminder && (
                   <div className="bg-white p-6 rounded-3xl shadow-xl border border-orange-100 ring-4 ring-orange-50 animate-in zoom-in-95 duration-200">
                       <h4 className="font-bold text-lg text-slate-800 mb-6 border-b pb-2">Tạo nhắc nhở mới</h4>
                       <div className="space-y-5">
                           <div className="grid md:grid-cols-2 gap-5">
                               <div>
                                   <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Chọn Thuốc</label>
                                   <div className="relative">
                                       <select 
                                            className="w-full p-4 pl-10 border border-slate-200 rounded-xl bg-slate-50 font-medium appearance-none" 
                                            onChange={handleTargetChange} 
                                            defaultValue=""
                                       >
                                           <option value="" disabled>-- Chọn thuốc từ tủ --</option>
                                           <optgroup label="Gói Đơn Thuốc">
                                               {prescriptions.map(p => <option key={p.id} value={`PACK:${p.id}`}>{p.diseaseName}</option>)}
                                           </optgroup>
                                           <optgroup label="Thuốc Lẻ">
                                               {medicines.map(m => <option key={m.id} value={`SINGLE:${m.name}`}>{m.name}</option>)}
                                           </optgroup>
                                       </select>
                                       <Search className="absolute left-3 top-4 w-5 h-5 text-slate-400 pointer-events-none" />
                                   </div>
                               </div>
                               <div>
                                   <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên Hiển Thị</label>
                                   <input className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 font-medium" value={newReminder.diseaseName} onChange={e => setNewReminder({...newReminder, diseaseName: e.target.value})} placeholder="VD: Thuốc Huyết Áp" />
                               </div>
                           </div>
                           
                           <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                               <div className="flex justify-between items-center mb-4">
                                   <label className="text-sm font-bold text-slate-700 flex items-center"><Clock className="w-4 h-4 mr-2"/> Giờ uống thuốc</label>
                                   <div className="flex items-center space-x-2">
                                       <span className="text-xs font-bold text-slate-500">Số lần/ngày:</span>
                                       <input type="number" className="w-16 p-1 border rounded text-center font-bold" value={newReminder.timesPerDay} onChange={e => handleTimesPerDayChange(parseInt(e.target.value)||1)} min="1" max="5" />
                                   </div>
                               </div>
                               <div className="flex flex-wrap gap-2">
                                   {manualTimes.map((t, i) => (
                                       <input key={i} type="time" value={t} onChange={e => handleTimeChange(i, e.target.value)} className="p-3 border border-slate-200 rounded-xl text-center bg-white font-bold text-slate-800 shadow-sm focus:ring-2 focus:ring-orange-200 outline-none" />
                                   ))}
                               </div>
                           </div>

                           <div className="flex justify-end space-x-3 pt-2">
                               <button onClick={() => setShowAddReminder(false)} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">Hủy</button>
                               <button onClick={handleAddReminderSubmit} className="bg-orange-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-orange-600 active:scale-95 transition-transform">Lưu Lịch</button>
                           </div>
                       </div>
                   </div>
               )}

               {/* Timeline View */}
               <div className="space-y-8 relative">
                   <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-slate-200 hidden md:block"></div>

                   {Object.entries(groupedReminders()).map(([period, items]: [string, any[]]) => (
                       items.length > 0 && (
                           <div key={period} className="relative md:pl-12 animate-in slide-in-from-bottom-2">
                               <div className="absolute left-2.5 top-0 w-3 h-3 bg-slate-300 rounded-full border-4 border-slate-50 hidden md:block"></div>
                               <h4 className="text-emerald-800 font-black text-xl mb-4 flex items-center">
                                   <span className={`w-3 h-8 rounded-full mr-3 ${period === 'Sáng' ? 'bg-orange-400' : period === 'Trưa' ? 'bg-yellow-400' : 'bg-indigo-400'}`}></span>
                                   Buổi {period}
                               </h4>
                               
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                   {items.map((rem, idx) => (
                                       <div key={idx} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center relative overflow-hidden group hover:shadow-md transition-all">
                                           <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${rem.targetType === 'PACK' ? 'bg-purple-500' : 'bg-blue-500'}`}></div>
                                           <div className="pl-4 flex-1">
                                               <div className="flex items-center space-x-3 mb-1">
                                                   <div className="text-3xl font-black text-slate-800 tracking-tight">{rem.time}</div>
                                                   {rem.targetType === 'PACK' && <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Đơn thuốc</span>}
                                               </div>
                                               <p className="font-bold text-slate-700 text-lg leading-tight">{rem.targetName}</p>
                                               <p className="text-sm text-slate-500 mt-0.5 font-medium">{rem.diseaseName}</p>
                                           </div>
                                           <button onClick={() => onRemoveReminder(rem.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><Trash2 className="w-5 h-5"/></button>
                                       </div>
                                   ))}
                               </div>
                           </div>
                       )
                   ))}
                   {reminders.length === 0 && !showAddReminder && (
                       <div className="text-center py-16 text-slate-400 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                           <Calendar className="w-16 h-16 mx-auto mb-4 opacity-20 text-slate-500"/>
                           <p className="font-medium">Chưa có lịch nhắc nhở nào hôm nay.</p>
                           <button onClick={() => setShowAddReminder(true)} className="mt-4 text-emerald-600 font-bold hover:underline">Tạo lịch ngay</button>
                       </div>
                   )}
               </div>
           </div>
       )}
    </div>
  );
};

export default MedicineManager;
