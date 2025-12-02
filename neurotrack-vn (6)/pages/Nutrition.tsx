
import React, { useState } from 'react';
import { Camera, Upload, Utensils, AlertTriangle, Check } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { NutritionResult } from '../types';

interface NutritionProps {
  onBack: () => void;
  // UPDATE: Add prop to save result
  onSaveResult: (dish: string, calories: number) => void;
}

const Nutrition: React.FC<NutritionProps> = ({ onBack, onSaveResult }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        analyze(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyze = async (base64: string) => {
    setAnalyzing(true);
    setResult(null);
    try {
      const data = await GeminiService.analyzeNutrition(base64);
      setResult(data);
      // FEATURE: Save to activity log automatically
      if (data) {
          onSaveResult(data.dishName, data.calories);
      }
    } catch (err) {
      alert("Lỗi phân tích món ăn. Thử lại sau.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4 mb-4">
        <button onClick={onBack} className="text-emerald-600 font-bold hover:underline">← Quay lại</button>
        <h2 className="text-2xl font-bold text-slate-800">Chuyên Gia Dinh Dưỡng</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center min-h-[400px]">
           {imagePreview ? (
               <img src={imagePreview} alt="Food" className="w-full h-64 object-cover rounded-2xl mb-6" />
           ) : (
               <div className="w-full h-64 bg-slate-50 rounded-2xl mb-6 flex items-center justify-center border-2 border-dashed border-slate-200">
                   <Utensils className="w-16 h-16 text-slate-300" />
               </div>
           )}

           <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-full shadow-lg flex items-center transition-transform active:scale-95">
               <Camera className="w-5 h-5 mr-2" />
               {imagePreview ? "Chụp món khác" : "Chụp ảnh món ăn"}
               <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
           </label>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 relative">
            {analyzing ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-10 rounded-3xl">
                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-emerald-800 font-bold">Đang phân tích thành phần...</p>
                </div>
            ) : null}

            {!result ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                    <p>Chụp ảnh bữa ăn để AI kiểm tra lượng đường, muối và calo.</p>
                </div>
            ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div>
                        <h3 className="text-2xl font-black text-slate-800 mb-1">{result.dishName}</h3>
                        <span className="text-lg font-bold text-emerald-600">{result.calories} Calories</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <span className="text-xs text-slate-500 uppercase font-bold">Lượng đường</span>
                            <div className={`text-lg font-bold ${result.sugar === 'Cao' ? 'text-red-500' : 'text-slate-800'}`}>{result.sugar}</div>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <span className="text-xs text-slate-500 uppercase font-bold">Lượng muối</span>
                            <div className={`text-lg font-bold ${result.salt === 'Cao' ? 'text-red-500' : 'text-slate-800'}`}>{result.salt}</div>
                        </div>
                    </div>

                    {result.warnings.length > 0 ? (
                         <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                            <h4 className="font-bold text-orange-800 mb-2 flex items-center">
                                <AlertTriangle className="w-5 h-5 mr-2" />
                                Lưu ý sức khỏe
                            </h4>
                            <ul className="list-disc list-inside text-orange-900 space-y-1">
                                {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
                            </ul>
                        </div>
                    ) : (
                        <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex items-center text-green-800 font-bold">
                            <Check className="w-5 h-5 mr-2" /> Món ăn an toàn, phù hợp.
                        </div>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Nutrition;
