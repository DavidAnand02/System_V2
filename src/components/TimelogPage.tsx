
import React, { useState, useMemo, useEffect } from 'react';
import { TimelogData, TimelogTag, TagConfig } from '../types';
import { ICONS } from '../constants';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

import { usePlayer } from '../contexts/PlayerContext';

interface TimelogPageProps {
  onBack: () => void;
}

type TimeScale = 'day' | 'week' | 'month' | 'year';
type PlotType = 'density' | 'distribution';

const PRESET_COLORS = [
  '#06b6d4', '#10b981', '#8b5cf6', '#f43f5e', 
  '#f59e0b', '#3b82f6', '#ec4899', '#ffffff', 
  '#94a3b8', '#fb7185', '#2dd4bf', '#a78bfa'
];

const TimelogPage: React.FC<TimelogPageProps> = ({ onBack }) => {
  const { timelog, setTimelog, tagConfigs, setTagConfigs } = usePlayer();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDaySelected, setIsDaySelected] = useState(true);
  const [selectedTagId, setSelectedTagId] = useState<string>(tagConfigs[0]?.id || '');
  const [timeScale, setTimeScale] = useState<TimeScale>('month');
  const [pulseScale, setPulseScale] = useState<TimeScale>('month');
  const [plotType, setPlotType] = useState<PlotType>('density');
  
  // Day Window Settings
  const [dayStart, setDayStart] = useState(() => Number(localStorage.getItem('sys_day_start') || 7));
  const [dayEnd, setDayEnd] = useState(() => Number(localStorage.getItem('sys_day_end') || 22));

  // Modals
  const [confirmClear, setConfirmClear] = useState<{ type: 'day' | 'month', key?: string } | null>(null);
  const [editingTag, setEditingTag] = useState<TagConfig | null>(null);
  const [isAddingTag, setIsAddingTag] = useState(false);

  useEffect(() => {
    localStorage.setItem('sys_day_start', dayStart.toString());
    localStorage.setItem('sys_day_end', dayEnd.toString());
  }, [dayStart, dayEnd]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const changeMonth = (delta: number) => {
    const today = new Date();
    const targetDate = new Date(year, month + delta, 1);
    
    // If navigating to the current month, default to today
    if (targetDate.getMonth() === today.getMonth() && targetDate.getFullYear() === today.getFullYear()) {
      setCurrentDate(today);
    } else {
      // Otherwise preserve the day if possible
      const lastDayOfTarget = new Date(year, month + delta + 1, 0).getDate();
      const nextDay = Math.min(currentDate.getDate(), lastDayOfTarget);
      setCurrentDate(new Date(year, month + delta, nextDay));
    }
  };

  const toggleBlock = (day: number, hour: number) => {
    const dateKey = `${year}-${month}-${day}`;
    setTimelog(prev => {
      const dayData = prev[dateKey] || {};
      const currentTagId = dayData[hour] || '';
      const nextTagId = currentTagId === selectedTagId ? '' : selectedTagId;
      
      return {
        ...prev,
        [dateKey]: {
          ...dayData,
          [hour]: nextTagId
        }
      };
    });
  };

  const getHourLabel = (h: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH}${period}`;
  };

  const isToday = (day: number) => {
    const today = new Date();
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
  };

  const handleSaveTag = (tag: TagConfig) => {
    if (isAddingTag) {
      setTagConfigs(prev => [...prev, tag]);
    } else {
      setTagConfigs(prev => prev.map(t => t.id === tag.id ? tag : t));
    }
    setEditingTag(null);
    setIsAddingTag(false);
  };

  const handleDeleteTag = (id: string) => {
    setTagConfigs(prev => prev.filter(t => t.id !== id));
    setEditingTag(null);
  };

  const handleClearDay = (key: string) => {
    setTimelog(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setConfirmClear(null);
  };

  const handleClearMonth = () => {
    setTimelog(prev => {
      const next = { ...prev };
      const prefix = `${year}-${month}-`;
      Object.keys(next).forEach(key => {
        if (key.startsWith(prefix)) {
          delete next[key];
        }
      });
      return next;
    });
    setConfirmClear(null);
  };

  // --- ANALYTICS CALCULATIONS ---

  const heatmapData = useMemo(() => {
    const results = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      tags: {} as Record<string, number>,
      total: 0
    }));

    const processDate = (d: Date) => {
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const dayData = timelog[key];
      if (dayData) {
        Object.entries(dayData).forEach(([hour, tagId]) => {
          const h = Number(hour);
          if (tagId && results[h]) {
            const tid = tagId as string;
            results[h].tags[tid] = (results[h].tags[tid] || 0) + 1;
            results[h].total++;
          }
        });
      }
    };

    if (timeScale === 'day') {
      if (isDaySelected) processDate(currentDate);
    } else if (timeScale === 'week') {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - (start.getDay() === 0 ? 6 : start.getDay() - 1));
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(d.getDate() + i);
        processDate(d);
      }
    } else if (timeScale === 'month') {
      const days = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= days; i++) processDate(new Date(year, month, i));
    } else if (timeScale === 'year') {
      for (let m = 0; m < 12; m++) {
        const days = new Date(year, m + 1, 0).getDate();
        for (let i = 1; i <= days; i++) processDate(new Date(year, m, i));
      }
    }

    return results;
  }, [timelog, currentDate, isDaySelected, timeScale, year, month]);

  const distributionData = useMemo(() => {
    const counts: Record<string, number> = {};
    let grandTotal = 0;
    heatmapData.forEach(h => {
      Object.entries(h.tags).forEach(([tagId, count]) => {
        const c = count as number;
        counts[tagId] = (counts[tagId] || 0) + c;
        grandTotal += c;
      });
    });
    return { counts, total: grandTotal };
  }, [heatmapData]);

  const systemicAutopsy = useMemo(() => {
    if (distributionData.total === 0) {
      return timeScale === 'day' && !isDaySelected 
        ? "Select a day to perform systemic autopsy." 
        : "Insufficient log data to perform systemic autopsy.";
    }

    // Find peak hour
    const peakHourData = [...heatmapData].sort((a, b) => b.total - a.total)[0];
    const peakTimeLabel = getHourLabel(peakHourData.hour);

    // Find dominant tag overall for this timescale
    const dominantTagId = Object.entries(distributionData.counts)
      .sort((a, b) => (b[1] as number) - (a[1] as number))[0][0];
    
    const config = tagConfigs.find(t => t.id === dominantTagId);
    const tagLabel = config ? config.label.toLowerCase() : "unidentified";
    
    const scaleLabel = timeScale === 'day' ? 'today' : timeScale === 'week' ? 'this week' : timeScale === 'month' ? 'this month' : 'this year';

    return `Most progress occurred around the ${peakTimeLabel} window, primarily driven by ${tagLabel} work ${scaleLabel}.`;
  }, [heatmapData, distributionData, tagConfigs, timeScale]);

  const productivityPulseData = useMemo(() => {
    const data: { label: string, hours: number }[] = [];
    
    const getProductiveHours = (d: Date) => {
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const dayData = timelog[key] || {};
      return Object.values(dayData).filter(tagId => tagId !== '').length;
    };

    if (pulseScale === 'day') {
      // For day view, show hours of the day
      for (let h = 0; h < 24; h++) {
        const key = `${currentDate.getFullYear()}-${currentDate.getMonth()}-${currentDate.getDate()}`;
        const dayData = timelog[key] || {};
        data.push({ label: getHourLabel(h), hours: (isDaySelected && dayData[h]) ? 1 : 0 });
      }
    } else if (pulseScale === 'week') {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - (start.getDay() === 0 ? 6 : start.getDay() - 1));
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(d.getDate() + i);
        data.push({ label: d.toLocaleDateString([], { weekday: 'short' }), hours: getProductiveHours(d) });
      }
    } else if (pulseScale === 'month') {
      const days = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= days; i++) {
        const d = new Date(year, month, i);
        data.push({ label: i.toString(), hours: getProductiveHours(d) });
      }
    } else if (pulseScale === 'year') {
      for (let m = 0; m < 12; m++) {
        let monthHours = 0;
        const days = new Date(year, m + 1, 0).getDate();
        for (let i = 1; i <= days; i++) {
          monthHours += getProductiveHours(new Date(year, m, i));
        }
        data.push({ label: new Date(year, m, 1).toLocaleDateString([], { month: 'short' }), hours: monthHours });
      }
    }

    return data;
  }, [timelog, currentDate, isDaySelected, pulseScale, year, month]);

  const visibleHours = useMemo(() => {
    const hours = [];
    let curr = dayStart;
    while (curr !== dayEnd) {
      hours.push(curr);
      curr = (curr + 1) % 24;
    }
    hours.push(dayEnd);
    return hours;
  }, [dayStart, dayEnd]);

  const handleDayClick = (day: number) => {
    const isSameDay = currentDate.getDate() === day && 
                     currentDate.getMonth() === month && 
                     currentDate.getFullYear() === year;
    
    if (isSameDay && isDaySelected) {
      setIsDaySelected(false);
    } else {
      setCurrentDate(new Date(year, month, day));
      setIsDaySelected(true);
    }
  };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; 
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfWeek }, (_, i) => i);

  return (
    <div className="max-w-6xl w-full space-y-8 animate-in slide-in-from-top duration-500 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="p-2 rounded-lg bg-system-bg-panel border border-system-accent/20 hover:bg-system-accent/10 transition-colors">
            <ICONS.ChevronLeft />
          </button>
          <h1 className="text-3xl font-orbitron system-glow text-system-accent uppercase tracking-tighter">Chronicle</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setConfirmClear({ type: 'month' })}
            className="text-[10px] font-orbitron text-system-text-muted hover:text-red-400 uppercase tracking-widest border border-system-accent/20 px-3 py-1.5 rounded-lg transition-all"
          >
            Purge Month
          </button>
          <div className="flex items-center bg-black/40 p-1 rounded-xl border border-system-accent/20">
            <div className="px-3 py-1 text-[9px] font-orbitron text-system-text-muted uppercase">Window:</div>
            <select 
              value={dayStart} 
              onChange={(e) => setDayStart(Number(e.target.value))}
              className="bg-transparent text-[10px] text-system-accent font-orbitron outline-none cursor-pointer px-1"
            >
              {Array.from({length: 24}).map((_, i) => <option key={i} value={i}>{getHourLabel(i)}</option>)}
            </select>
            <span className="text-system-text-muted mx-1">→</span>
            <select 
              value={dayEnd} 
              onChange={(e) => setDayEnd(Number(e.target.value))}
              className="bg-transparent text-[10px] text-system-accent font-orbitron outline-none cursor-pointer px-1"
            >
              {Array.from({length: 24}).map((_, i) => <option key={i} value={i}>{getHourLabel(i)}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div id="timelog-calendar" className="bg-system-bg-panel p-6 rounded-3xl border border-system-accent/20 shadow-2xl backdrop-blur-md relative">
            <div className="flex items-center justify-between mb-8">
              <button onClick={() => changeMonth(-1)} className="p-2 rounded-lg hover:bg-system-accent/10 text-system-text-muted hover:text-system-accent">
                <ICONS.ChevronLeft />
              </button>
              <h2 className="text-xl font-orbitron text-system-text tracking-widest uppercase">
                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h2>
              <button onClick={() => changeMonth(1)} className="p-2 rounded-lg hover:bg-system-accent/10 text-system-text-muted hover:text-system-accent rotate-180">
                <ICONS.ChevronLeft />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-3">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(dayName => (
                <div key={dayName} className="text-[10px] text-center font-orbitron text-system-text-muted uppercase pb-2">{dayName}</div>
              ))}
              
              {blanks.map(i => <div key={`blank-${i}`} className="aspect-square opacity-5" />)}
              
              {days.map(day => {
                const dateKey = `${year}-${month}-${day}`;
                const blocks = timelog[dateKey] || {};
                const currentDay = isToday(day);
                const isSelected = isDaySelected && currentDate.getDate() === day && currentDate.getMonth() === month && currentDate.getFullYear() === year;

                return (
                  <div key={day} className="relative group">
                    <button 
                      onClick={() => handleDayClick(day)}
                      className={`
                        w-full aspect-square p-1.5 rounded-xl bg-black/40 border transition-all duration-300 relative overflow-hidden
                        ${currentDay 
                          ? 'border-system-accent shadow-[0_0_15px_var(--system-accent-glow)] ring-1 ring-system-accent/20' 
                          : isSelected 
                            ? 'border-system-accent/40 bg-system-accent/5' 
                            : 'border-system-accent/10 hover:border-system-accent/30'}
                      `}
                    >
                      {currentDay && <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-system-accent rounded-bl-lg shadow-[0_0_10px_var(--system-accent-glow)] z-20" />}
                      <div className={`absolute top-1 left-1.5 text-[8px] font-orbitron ${currentDay ? 'text-system-accent' : isSelected ? 'text-system-accent/70' : 'text-system-text-muted'}`}>{day}</div>
                      
                      <div className="grid grid-cols-4 grid-rows-4 gap-0.5 h-full w-full pt-3">
                        {visibleHours.slice(0, 16).map((h) => {
                          const tagId = blocks[h];
                          const config = tagConfigs.find(t => t.id === tagId);
                          return (
                            <div
                              key={h}
                              title={`${getHourLabel(h)}: ${config ? config.label : 'Vacant'}`}
                              onClick={(e) => { e.stopPropagation(); toggleBlock(day, h); }}
                              style={{ backgroundColor: config ? config.color : 'rgba(var(--system-accent-rgb), 0.1)' }}
                              className="w-full h-full rounded-[1px] cursor-pointer hover:brightness-150 transition-all hover:scale-150 hover:z-30 shadow-sm"
                            />
                          );
                        })}
                      </div>
                    </button>
                    <button 
                      onClick={() => setConfirmClear({ type: 'day', key: dateKey })}
                      className="absolute -top-1 -right-1 p-1 bg-system-bg-panel border border-system-accent/20 rounded-full text-system-text-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity z-30"
                    >
                      <ICONS.Trash />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Restored Autopsy Insight Section */}
          <div className="bg-black/40 border border-system-accent/10 p-5 rounded-2xl flex items-start gap-4 backdrop-blur-md">
             <div className="p-2.5 bg-system-accent/10 rounded-lg text-system-accent relative">
               <ICONS.Info />
               <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-system-accent rounded-full animate-ping opacity-75"></div>
             </div>
             <div className="space-y-1">
               <h4 className="text-[10px] font-orbitron text-system-text-muted uppercase tracking-widest">{timeScale} Autopsy Insight</h4>
               <p className="text-sm text-system-accent font-light italic leading-relaxed">
                 "{systemicAutopsy}"
               </p>
             </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <section id="timelog-contexts" className="bg-system-bg-panel p-6 rounded-3xl border border-system-accent/10 backdrop-blur-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-orbitron text-system-text-muted uppercase tracking-widest flex items-center gap-2">
                <ICONS.Sword /> Matrix Contexts
              </h3>
              <button 
                onClick={() => { setIsAddingTag(true); setEditingTag({ id: Date.now().toString(), label: '', color: '#06b6d4', description: '' }); }}
                className="text-[9px] text-system-accent font-orbitron hover:underline"
              >
                + NEW CONTEXT
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {tagConfigs.map((data) => (
                <div key={data.id} className="flex gap-2">
                  <button
                    onClick={() => setSelectedTagId(data.id)}
                    className={`
                      flex-1 flex flex-col items-start gap-1 p-3 rounded-xl border transition-all text-left relative overflow-hidden
                      ${selectedTagId === data.id ? 'bg-black/40 border-system-accent/50 shadow-lg' : 'bg-black/20 border-system-accent/10 opacity-60 hover:opacity-100'}
                    `}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-sm shadow-sm" style={{ backgroundColor: data.color }} />
                      <div className={`text-[10px] font-orbitron uppercase ${selectedTagId === data.id ? 'text-system-accent' : 'text-system-text'}`}>{data.label}</div>
                    </div>
                    <div className="text-[8px] text-system-text-muted font-light truncate w-full">{data.description}</div>
                  </button>
                  <button 
                    onClick={() => { setIsAddingTag(false); setEditingTag(data); }}
                    className="p-3 bg-black/40 border border-system-accent/10 rounded-xl text-system-text-muted hover:text-system-accent"
                  >
                    <ICONS.Info />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section id="timelog-analytics" className="bg-system-bg-panel p-6 rounded-3xl border border-system-accent/10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-6">
              <div className="flex bg-black/40 p-0.5 rounded-lg border border-system-accent/20">
                <button onClick={() => setPlotType('density')} className={`px-3 py-1 rounded-md text-[8px] font-orbitron uppercase transition-all ${plotType === 'density' ? 'bg-system-accent text-system-bg-base' : 'text-system-text-muted'}`}>Density</button>
                <button onClick={() => setPlotType('distribution')} className={`px-3 py-1 rounded-md text-[8px] font-orbitron uppercase transition-all ${plotType === 'distribution' ? 'bg-system-accent text-system-bg-base' : 'text-system-text-muted'}`}>Split</button>
              </div>
              <div className="flex bg-black/40 p-0.5 rounded-lg border border-system-accent/20">
                {(['day', 'week', 'month', 'year'] as TimeScale[]).map(scale => (
                  <button 
                    key={scale}
                    onClick={() => setTimeScale(scale)}
                    className={`px-2 py-1 rounded-md text-[8px] font-orbitron uppercase transition-all ${timeScale === scale ? 'text-system-accent' : 'text-system-text-muted'}`}
                  >
                    {scale}
                  </button>
                ))}
              </div>
            </div>

            {plotType === 'density' ? (
              <div id="timelog-heatmap" className="space-y-2">
                {visibleHours.map((h) => {
                  const data = heatmapData[h];
                  const maxTotal = Math.max(...heatmapData.map(d => d.total), 1);
                  const barWidth = (data.total / maxTotal) * 100;
                  
                  let gradientParts: string[] = [];
                  let currentPos = 0;
                  Object.entries(data.tags).forEach(([tagId, count]) => {
                    const config = tagConfigs.find(t => t.id === tagId);
                    const c = count as number;
                    if (config && c > 0 && data.total > 0) {
                      const percentage = (c / data.total) * 100;
                      gradientParts.push(`${config.color} ${currentPos}%`);
                      currentPos += percentage;
                      gradientParts.push(`${config.color} ${currentPos}%`);
                    }
                  });

                  return (
                    <div key={h} className="flex items-center gap-3 group">
                      <span className="text-[8px] font-orbitron text-system-text-muted w-8 text-right group-hover:text-system-accent transition-colors">{getHourLabel(h)}</span>
                      <div className="flex-1 h-2.5 bg-black/20 rounded-full overflow-hidden border border-system-accent/10 relative">
                        <div 
                          className="h-full transition-all duration-700" 
                          style={{ width: `${barWidth}%`, background: gradientParts.length > 0 ? `linear-gradient(to right, ${gradientParts.join(', ')})` : 'transparent' }} 
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in">
                {tagConfigs.map((info) => {
                  const count = distributionData.counts[info.id] || 0;
                  const total = distributionData.total;
                  const percentage = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div key={info.id} className="space-y-1.5">
                      <div className="flex justify-between items-center text-[9px] font-orbitron uppercase tracking-widest text-system-text-muted">
                        <span>{info.label}</span>
                        <span className="text-system-text">{Math.round(percentage)}% ({count}h)</span>
                      </div>
                      <div className="h-1.5 bg-black/40 rounded-full border border-system-accent/10 overflow-hidden">
                        <div className="h-full transition-all duration-1000" style={{ width: `${percentage}%`, backgroundColor: info.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Productivity Pulse Chart */}
      <section id="timelog-pulse" className="bg-system-bg-panel p-8 rounded-3xl border border-system-accent/10 backdrop-blur-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h3 className="text-sm font-orbitron text-system-text-muted uppercase tracking-widest flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              Productivity Pulse
            </h3>
            <div className="flex bg-black/40 p-0.5 rounded-lg border border-system-accent/20">
              {(['day', 'week', 'month', 'year'] as TimeScale[]).map(scale => (
                <button 
                  key={scale}
                  onClick={() => setPulseScale(scale)}
                  className={`px-3 py-1 rounded-md text-[8px] font-orbitron uppercase transition-all ${pulseScale === scale ? 'bg-system-accent text-system-bg-base' : 'text-system-text-muted hover:text-system-text'}`}
                >
                  {scale}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[10px] font-orbitron text-system-accent uppercase tracking-widest">
            {pulseScale === 'day' ? 'Hourly Activity' : pulseScale === 'year' ? 'Monthly Output' : 'Daily Output'}
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <BarChart data={productivityPulseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--system-accent-rgb), 0.1)" vertical={false} />
              <XAxis 
                dataKey="label" 
                stroke="var(--system-text-muted)" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: 'var(--system-text-muted)', fontStyle: 'italic' }}
              />
              <YAxis 
                stroke="var(--system-text-muted)" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: 'var(--system-text-muted)' }}
              />
              <Tooltip 
                cursor={{ fill: 'rgba(var(--system-accent-rgb), 0.1)' }}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length && payload[0].value > 0) {
                    return (
                      <div className="bg-system-bg-panel border border-system-accent/20 p-3 rounded-xl shadow-2xl">
                        <p className="text-[10px] font-orbitron text-system-text-muted uppercase mb-1">{label}</p>
                        <p className="text-sm font-orbitron text-system-accent">{payload[0].value}h</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="hours" 
                radius={[4, 4, 0, 0]}
                animationDuration={1500}
              >
                {productivityPulseData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.hours > 0 ? 'var(--system-accent)' : 'transparent'} 
                    fillOpacity={entry.hours > 0 ? 0.8 : 0}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          <div className="bg-black/40 p-4 rounded-2xl border border-system-accent/10">
            <div className="text-[8px] font-orbitron text-system-text-muted uppercase mb-1">Total Output</div>
            <div className="text-xl font-orbitron text-system-accent">
              {productivityPulseData.reduce((acc, curr) => acc + curr.hours, 0)}h
            </div>
          </div>
          <div className="bg-black/40 p-4 rounded-2xl border border-system-accent/10">
            <div className="text-[8px] font-orbitron text-system-text-muted uppercase mb-1">Peak Performance</div>
            <div className="text-xl font-orbitron text-emerald-400">
              {Math.max(...productivityPulseData.map(d => d.hours))}h
            </div>
          </div>
          <div className="bg-black/40 p-4 rounded-2xl border border-system-accent/10">
            <div className="text-[8px] font-orbitron text-system-text-muted uppercase mb-1">Average Intensity</div>
            <div className="text-xl font-orbitron text-indigo-400">
              {(productivityPulseData.reduce((acc, curr) => acc + curr.hours, 0) / productivityPulseData.length).toFixed(1)}h
            </div>
          </div>
        </div>
      </section>

      {/* Tag Editor Modal */}
      {editingTag && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in">
          <div className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest">{isAddingTag ? 'New Context' : 'Edit Context'}</h3>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Label" 
                value={editingTag.label ?? ''} 
                onChange={e => setEditingTag({...editingTag, label: e.target.value})}
                className="w-full bg-black/40 border border-system-accent/20 rounded-xl px-4 py-2 text-sm text-system-text font-orbitron"
              />
              <textarea 
                placeholder="Description" 
                value={editingTag.description ?? ''} 
                onChange={e => setEditingTag({...editingTag, description: e.target.value})}
                className="w-full bg-black/40 border border-system-accent/20 rounded-xl px-4 py-2 text-xs text-system-text-muted h-20 resize-none"
              />
              <div>
                <label className="text-[10px] text-system-text-muted font-orbitron mb-2 block uppercase tracking-tighter">Spectral Signature</label>
                <div className="grid grid-cols-6 gap-2">
                  {PRESET_COLORS.map(c => (
                    <button 
                      key={c}
                      onClick={() => setEditingTag({...editingTag, color: c})}
                      className={`aspect-square rounded-md border-2 transition-all ${editingTag.color === c ? 'border-system-text scale-110 shadow-lg' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <button onClick={() => handleSaveTag(editingTag)} className="w-full py-3 bg-system-accent text-system-bg-base font-orbitron text-xs rounded-xl hover:bg-system-accent/80">AUTHORIZE CHANGES</button>
              {!isAddingTag && (
                <button onClick={() => handleDeleteTag(editingTag.id)} className="text-red-400 text-[10px] font-orbitron uppercase py-2">Purge Context</button>
              )}
              <button onClick={() => setEditingTag(null)} className="text-system-text-muted text-[10px] font-orbitron uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in">
          <div className="bg-system-bg-panel border border-red-500/50 p-8 rounded-3xl max-w-sm w-full shadow-2xl space-y-6 text-center">
            <div className="p-3 bg-red-500/10 rounded-full w-fit mx-auto text-red-400"><ICONS.Trash /></div>
            <h3 className="text-lg font-orbitron text-system-text uppercase tracking-widest">Authorize Purge</h3>
            <p className="text-xs text-system-text-muted font-light">Confirm irreversible data removal.</p>
            <div className="flex flex-col space-y-3">
              <button onClick={() => confirmClear.type === 'day' ? handleClearDay(confirmClear.key!) : handleClearMonth()} className="w-full py-3 bg-red-500 text-white font-orbitron text-xs rounded-xl">CONFIRM</button>
              <button onClick={() => setConfirmClear(null)} className="w-full py-3 bg-black/40 text-system-text-muted font-orbitron text-xs rounded-xl border border-system-accent/20">ABORT</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimelogPage;
