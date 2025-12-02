
import React from 'react';
import { ViewState } from '../types';
import { Activity, Smile, Pill, Utensils, ChevronRight, Accessibility, CalendarClock } from 'lucide-react';

interface DashboardProps {
  onNavigate: (view: ViewState) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const cards = [
    { id: 'HISTORY', title: 'Nhật Ký', sub: 'Tiến độ', icon: CalendarClock, color: 'bg-indigo-500' },
    { id: 'REHAB', title: 'Vật Lý Trị Liệu', sub: 'Tập phục hồi', icon: Accessibility, color: 'bg-purple-500' },
    { id: 'MEDICINE', title: 'Tủ Thuốc', sub: 'Quản lý', icon: Pill, color: 'bg-orange-400' },
    { id: 'TREMOR', title: 'Đo Run Tay', sub: 'Vận động', icon: Activity, color: 'bg-emerald-500' },
    { id: 'FACE', title: 'Cơ Mặt', sub: 'Liệt mặt', icon: Smile, color: 'bg-blue-500' },
    { id: 'NUTRITION', title: 'Dinh Dưỡng', sub: 'Phân tích món ăn', icon: Utensils, color: 'bg-teal-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-emerald-800">Xin chào,</h1>
        <p className="text-slate-600 text-lg">Hôm nay bác khỏe không ạ?</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => (
          <button key={card.id} onClick={() => onNavigate(card.id as ViewState)} className="group bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4 hover:shadow-md transition-all">
            <div className={`p-4 rounded-xl ${card.color} text-white shadow-lg group-hover:scale-110 transition-transform`}><card.icon className="w-7 h-7" /></div>
            <div className="flex-1 text-left"><h3 className="text-lg font-bold text-slate-800">{card.title}</h3><p className="text-slate-500 text-sm">{card.sub}</p></div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500" />
          </button>
        ))}
      </div>
    </div>
  );
};
export default Dashboard;