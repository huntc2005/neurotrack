
import React, { useState } from 'react';
import { ActivityLog } from '../types';
import { Activity, Smile, Accessibility, Calendar, TrendingUp, Brain, Trophy, Utensils } from 'lucide-react';

interface ActivityHistoryProps {
  onBack: () => void;
  logs: ActivityLog[];
}

const ActivityHistory: React.FC<ActivityHistoryProps> = ({ onBack, logs }) => {
  const [filter, setFilter] = useState<'ALL' | 'TREMOR' | 'FACE' | 'REHAB' | 'NUTRITION' | 'COGNITIVE' | 'MEMORY'>('ALL');

  const filteredLogs = logs.filter(log => filter === 'ALL' || log.type === filter);

  // Helper to format date
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const getIcon = (type: string) => {
    switch (type) {
        case 'TREMOR': return <Activity className="w-5 h-5 text-emerald-600" />;
        case 'FACE': return <Smile className="w-5 h-5 text-blue-600" />;
        case 'REHAB': return <Accessibility className="w-5 h-5 text-purple-600" />;
        case 'NUTRITION': return <Utensils className="w-5 h-5 text-orange-600" />;
        case 'COGNITIVE': return <Trophy className="w-5 h-5 text-yellow-600" />;
        case 'MEMORY': return <Brain className="w-5 h-5 text-pink-600" />;
        default: return <Activity className="w-5 h-5" />;
    }
  };

  const getLabel = (type: string) => {
      switch (type) {
          case 'TREMOR': return 'Kiểm tra Run tay';
          case 'FACE': return 'Kiểm tra Cơ mặt';
          case 'REHAB': return 'Vật lý trị liệu';
          case 'NUTRITION': return 'Dinh dưỡng';
          case 'COGNITIVE': return 'Trò chơi tư duy';
          case 'MEMORY': return 'Luyện trí nhớ';
          default: return type;
      }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4 mb-4">
        <button onClick={onBack} className="text-emerald-600 font-bold hover:underline">← Quay lại</button>
        <h2 className="text-2xl font-bold text-slate-800">Nhật Ký Hoạt Động</h2>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
              <div className="bg-emerald-100 p-3 rounded-full text-emerald-600"><Calendar className="w-6 h-6"/></div>
              <div>
                  <p className="text-slate-500 text-sm">Tổng số lần đo</p>
                  <p className="text-2xl font-black text-slate-800">{logs.length}</p>
              </div>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
              <div className="bg-blue-100 p-3 rounded-full text-blue-600"><TrendingUp className="w-6 h-6"/></div>
              <div>
                  <p className="text-slate-500 text-sm">Chỉ số trung bình</p>
                  <p className="text-lg font-bold text-slate-800">Ổn định</p>
              </div>
          </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 overflow-x-auto pb-2">
          {['ALL', 'TREMOR', 'FACE', 'REHAB', 'NUTRITION', 'COGNITIVE', 'MEMORY'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-colors ${
                    filter === f 
                    ? 'bg-emerald-600 text-white shadow-md' 
                    : 'bg-white text-slate-500 hover:bg-slate-100'
                }`}
              >
                  {f === 'ALL' ? 'Tất cả' : getLabel(f)}
              </button>
          ))}
      </div>

      {/* Chart Visualization (Simple Bars) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-6">Biểu đồ tiến độ gần đây</h3>
          <div className="space-y-4">
              {filteredLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-slate-500">
                          <span>{formatDate(log.date)}</span>
                          <span>
                            {log.type === 'REHAB' ? `${log.reps} reps` : 
                             log.score ? `${log.score}/100` : 
                             log.type === 'COGNITIVE' || log.type === 'MEMORY' ? 'Hoàn thành' : ''}
                          </span>
                      </div>
                      <div className="flex items-center space-x-3">
                          <div className="w-8">{getIcon(log.type)}</div>
                          <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                    log.type === 'TREMOR' ? 'bg-emerald-500' : 
                                    log.type === 'FACE' ? 'bg-blue-500' : 
                                    log.type === 'REHAB' ? 'bg-purple-500' : 
                                    log.type === 'NUTRITION' ? 'bg-orange-500' :
                                    log.type === 'COGNITIVE' ? 'bg-yellow-500' :
                                    'bg-pink-500'
                                }`} 
                                style={{ width: log.type === 'REHAB' ? `${Math.min((log.reps || 0) * 5, 100)}%` : `${log.score || 100}%` }}
                              ></div>
                          </div>
                      </div>
                  </div>
              ))}
              {filteredLogs.length === 0 && (
                  <p className="text-center text-slate-400 italic">Chưa có dữ liệu cho mục này.</p>
              )}
          </div>
      </div>

      {/* Detailed Log List */}
      <div className="space-y-4">
          {filteredLogs.map((log) => (
              <div key={log.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-center space-x-4">
                      <div className={`p-3 rounded-full ${
                          log.type === 'TREMOR' ? 'bg-emerald-50 text-emerald-600' : 
                          log.type === 'FACE' ? 'bg-blue-50 text-blue-600' : 
                          log.type === 'REHAB' ? 'bg-purple-50 text-purple-600' :
                          log.type === 'NUTRITION' ? 'bg-orange-50 text-orange-600' :
                          log.type === 'COGNITIVE' ? 'bg-yellow-50 text-yellow-600' :
                          'bg-pink-50 text-pink-600'
                      }`}>
                          {getIcon(log.type)}
                      </div>
                      <div>
                          <h4 className="font-bold text-slate-800">{getLabel(log.type)}</h4>
                          <p className="text-xs text-slate-500">{formatDate(log.date)}</p>
                      </div>
                  </div>
                  <div className="text-right">
                      {log.type === 'REHAB' ? (
                          <div className="text-lg font-black text-purple-600">{log.reps} lần</div>
                      ) : log.score !== undefined ? (
                          <div className={`text-lg font-black ${
                              (log.score || 0) >= 80 ? 'text-emerald-600' : 
                              (log.score || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                              {log.score}đ
                          </div>
                      ) : (
                          <div className="text-sm font-bold text-slate-600">Ghi chú</div>
                      )}
                      <p className="text-xs font-medium text-slate-500 max-w-[120px] truncate">{log.note}</p>
                  </div>
              </div>
          ))}
      </div>
    </div>
  );
};

export default ActivityHistory;