
import React, { useState, useEffect, useRef } from 'react';
import { Mic, Send, Volume2, StopCircle, ShoppingBag, Plus, Check } from 'lucide-react';
import { GeminiService } from '../services/geminiService';
import { VoiceService } from '../services/voiceService';
import { ChatMessage, Medicine } from '../types';

interface AssistantProps {
  onBack: () => void;
  onAddMedicine: (med: Medicine) => void;
}

// Add TS definition for SpeechRecognition
declare global {
  interface Window {
    webkitSpeechRecognition: any;
  }
}

const Assistant: React.FC<AssistantProps> = ({ onBack, onAddMedicine }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
      { role: 'model', text: 'Dạ con chào bác.\nHôm nay trong người bác thấy thế nào ạ?' }
  ]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Track added products to update UI button state
  const [addedProductIds, setAddedProductIds] = useState<Set<string>>(new Set());
  
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Init Speech Rec
    if ('webkitSpeechRecognition' in window) {
        const recognition = new window.webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'vi-VN';
        recognition.interimResults = false;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            // Auto send after voice
            handleSend(transcript);
        };
        recognitionRef.current = recognition;
    }
    
    // Cleanup speak on unmount
    return () => VoiceService.stop();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const toggleListening = () => {
      if (isListening) {
          recognitionRef.current?.stop();
      } else {
          recognitionRef.current?.start();
      }
  };

  const handleSend = async (textOverride?: string) => {
      const text = textOverride || input;
      if (!text.trim()) return;

      const newMsg: ChatMessage = { role: 'user', text };
      setMessages(prev => [...prev, newMsg]);
      setInput('');
      setIsLoading(true);

      try {
          // Format history for Gemini
          const history = messages.map(m => ({
              role: m.role,
              parts: [{ text: m.text }]
          }));

          const rawResponse = await GeminiService.chatWithDoctor(history, text);
          
          // --- PARSE JSON PRODUCTS FROM TEXT ---
          let cleanText = rawResponse;
          let suggestedProducts: Medicine[] = [];

          // Look for JSON block at the end: ```json ... ```
          const jsonMatch = rawResponse.match(/```json\s*([\s\S]*?)\s*```/);
          
          if (jsonMatch) {
              try {
                  const jsonStr = jsonMatch[1];
                  const parsed = JSON.parse(jsonStr);
                  if (Array.isArray(parsed)) {
                      suggestedProducts = parsed.map((p: any) => ({
                          id: 'suggest-' + Date.now() + Math.random(),
                          name: p.name,
                          description: p.description
                      }));
                      // Remove JSON block from display text
                      cleanText = rawResponse.replace(jsonMatch[0], '').trim();
                  }
              } catch (e) {
                  console.error("Failed to parse product JSON", e);
              }
          }

          setMessages(prev => [...prev, { 
              role: 'model', 
              text: cleanText,
              products: suggestedProducts
          }]);
          
          VoiceService.speak(cleanText.replace(/\*\*/g, '')); 
      } catch (error) {
          setMessages(prev => [...prev, { role: 'model', text: "Xin lỗi, có lỗi kết nối. Bác nói lại được không ạ?" }]);
      } finally {
          setIsLoading(false);
      }
  };

  // Function to render text with bold (**text**) and line breaks
  const renderMessageContent = (text: string) => {
    return text.split('\n').map((line, lineIdx) => (
      <p key={lineIdx} className="min-h-[1.5rem] mb-1 last:mb-0">
        {line.split(/(\*\*.*?\*\*)/g).map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={partIdx} className="text-emerald-900 font-bold bg-emerald-50 px-1 rounded">{part.slice(2, -2)}</strong>;
          }
          return <span key={partIdx}>{part}</span>;
        })}
      </p>
    ));
  };

  const handleAddClick = (prod: Medicine) => {
      onAddMedicine(prod);
      setAddedProductIds(prev => new Set(prev).add(prod.id));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] md:h-[calc(100vh-140px)]">
      <div className="flex items-center space-x-4 mb-4">
        <button onClick={onBack} className="text-emerald-600 font-bold hover:underline">← Quay lại</button>
        <h2 className="text-2xl font-bold text-slate-800">Trợ Lý Ảo NeuroTrack</h2>
      </div>

      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50">
              {messages.map((msg, idx) => (
                  <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`max-w-[85%] md:max-w-[70%] p-5 rounded-2xl text-lg md:text-xl leading-relaxed shadow-sm ${
                          msg.role === 'user' 
                            ? 'bg-emerald-600 text-white rounded-tr-none' 
                            : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                      }`}>
                          {msg.role === 'user' ? msg.text : renderMessageContent(msg.text)}
                      </div>

                      {/* PRODUCT SUGGESTIONS CARDS */}
                      {msg.products && msg.products.length > 0 && (
                          <div className="mt-3 w-full max-w-[85%] md:max-w-[70%] animate-in fade-in slide-in-from-top-2 duration-500">
                             <p className="text-xs font-bold text-slate-500 uppercase mb-2 ml-2">Sản phẩm gợi ý:</p>
                             <div className="space-y-2">
                                 {msg.products.map((prod) => (
                                     <div key={prod.id} className="bg-white p-3 rounded-xl border border-emerald-200 shadow-sm flex items-center justify-between">
                                          <div className="flex items-center space-x-3">
                                              <div className="bg-emerald-100 p-2 rounded-full">
                                                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                                              </div>
                                              <div>
                                                  <h4 className="font-bold text-slate-800 text-sm md:text-base">{prod.name}</h4>
                                                  <p className="text-xs text-slate-500">{prod.description}</p>
                                              </div>
                                          </div>
                                          <button 
                                            onClick={() => handleAddClick(prod)}
                                            disabled={addedProductIds.has(prod.id)}
                                            className={`p-2 rounded-lg shadow flex items-center text-xs font-bold transition-all ${
                                                addedProductIds.has(prod.id) 
                                                ? 'bg-emerald-100 text-emerald-800 cursor-default' 
                                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                            }`}
                                          >
                                              {addedProductIds.has(prod.id) ? (
                                                  <>
                                                      <Check className="w-4 h-4 mr-1" />
                                                      Đã thêm
                                                  </>
                                              ) : (
                                                  <>
                                                      <Plus className="w-4 h-4 mr-1" />
                                                      Thêm vào tủ
                                                  </>
                                              )}
                                          </button>
                                     </div>
                                 ))}
                             </div>
                          </div>
                      )}
                  </div>
              ))}
              {isLoading && (
                  <div className="flex justify-start">
                      <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 flex space-x-2">
                          <div className="w-3 h-3 bg-slate-400 rounded-full animate-bounce"></div>
                          <div className="w-3 h-3 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                          <div className="w-3 h-3 bg-slate-400 rounded-full animate-bounce delay-200"></div>
                      </div>
                  </div>
              )}
              <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-slate-100">
              <div className="flex items-center space-x-3">
                  <button 
                    onClick={toggleListening}
                    className={`p-4 rounded-full transition-all shadow-md ${
                        isListening ? 'bg-red-500 animate-pulse text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                      {isListening ? <StopCircle className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                  </button>
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Nhập câu hỏi..."
                    className="flex-1 p-4 rounded-full border border-slate-300 bg-white text-black focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none text-xl placeholder-slate-400"
                  />
                  <button 
                    onClick={() => handleSend()}
                    disabled={!input.trim()}
                    className="p-4 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 disabled:opacity-50 shadow-md active:scale-95 transition-transform"
                  >
                      <Send className="w-8 h-8" />
                  </button>
              </div>
          </div>
      </div>
    </div>
  );
};

export default Assistant;
