import React, { useState, useEffect } from 'react';
import { Home as HomeIcon, Users, History as HistoryIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

import { AppView, AttendanceRecord, Sewadar } from './types';
import { Splash } from './views/Splash';
import { Home } from './views/Home';
import { Team } from './views/Team';
import { History } from './views/History';
import { supabase } from './utils/supabaseClient';

export default function App() {
  const [view, setView] = useState<AppView>(AppView.SPLASH);
  const [loading, setLoading] = useState(true);
  
  // App State
  const [sewadars, setSewadars] = useState<Sewadar[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [currentDate, setCurrentDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Fetch Data from Supabase
  const fetchData = async () => {
    try {
      // Fetch Sewadars
      const { data: sewadarsData, error: sewadarsError } = await supabase
        .from('sewadars')
        .select('*')
        .order('name');
      
      if (sewadarsError) throw sewadarsError;
      if (sewadarsData) setSewadars(sewadarsData);

      // Fetch Attendance Records
      const { data: recordsData, error: recordsError } = await supabase
        .from('attendance_records')
        .select('*')
        .order('created_at', { ascending: true });

      if (recordsError) throw recordsError;
      if (recordsData) {
        // Map Supabase fields to our Types (if casing differs, otherwise direct map)
        const mappedRecords: AttendanceRecord[] = recordsData.map((r: any) => ({
          id: r.id,
          sewadarId: r.sewadar_id,
          sewadarName: r.sewadar_name,
          counter: r.counter,
          date: r.date,
          startTime: r.start_time,
          endTime: r.end_time
        }));
        setRecords(mappedRecords);
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error connecting to the database. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Load on Mount
  useEffect(() => {
    fetchData();
  }, []);

  // --- Actions (Now Async with Supabase) ---

  const handleAddMember = async (name: string) => {
    try {
      const { data, error } = await supabase
        .from('sewadars')
        .insert([{ name }])
        .select()
        .single();

      if (error) throw error;
      if (data) {
        setSewadars(prev => [data, ...prev].sort((a,b) => a.name.localeCompare(b.name)));
      }
    } catch (error) {
      console.error('Error adding member:', error);
      alert('Failed to add member.');
    }
  };

  const handleRemoveMember = async (id: string) => {
    try {
      const { error } = await supabase
        .from('sewadars')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setSewadars(prev => prev.filter(s => s.id !== id));
    } catch (error) {
      console.error('Error removing member:', error);
      alert('Failed to remove member.');
    }
  };

  const handleUpdateMember = async (id: string, newName: string) => {
    try {
      const { error } = await supabase
        .from('sewadars')
        .update({ name: newName })
        .eq('id', id);

      if (error) throw error;
      setSewadars(prev => prev.map(s => s.id === id ? { ...s, name: newName } : s));
    } catch (error) {
      console.error('Error updating member:', error);
      alert('Failed to update member.');
    }
  };

  const handleAddEntry = async (sewadarId: string, counter: string, startTime: string, endTime?: string) => {
    const sewadar = sewadars.find(s => s.id === sewadarId);
    if (!sewadar) return;

    const newRecordPayload = {
      sewadar_id: sewadarId,
      sewadar_name: sewadar.name,
      counter,
      date: currentDate,
      start_time: startTime,
      end_time: endTime || null
    };

    try {
      const { data, error } = await supabase
        .from('attendance_records')
        .insert([newRecordPayload])
        .select()
        .single();

      if (error) throw error;
      if (data) {
        const newRecord: AttendanceRecord = {
          id: data.id,
          sewadarId: data.sewadar_id,
          sewadarName: data.sewadar_name,
          counter: data.counter,
          date: data.date,
          startTime: data.start_time,
          endTime: data.end_time || undefined
        };
        setRecords(prev => [...prev, newRecord]);
      }
    } catch (error) {
      console.error('Error adding entry:', error);
      alert('Failed to mark attendance.');
    }
  };

  const handleMarkOut = async (recordId: string, endTime: string) => {
    try {
      const { error } = await supabase
        .from('attendance_records')
        .update({ end_time: endTime })
        .eq('id', recordId);

      if (error) throw error;
      setRecords(prev => prev.map(r => r.id === recordId ? { ...r, endTime } : r));
    } catch (error) {
      console.error('Error marking out:', error);
      alert('Failed to mark out.');
    }
  };

  const currentRecords = records.filter(r => r.date === currentDate);

  if (view === AppView.SPLASH) {
    return <Splash onEnter={() => setView(AppView.HOME)} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex justify-center">
      <div className="w-full max-w-lg bg-white sm:shadow-xl sm:my-8 sm:rounded-[3rem] overflow-hidden h-[100dvh] sm:h-[800px] relative flex flex-col">
        
        {/* Top Header Bar */}
        <div className="bg-brand-600 text-white px-8 py-6 flex justify-between items-center shadow-lg z-20 flex-none">
           <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-brand-600 font-bold text-lg shadow-inner">JS</div>
             <span className="font-bold text-2xl tracking-wide">JalpanSewa</span>
           </div>
           <div className="flex gap-2 opacity-80 text-sm font-medium">
             {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
             ) : (
               <>
                 <div className="w-2 h-2 rounded-full bg-green-400 mt-1.5 animate-pulse"></div>
                 <span>Sync</span>
               </>
             )}
           </div>
        </div>

        {/* Main Content Area */}
        <div className={`flex-1 relative w-full flex flex-col ${view === AppView.TEAM ? 'overflow-hidden' : 'overflow-y-auto no-scrollbar'} bg-gray-50`}>
          <div className="flex-1 flex flex-col min-h-0">
            {loading && sewadars.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
                <p className="text-sm font-medium">Loading Data...</p>
              </div>
            ) : (
              <>
                {view === AppView.HOME && (
                  <Home 
                    currentDate={currentDate}
                    setCurrentDate={setCurrentDate}
                    todayRecords={currentRecords}
                    allSewadars={sewadars}
                    onAddEntry={handleAddEntry}
                    onMarkOut={handleMarkOut}
                  />
                )}
                {view === AppView.TEAM && (
                  <Team 
                    members={sewadars} 
                    onAddMember={handleAddMember}
                    onRemoveMember={handleRemoveMember}
                    onUpdateMember={handleUpdateMember}
                  />
                )}
                {view === AppView.HISTORY && (
                  <History allRecords={records} />
                )}
              </>
            )}
          </div>

          {/* Bottom Navigation */}
          <div className="flex justify-center py-6 shrink-0 z-30 pointer-events-none mt-auto">
             <div className="bg-white/95 backdrop-blur-md p-1.5 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 flex items-center gap-1 pointer-events-auto">
               <NavButton 
                 active={view === AppView.HOME} 
                 onClick={() => setView(AppView.HOME)} 
                 icon={<HomeIcon size={20} strokeWidth={2.5} />} 
                 label="Home"
               />
               <NavButton 
                 active={view === AppView.TEAM} 
                 onClick={() => setView(AppView.TEAM)} 
                 icon={<Users size={20} strokeWidth={2.5} />} 
                 label="Sewadars" 
               />
               <NavButton 
                 active={view === AppView.HISTORY}
                 onClick={() => setView(AppView.HISTORY)}
                 icon={<HistoryIcon size={20} strokeWidth={2.5} />} 
                 label="History"
               />
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}

const NavButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-300 font-bold text-sm ${
      active 
        ? 'bg-brand-600 text-white shadow-lg shadow-brand-200 transform scale-105' 
        : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
    }`}
  >
    {icon}
    {active && <span>{label}</span>}
  </button>
);