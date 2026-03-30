import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  FileText, 
  Plus, 
  DollarSign, 
  Users, 
  BookOpen, 
  Calendar, 
  History, 
  ChevronRight, 
  Clock, 
  TrendingUp,
  X,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Coins
} from 'lucide-react';
import { format } from 'date-fns';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [midweekEvents, setMidweekEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  
  const [reportData, setReportData] = useState({ 
    event_id: '', 
    attendance_count: '', 
    offering_amount: '', 
    offering_zar: '',
    notes: '' 
  });
  const [saving, setSaving] = useState(false);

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
      const [reportsRes, eventsRes] = await Promise.all([
        supabase.from('service_reports').select('*, events(*)').order('created_at', { ascending: false }),
        supabase.from('events').select('*').eq('event_type', 'midweek').order('created_at', { ascending: false })
      ]);

      if (reportsRes.error) throw reportsRes.error;
      if (eventsRes.error) throw eventsRes.error;

      setReports(reportsRes.data || []);
      setMidweekEvents(eventsRes.data || []);
      
      if (eventsRes.data?.length > 0) {
        setReportData(prev => ({ ...prev, event_id: eventsRes.data[0].id }));
      }
    } catch (error) {
      console.error('Error fetching reports:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateReport(e) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('service_reports')
        .insert([{ 
          ...reportData, 
          offering_amount: reportData.offering_amount || 0,
          offering_zar: reportData.offering_zar || 0,
          created_by: user.id 
        }]);

      if (error) throw error;
      
      setReportData({ event_id: midweekEvents[0]?.id || '', attendance_count: '', offering_amount: '', offering_zar: '', notes: '' });
      setShowReportForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReport(id) {
    if (!confirm('Are you sure you want to delete this report?')) return;
    try {
      const { error } = await supabase.from('service_reports').delete().eq('id', id);
      if (error) throw error;
      fetchData();
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Midweek Reports</h1>
          <p className="text-slate-500 mt-1">Official service records for attendance, offerings, and notes</p>
        </div>
        
        {user && midweekEvents.length > 0 && (
          <button 
            onClick={() => setShowReportForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Service Report
          </button>
        )}
      </div>

      {showReportForm && (
        <div className="card-premium border-primary/20 bg-primary/5 animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Service Entry Form
            </h2>
            <button 
              onClick={() => setShowReportForm(false)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleCreateReport} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Select Midweek Event</label>
                <select 
                  required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm cursor-pointer"
                  value={reportData.event_id}
                  onChange={(e) => setReportData({...reportData, event_id: e.target.value})}
                >
                  {midweekEvents.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Attendance Count</label>
                <div className="relative">
                   <Users className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                   <input 
                     type="number" required
                     placeholder="0"
                     className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                     value={reportData.attendance_count}
                     onChange={(e) => setReportData({...reportData, attendance_count: e.target.value})}
                   />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                <div>
                   <label className="text-sm font-semibold text-slate-700 ml-1">Offering (USD)</label>
                   <div className="relative">
                      <DollarSign className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                      <input 
                        type="number" step="0.01"
                        placeholder="0.00"
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                        value={reportData.offering_amount}
                        onChange={(e) => setReportData({...reportData, offering_amount: e.target.value})}
                      />
                   </div>
                </div>
                <div>
                   <label className="text-sm font-semibold text-slate-700 ml-1">Offering (ZAR)</label>
                   <div className="relative">
                      <Coins className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                      <input 
                        type="number" step="0.01"
                        placeholder="0.00"
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                        value={reportData.offering_zar}
                        onChange={(e) => setReportData({...reportData, offering_zar: e.target.value})}
                      />
                   </div>
                </div>
              </div>
            </div>

            <div className="md:col-span-2 space-y-4">
               <div>
                  <label className="text-sm font-semibold text-slate-700 ml-1">Service Notes / Announcements Shared</label>
                  <textarea 
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm resize-none"
                    rows={8}
                    placeholder="Provide details about the service, shared announcements, or special notes..."
                    value={reportData.notes}
                    onChange={(e) => setReportData({...reportData, notes: e.target.value})}
                  />
               </div>
               <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowReportForm(false)} className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary px-8 flex items-center gap-2">
                    {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : <><CheckCircle2 className="w-5 h-5" /> Submit Report</>}
                  </button>
               </div>
            </div>
          </form>
        </div>
      )}

      {/* Reports List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse"></div>)
        ) : reports.length > 0 ? (
          reports.map((report, idx) => (
            <div key={report.id} className="card-premium group relative animate-in" style={{ animationDelay: `${idx * 0.05}s` }}>
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 group-hover:bg-red-600 group-hover:text-white transition-all transform group-hover:-translate-y-1">
                  <BookOpen className="w-6 h-6" />
                </div>
                {user && (
                    <button 
                        onClick={() => handleDeleteReport(report.id)}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
              </div>

              <div className="space-y-4">
                 <div>
                    <h3 className="text-xl font-bold text-slate-900 line-clamp-1">{report.events?.title || 'Midweek Service'}</h3>
                    <p className="text-xs text-slate-400 mt-1 font-bold flex items-center gap-1.5 uppercase tracking-wider">
                       <Clock className="w-3.5 h-3.5" />
                       Recorded: {format(new Date(report.created_at), 'MMMM d, yyyy')}
                    </p>
                 </div>

                 <div className="grid grid-cols-1 gap-3 py-4 border-y border-slate-50">
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><Users className="w-3 h-3"/> Attendance</p>
                       <p className="text-sm font-black text-slate-800">{report.attendance_count}</p>
                    </div>
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><DollarSign className="w-3 h-3"/> USD Offering</p>
                       <p className="text-sm font-black text-emerald-600">${Number(report.offering_amount || 0).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><Coins className="w-3 h-3"/> ZAR Offering</p>
                       <p className="text-sm font-black text-secondary">R {Number(report.offering_zar || 0).toLocaleString()}</p>
                    </div>
                 </div>

                 <div className="pt-2">
                    <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed italic">
                       "{report.notes || 'No service notes recorded.'}"
                    </p>
                    
                    <button 
                       onClick={() => setSelectedReport(report)}
                       className="mt-4 w-full flex items-center justify-center gap-2 text-primary text-xs font-black uppercase tracking-widest hover:text-secondary transition-colors"
                    >
                       Read Full Report
                       <ChevronRight className="w-4 h-4" />
                    </button>
                 </div>
              </div>
            </div>
          ))
        ) : (
          <div className="md:col-span-3 text-center py-24 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200">
             <div className="bg-white w-20 h-20 rounded-3xl flex items-center justify-center mx-auto shadow-sm mb-6">
                 <History className="w-10 h-10 text-slate-200" />
             </div>
             <h3 className="text-2xl font-bold text-slate-700 uppercase tracking-tight">Archives Empty</h3>
             <p className="text-slate-500 mt-2 max-w-sm mx-auto">Service reports will appear here once an administrator records the midweek service outcomes.</p>
          </div>
        )}
      </div>

      {/* Full Report View Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in">
           <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in-slide-up flex flex-col max-h-[85vh]">
              <div className="p-8 bg-primary text-white shrink-0">
                 <div className="flex justify-between items-start">
                    <div>
                        <span className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-sm">Official Record</span>
                        <h2 className="text-3xl font-bold mt-4">{selectedReport.events?.title}</h2>
                        <p className="text-blue-100 text-sm mt-2 flex items-center gap-2 opacity-80 font-medium">
                           <Calendar className="w-4 h-4" />
                           {format(new Date(selectedReport.created_at), 'EEEE, MMMM do yyyy')}
                        </p>
                    </div>
                    <button onClick={() => setSelectedReport(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <X className="w-7 h-7" />
                    </button>
                 </div>
              </div>

              <div className="flex-1 overflow-y-auto p-10 space-y-10">
                 <div className="grid grid-cols-3 gap-6 p-8 bg-slate-50 rounded-3xl border border-slate-100">
                    <div className="text-center group">
                       <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Attendance</p>
                       <p className="text-3xl font-black text-slate-800">{selectedReport.attendance_count}</p>
                       <p className="text-[10px] text-slate-500 font-bold mt-2 uppercase">Verified</p>
                    </div>
                    <div className="text-center group border-l border-slate-200">
                       <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">USD Offering</p>
                       <p className="text-3xl font-black text-emerald-600">${Number(selectedReport.offering_amount || 0).toLocaleString()}</p>
                       <p className="text-[10px] text-emerald-500 font-bold mt-2 uppercase">Amount</p>
                    </div>
                    <div className="text-center group border-l border-slate-200">
                       <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">ZAR Offering</p>
                       <p className="text-3xl font-black text-secondary">R {Number(selectedReport.offering_zar || 0).toLocaleString()}</p>
                       <p className="text-[10px] text-secondary/60 font-bold mt-2 uppercase">Amount</p>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Minutes & Notes
                    </h4>
                    <div className="p-8 bg-white border border-slate-100 rounded-3xl text-slate-700 leading-relaxed text-lg whitespace-pre-wrap font-medium/40 shadow-sm italic">
                       {selectedReport.notes}
                    </div>
                 </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  SectionHub Protocol Secured Archive
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
