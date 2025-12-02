
import React, { useState } from 'react';
import { Brain, Volume2 } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { VoiceService } from '../services/voiceService';

interface MemoryVoiceProps { onBack: () => void; onSaveResult: (note: string) => void; }

const MemoryVoiceTherapy: React.FC<MemoryVoiceProps> = ({ onBack, onSaveResult }) => {
    const [tab, setTab] = useState<'MEMORY'|'VOICE'>('MEMORY');
    const [story, setStory] = useState<any>(null);
    const [showQ, setShowQ] = useState(false);

    const loadStory = async () => {
        setStory(null); setShowQ(false);
        const data = await GeminiService.generateMemoryStory();
        setStory(data);
        VoiceService.speak(data.story);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4"><button onClick={onBack} className="font-bold text-emerald-600">← Quay lại</button><h2 className="text-2xl font-bold">Luyện Não</h2></div>
            <div className="flex bg-slate-200 p-1 rounded-xl"><button onClick={() => setTab('MEMORY')} className={`flex-1 py-3 font-bold rounded-lg ${tab==='MEMORY'?'bg-white shadow':''}`}>Trí Nhớ</button><button onClick={() => setTab('VOICE')} className={`flex-1 py-3 font-bold rounded-lg ${tab==='VOICE'?'bg-white shadow':''}`}>Giọng Nói</button></div>
            
            {tab === 'MEMORY' && (
                <div className="bg-white p-6 rounded-3xl text-center">
                    <Brain className="w-20 h-20 text-purple-500 mx-auto mb-6"/>
                    {!story ? (
                        <div><p className="mb-6">Con sẽ kể 1 câu chuyện. Bác nghe kỹ nhé.</p><button onClick={loadStory} className="bg-purple-600 text-white font-bold py-3 px-8 rounded-full">Bắt đầu</button></div>
                    ) : (
                        <div className="space-y-6">
                            {!showQ ? <div className="bg-purple-50 p-6 rounded-2xl"><p className="text-xl font-medium">{story.story}</p><button onClick={()=>{setShowQ(true); VoiceService.speak(story.question)}} className="mt-6 bg-purple-600 text-white font-bold py-3 px-8 rounded-full">Hỏi đi con</button></div>
                            : <div className="bg-orange-50 p-6 rounded-2xl animate-in fade-in"><h4 className="font-bold text-orange-800">Câu hỏi:</h4><p className="text-2xl font-bold mb-6">{story.question}</p><div className="bg-white p-4 rounded-xl"><p className="text-sm font-bold uppercase text-slate-400">Đáp án</p><p className="text-lg font-bold text-emerald-600">{story.answer}</p></div><button onClick={loadStory} className="mt-8 underline font-bold text-slate-500">Câu khác</button></div>}
                        </div>
                    )}
                </div>
            )}
            {tab === 'VOICE' && <div className="bg-white p-12 rounded-3xl text-center"><Volume2 className="w-20 h-20 text-blue-500 mx-auto mb-4"/><p>Tính năng đang phát triển...</p></div>}
        </div>
    );
};
export default MemoryVoiceTherapy;
