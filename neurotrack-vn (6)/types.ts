
export type ViewState = 'HOME' | 'TREMOR' | 'FACE' | 'MEDICINE' | 'NUTRITION' | 'ASSISTANT' | 'HISTORY' | 'REHAB' | 'COGNITIVE' | 'MEMORY_VOICE' | 'SOS' | 'RELAX';

export interface Medicine {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  interactions?: string[];
}

// Grouped medicines from scan
export interface PrescriptionPack {
  id: string;
  diseaseName: string; // e.g. "Đơn thuốc Cao Huyết Áp"
  medicines: Medicine[];
  dateAdded?: string;
}

export interface Reminder {
  id: string;
  diseaseName: string; // User label
  targetName: string; // Name of Medicine OR Prescription Pack
  targetType: 'SINGLE' | 'PACK'; 
  targetId: string; // ID reference
  timesPerDay: number;
  dosesPerTime: number; // Only relevant for SINGLE
  times: string[]; // HH:mm format
}

export interface FaceAnalysisResult {
  score: number; // 0-100
  details: {
    eyes: { status: 'Bình thường' | 'Bất đối xứng'; score: number };
    mouth: { status: 'Bình thường' | 'Bất đối xứng'; score: number };
    jaw: { status: 'Bình thường' | 'Bất đối xứng'; score: number };
  };
  advice: string;
}

export interface TremorAnalysisResult {
  score: number; // 0-100 (100 is stable)
  severity: 'Bình thường' | 'Nhẹ' | 'Trung bình' | 'Nặng';
  advice: string;
}

export interface NutritionResult {
  dishName: string;
  calories: number;
  sugar: string;
  salt: string;
  warnings: string[];
}

export interface RehabResult {
  exerciseName: string;
  reps: number;
  feedback: string;
  correction: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  products?: Medicine[]; 
}

export interface ActivityLog {
  id: string;
  date: string; // ISO String
  type: 'TREMOR' | 'FACE' | 'REHAB' | 'NUTRITION' | 'COGNITIVE' | 'MEMORY';
  score?: number; 
  reps?: number; 
  note: string; 
}

export interface ScavengerResult {
  isCorrect: boolean;
  explanation: string;
}

export interface MemoryStory {
  story: string;
  question: string;
  answer: string;
}