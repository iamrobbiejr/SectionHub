import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  CalendarCheck, 
  CheckCircle2, 
  XCircle, 
  Users, 
  Calendar, 
  Search, 
  ChevronRight, 
  Save, 
  AlertCircle,
  FileBarChart
} from 'lucide-react';
import { format } from 'date-fns';

export default function Attendance() {
  const [events, setEvents] = useState([]);
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState({}); // { memberId: 'present' | 'absent' }
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ present: 0, absent: 0 });

  useEffect(() => {
    fetchData();
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchData() {
    try {
      setLoading(true);
      const [eventsRes, membersRes] = await Promise.all([
        supabase.from('events').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('full_name', { ascending: true })
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (membersRes.error) throw membersRes.error;

      setEvents(eventsRes.data || []);
      setMembers(membersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchEventAttendance(eventId) {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('event_id', eventId);

      if (error) throw error;
      
      const attMap = {};
      data.forEach(a => {
        attMap[a.user_id] = a.status;
      });
      setAttendance(attMap);
      calculateStats(attMap);
    } catch (error) {
      console.error('Error fetching attendance:', error.message);
    }
  }

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setAttendance({});
    fetchEventAttendance(event.id);
  };

  const toggleStatus = (memberId, status) => {
    if (!user) return;
    const newAtt = { ...attendance, [memberId]: status };
    setAttendance(newAtt);
    calculateStats(newAtt);
  };

  const calculateStats = (attMap) => {
    const present = Object.values(attMap).filter(v => v === 'present').length;
    const absent = Object.values(attMap).filter(v => v === 'absent').length;
    setStats({ present, absent });
  };

  async function handleSave() {
    if (!user || !selectedEvent) return;
    setSaving(true);

    try {
      const inserts = Object.entries(attendance).map(([memberId, status]) => ({
        user_id: memberId,
        event_id: selectedEvent.id,
        status,
        marked_by: user.id
      }));

      // In Supabase, we use upsert with onConflict if unique constraint exists
      // The schema has unique(user_id, event_id).
      const { error } = await supabase
        .from('attendance')
        .upsert(inserts, { onConflict: 'user_id,event_id' });

      if (error) throw error;
      alert('Attendance saved successfully!');
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Attendance Tracking</h1>
          <p className="text-slate-500 mt-1">Mark and view attendance for midweek services and section events</p>
        </div>
        {selectedEvent && user && (
           <button 
             onClick={handleSave}
             disabled={saving}
             className="btn-primary flex items-center gap-2"
           >
             {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <Save className="w-5 h-5" />}
             Save Attendance
           </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Events Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Select Event</h2>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-2">
            {loading ? (
              Array(3).fill(0).map((_, i) => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse"></div>)
            ) : events.length > 0 ? (
              events.map((event) => (
                <button
                  key={event.id}
                  onClick={() => handleSelectEvent(event)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                    selectedEvent?.id === event.id 
                      ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                      : 'bg-white border-slate-100 hover:border-primary/20 hover:shadow-md'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className={`font-bold truncate ${selectedEvent?.id === event.id ? 'text-white' : 'text-slate-900'}`}>{event.title}</p>
                    <p className={`text-xs mt-1 flex items-center gap-1.5 ${selectedEvent?.id === event.id ? 'text-blue-100' : 'text-slate-400'}`}>
                      <Calendar className="w-3.5 h-3.5" />
                      {format(new Date(event.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${selectedEvent?.id === event.id ? 'text-white/50' : 'text-slate-300'}`} />
                </button>
              ))
            ) : (
              <p className="text-slate-400 italic text-sm text-center py-10">No events found.</p>
            )}
          </div>
        </div>

        {/* Attendance Marking Area */}
        <div className="lg:col-span-8">
          {!selectedEvent ? (
            <div className="h-[60vh] flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center animate-in">
                <CalendarCheck className="w-16 h-16 text-slate-200 mb-4" />
                <h3 className="text-xl font-bold text-slate-700">Ready to track attendance?</h3>
                <p className="text-slate-500 mt-2 max-w-xs">Select an event from the sidebar to begin marking attendance for members.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in">
              {/* Stats Bar */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                 <div className="card-premium flex items-center gap-4 py-4 px-6 border-emerald-50 bg-emerald-50/20">
                    <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-emerald-600">{stats.present}</p>
                        <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">Present</p>
                    </div>
                 </div>
                 <div className="card-premium flex items-center gap-4 py-4 px-6 border-red-50 bg-red-50/20">
                    <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                        <XCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-red-600">{stats.absent}</p>
                        <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Absent</p>
                    </div>
                 </div>
                 <div className="hidden md:flex card-premium items-center gap-4 py-4 px-6 border-primary/5 bg-primary/5">
                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                        <Users className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-2xl font-black text-primary">{members.length}</p>
                        <p className="text-[10px] text-primary/50 font-bold uppercase tracking-wider">Total Members</p>
                    </div>
                 </div>
              </div>

              {/* Members List */}
              <div className="card-premium bg-white shadow-xl !p-0 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <FileBarChart className="w-5 h-5 text-primary" />
                        Attendance Sheet
                    </h3>
                    <div className="relative w-48">
                        <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
                        <input type="text" placeholder="Filter names..." className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    </div>
                </div>

                <div className="divide-y divide-slate-50 max-h-[50vh] overflow-y-auto">
                    {members.length > 0 ? members.map((member) => (
                        <div key={member.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/50 transition-colors group">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-bold text-sm">
                                {member.full_name?.charAt(0)}
                              </div>
                              <div>
                                 <p className="font-bold text-slate-900 group-hover:text-primary transition-colors">{member.full_name}</p>
                                 <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-widest">{member.section || 'General Member'}</p>
                              </div>
                           </div>

                           <div className="flex items-center gap-2">
                              {/* Present Toggle */}
                              <button 
                                 onClick={() => toggleStatus(member.id, 'present')}
                                 className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all flex items-center gap-2 ${
                                    attendance[member.id] === 'present' 
                                       ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-200' 
                                       : 'bg-white border-slate-100 text-slate-400 hover:border-emerald-200 hover:text-emerald-500'
                                 }`}
                                 disabled={!user}
                              >
                                 {attendance[member.id] === 'present' && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                 Present
                              </button>
                              
                              {/* Absent Toggle */}
                              <button 
                                 onClick={() => toggleStatus(member.id, 'absent')}
                                 className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all flex items-center gap-2 ${
                                    attendance[member.id] === 'absent' 
                                       ? 'bg-red-500 border-red-500 text-white shadow-md shadow-red-200' 
                                       : 'bg-white border-slate-100 text-slate-400 hover:border-red-200 hover:text-red-500'
                                 }`}
                                 disabled={!user}
                              >
                                 {attendance[member.id] === 'absent' && <AlertCircle className="w-3.5 h-3.5 text-white" />}
                                 Absent
                              </button>
                           </div>
                        </div>
                    )) : (
                        <div className="py-20 text-center">
                           <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                           <p className="text-slate-500 font-medium">No members found in directory.</p>
                           <p className="text-xs text-slate-400 mt-2">Add members in the Members module to track attendance.</p>
                        </div>
                    )}
                </div>
              </div>
              
              {!user && (
                <div className="bg-red-50/50 p-6 rounded-3xl border border-red-100 flex items-start gap-4 animate-in">
                    <XCircle className="w-6 h-6 text-red-500 mt-1" />
                    <div>
                        <h4 className="font-bold text-red-900">Admin Mode Required</h4>
                        <p className="text-red-700 text-sm mt-1 leading-relaxed">Attendance marking is strictly reserved for administrators and secretaries. You can view the sheet status but cannot make changes.</p>
                    </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
