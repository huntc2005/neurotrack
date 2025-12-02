
import React from 'react';
import { ViewState } from '../types';
import { Home, Activity, Smile, Pill, Utensils, Mic, Menu, X, Accessibility, CalendarClock } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const navItems = [
    { id: 'HOME', label: 'Trang chủ', icon: Home },
    { id: 'HISTORY', label: 'Nhật ký', icon: CalendarClock },
    { id: 'TREMOR', label: 'Kiểm tra Run', icon: Activity },
    { id: 'FACE', label: 'Cơ mặt', icon: Smile },
    { id: 'REHAB', label: 'Vật lý trị liệu', icon: Accessibility },
    { id: 'MEDICINE', label: 'Thuốc', icon: Pill },
    { id: 'NUTRITION', label: 'Dinh dưỡng', icon: Utensils },
    { id: 'ASSISTANT', label: 'Trợ lý ảo', icon: Mic },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-emerald-700 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between p-4 border-b border-emerald-600">
          <div className="flex items-center space-x-2">
            <Activity className="w-8 h-8 text-emerald-300" />
            <span className="text-xl font-bold">NeuroTrack</span>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-1 rounded hover:bg-emerald-600"><X className="w-6 h-6" /></button>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { onNavigate(item.id as ViewState); setIsSidebarOpen(false); }}
              className={`flex items-center w-full px-4 py-3 rounded-lg transition-colors ${currentView === item.id ? 'bg-white text-emerald-800 font-bold shadow' : 'hover:bg-emerald-600 text-emerald-50'}`}
            >
              <item.icon className="w-5 h-5 mr-3" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="lg:hidden bg-white shadow-sm p-4 flex items-center justify-between z-10">
          <div className="flex items-center space-x-2"><Activity className="w-6 h-6 text-emerald-600" /><span className="text-lg font-bold text-emerald-800">NeuroTrack</span></div>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-emerald-700"><Menu className="w-6 h-6" /></button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50 pb-24 lg:pb-8">
          <div className="max-w-5xl mx-auto h-full">{children}</div>
        </main>

        {currentView !== 'ASSISTANT' && (
            <button onClick={() => onNavigate('ASSISTANT')} className="lg:hidden fixed bottom-6 right-6 bg-emerald-600 text-white p-4 rounded-full shadow-lg z-40"><Mic className="w-8 h-8" /></button>
        )}
      </div>
    </div>
  );
};