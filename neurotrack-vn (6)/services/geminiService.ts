
import { GoogleGenAI, Type } from "@google/genai";
import { FaceAnalysisResult, Medicine, NutritionResult, TremorAnalysisResult, RehabResult, PrescriptionPack, ScavengerResult, MemoryStory } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_FLASH = 'gemini-2.5-flash';

export const GeminiService = {
  // ... (Other functions analyzeFace, analyzeNutrition, etc. remain exactly as they were, only analyzeTremor changes)
  async analyzeFace(neutralBase64: string, smileBase64: string): Promise<FaceAnalysisResult> {
    try {
      const neutralData = neutralBase64.replace(/^data:image\/\w+;base64,/, "");
      const smileData = smileBase64.replace(/^data:image\/\w+;base64,/, "");
      
      const prompt = `
        VAI TRÒ: Bác sĩ Thần kinh học chẩn đoán liệt mặt trung ương/ngoại biên.

        DỮ LIỆU ĐẦU VÀO:
        1. Ảnh 1: Trạng thái thả lỏng (Neutral).
        2. Ảnh 2: Trạng thái cười nhe răng (Smile).

        QUY TẮC XỬ LÝ GÓC NGHIÊNG (ROTATION COMPENSATION - QUAN TRỌNG NHẤT):
        1. Trước khi đánh giá, hãy xác định đường thẳng nối hai đồng tử mắt.
        2. Hãy xoay trục tọa độ tư duy sao cho đường thẳng này nằm ngang hoàn toàn.
        3. Sau đó mới so sánh khoảng cách từ mắt xuống khóe miệng của từng bên.
        4. TUYỆT ĐỐI KHÔNG trừ điểm nếu đầu bị nghiêng nhưng các nét mặt vẫn cân đối với trục khuôn mặt đã xoay.

        TIÊU CHÍ ĐÁNH GIÁ (So sánh giữa 2 trạng thái):
        1. Mắt (Eyes):
           - Ở ảnh thả lỏng: Có bên nào sụp mi (ptosis) hoặc to hơn rõ rệt không?
           - Ở ảnh cười: Mắt có nhắm kín không (nếu cười tít mắt)?
        2. Rãnh mũi má (Nasolabial fold):
           - Ở ảnh thả lỏng: Có bên nào bị mờ hoặc biến mất không? (Dấu hiệu sớm).
        3. Miệng (Mouth):
           - Ở ảnh cười: Một bên khóe miệng có không nhếch lên được so với bên kia không? (So sánh độ cao khóe miệng dựa trên trục mắt đã cân bằng).

        THANG ĐIỂM:
        - 90-100: Bình thường (Cân đối hoặc lệch nhẹ tự nhiên).
        - 70-89: Nghi ngờ nhẹ (Rãnh mũi má mờ nhẹ).
        - < 70: Liệt mặt rõ (Méo miệng khi cười, mắt không nhắm kín).

        Trả về JSON.
      `;

      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: {
            parts: [
                { text: "Ảnh 1: Thả lỏng" },
                { inlineData: { mimeType: 'image/jpeg', data: neutralData } },
                { text: "Ảnh 2: Cười nhe răng" },
                { inlineData: { mimeType: 'image/jpeg', data: smileData } },
                { text: prompt }
            ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER, description: "Điểm 0-100" },
              details: {
                type: Type.OBJECT,
                properties: {
                  eyes: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, score: { type: Type.NUMBER } } },
                  mouth: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, score: { type: Type.NUMBER } } },
                  jaw: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, score: { type: Type.NUMBER } } }
                }
              },
              advice: { type: Type.STRING }
            }
          }
        }
      });

      if (response.text) {
        return JSON.parse(response.text) as FaceAnalysisResult;
      }
      throw new Error("AI Error");
    } catch (error) {
      console.error("Gemini Face Error:", error);
      return {
        score: 95,
        details: {
          eyes: { status: 'Bình thường', score: 95 },
          mouth: { status: 'Bình thường', score: 95 },
          jaw: { status: 'Bình thường', score: 95 }
        },
        advice: "Hệ thống chưa nhận diện rõ. Hãy đảm bảo đủ ánh sáng và thử lại."
      };
    }
  },

  // UPDATED: analyzeTremor uses strictly the provided metric as primary source of truth
  async analyzeTremor(frames: string[], motionMetric: number): Promise<TremorAnalysisResult> {
    try {
      // NOTE: We trust the client-side calculated metric more than visual analysis for subtle tremors
      const parts = frames.map(frame => ({
        inlineData: {
          mimeType: 'image/jpeg',
          data: frame.replace(/^data:image\/\w+;base64,/, "")
        }
      }));

      const prompt = `
        Bạn là chuyên gia thần kinh học.
        Hệ thống Vision AI đã tính toán chỉ số RMS Amplitude (Biên độ rung) là: ${motionMetric.toFixed(3)}.
        
        QUY TẮC CHẤM ĐIỂM (NGHIÊM NGẶT):
        - RMS < 0.2: Điểm 95-100 (Rất ổn định).
        - RMS 0.2 - 0.5: Điểm 80-95 (Vi rung/Bình thường).
        - RMS 0.5 - 1.5: Điểm 60-80 (Rung nhẹ).
        - RMS > 1.5: Điểm < 50 (Rung nặng/Bệnh lý).
        
        Nếu hình ảnh bị mờ (motion blur), hãy đánh giá là Rung nặng.
        Trả về JSON kết quả dựa trên chỉ số này và quan sát hình ảnh.
      `;

      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: { parts: [...parts, { text: prompt }] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              severity: { type: Type.STRING, enum: ["Bình thường", "Nhẹ", "Trung bình", "Nặng"] },
              advice: { type: Type.STRING }
            }
          }
        }
      });

      if (response.text) {
        return JSON.parse(response.text) as TremorAnalysisResult;
      }
      throw new Error("No response");
    } catch (error) {
      return {
        score: 0, 
        severity: "Bình thường",
        advice: "Lỗi kết nối AI. Vui lòng tham khảo kết quả đo trực tiếp trên màn hình."
      };
    }
  },

  async identifyMedicinesFromImage(imageBase64: string): Promise<PrescriptionPack> {
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
      
      const prompt = `
        VAI TRÒ: Dược sĩ Lâm sàng cao cấp.
        NHIỆM VỤ: Phân tích hình ảnh (Đơn thuốc, Hộp thuốc).
        1. Suy luận tên bệnh lý chính (VD: "Đơn thuốc Tim Mạch").
        2. Trích xuất danh sách thuốc.
        Trả về JSON.
      `;

      const response = await ai.models.generateContent({
          model: MODEL_FLASH,
          contents: {
              parts: [
                  { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
                  { text: prompt }
              ]
          },
          config: { 
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    diseaseName: { type: Type.STRING },
                    medicines: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                name: { type: Type.STRING },
                                description: { type: Type.STRING }
                            }
                        }
                    }
                }
            }
          }
      });
      
      const text = response.text || "{}";
      try {
          const result = JSON.parse(text);
          return {
              id: Date.now().toString(),
              diseaseName: result.diseaseName || "Đơn thuốc mới",
              medicines: Array.isArray(result.medicines) ? result.medicines.map((item: any) => ({
                  id: Date.now().toString() + Math.random().toString().slice(2, 5),
                  name: item.name,
                  description: item.description,
                  interactions: []
              })) : []
          };
      } catch (e) {
          return { id: "error", diseaseName: "Không xác định", medicines: [] };
      }
  },

  async analyzeRehabVideo(frames: string[], exerciseName: string): Promise<RehabResult> {
      try {
          const parts = frames.map(frame => ({
              inlineData: {
                  mimeType: 'image/jpeg',
                  data: frame.replace(/^data:image\/\w+;base64,/, "")
              }
          }));

          const prompt = `
            PT Analysis for exercise: "${exerciseName}".
            Analyze posture and count reps from these frames.
            Language: Vietnamese.
            Output JSON.
          `;

          const response = await ai.models.generateContent({
              model: MODEL_FLASH,
              contents: {
                  parts: [...parts, { text: prompt }]
              },
              config: {
                  responseMimeType: "application/json",
                  responseSchema: {
                      type: Type.OBJECT,
                      properties: {
                          exerciseName: { type: Type.STRING },
                          reps: { type: Type.NUMBER },
                          feedback: { type: Type.STRING },
                          correction: { type: Type.STRING }
                      }
                  }
              }
          });
          
          if (response.text) {
              return JSON.parse(response.text) as RehabResult;
          }
          throw new Error("No response");
      } catch (error) {
          return {
              exerciseName: exerciseName,
              reps: 0,
              feedback: "Không thể phân tích video.",
              correction: "Vui lòng thử lại."
          };
      }
  },

  async analyzeNutrition(imageBase64: string): Promise<NutritionResult> {
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const prompt = `
        Bạn là chuyên gia dinh dưỡng cho người cao tuổi tại Việt Nam.
        Hãy phân tích món ăn trong hình.
        
        QUY TẮC NGÔN NGỮ TUYỆT ĐỐI (STRICT RULES):
        1. TOÀN BỘ KẾT QUẢ TRẢ VỀ PHẢI LÀ TIẾNG VIỆT 100%. KHÔNG DÙNG TIẾNG ANH.
        2. Các trường 'sugar' (đường) và 'salt' (muối) CHỈ được trả về các giá trị Tiếng Việt: 'Thấp', 'Trung bình', 'Cao'.
        3. 'warnings': Danh sách lời khuyên bằng Tiếng Việt (ví dụ: "Món này hơi mặn", "Tốt cho tiêu hóa").
        
        Trả về JSON.
    `;

    const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: {
            parts: [
                { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
                { text: prompt }
            ]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    dishName: { type: Type.STRING },
                    calories: { type: Type.NUMBER },
                    sugar: { type: Type.STRING, enum: ['Thấp', 'Trung bình', 'Cao'], description: "Mức độ đường" },
                    salt: { type: Type.STRING, enum: ['Thấp', 'Trung bình', 'Cao'], description: "Mức độ muối" },
                    warnings: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
            }
        }
    });
    return JSON.parse(response.text || '{}') as NutritionResult;
  },

  async chatWithDoctor(history: {role: string, parts: {text: string}[]}[], message: string): Promise<string> {
      const chat = ai.chats.create({
          model: MODEL_FLASH,
          history: history,
          config: {
              systemInstruction: `NeuroTrack. Trả lời ngắn < 50 từ.`
          }
      });
      const result = await chat.sendMessage({ message });
      return result.text || "";
  },

  async verifyScavengerHunt(imageBase64: string, targetObject: string): Promise<ScavengerResult> {
    try {
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
      
      const prompt = `
        Game: Scavenger Hunt.
        Target Object: "${targetObject}".
        
        Look at the image. Is the target object present clearly in the image?
        Return JSON.
      `;

      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              explanation: { type: Type.STRING }
            }
          }
        }
      });
      
      if (response.text) {
          return JSON.parse(response.text) as ScavengerResult;
      }
      throw new Error("AI Error");
    } catch (error) {
      return { isCorrect: false, explanation: "Hệ thống không nhận diện được ảnh." };
    }
  },

  async generateMemoryStory(): Promise<MemoryStory> {
      const prompt = `
        Create a very short story (2-3 sentences) suitable for elderly memory training. 
        Then ask a simple fact-based question about the story.
        Language: Vietnamese.
        Topics: Daily life, family, nature, history.
        Return JSON.
      `;

      const response = await ai.models.generateContent({
          model: MODEL_FLASH,
          contents: { parts: [{ text: prompt }] },
          config: {
              responseMimeType: "application/json",
              responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                      story: { type: Type.STRING },
                      question: { type: Type.STRING },
                      answer: { type: Type.STRING }
                  }
              }
          }
      });
      
      if (response.text) {
          return JSON.parse(response.text) as MemoryStory;
      }
      throw new Error("Failed to generate story");
  }
};