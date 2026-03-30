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
  Coins,
  LayoutDashboard,
  ArrowUpRight
} from 'lucide-react';
import { format, parseISO, isPast, isToday } from 'date-fns';

export default function Midweek() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [accounts, setAccounts] = useState([]);

  // Stats
  const [stats, setStats] = useState({ usd: 0, zar: 0, attendance: 0 });

  // Forms
  const [scheduleData, setScheduleData] = useState({
    event_date: format(new Date(), 'yyyy-MM-dd'),
    event_time: '18:00'
  });

  const [reportData, setReportData] = useState({
    offering_amount: '',
    offering_zar: '',
    notes: '',
    account_id: ''
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
    fetchAccounts();
    checkUser();
  }, []);

  async function fetchAccounts() {
    const { data } = await supabase.from('accounts').select('id, name').order('name');
    setAccounts(data || []);
  }

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchData() {
    try {
      setLoading(true);
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select(`
          *,
          service_reports (*)
        `)
        .eq('event_type', 'midweek')
        .order('event_date', { ascending: false });

      if (eventsError) throw eventsError;

      const formattedServices = eventsData || [];
      setServices(formattedServices);

      // Calculate overall stats
      let usd = 0, zar = 0, att = 0;
      formattedServices.forEach(s => {
        s.service_reports?.forEach(r => {
          usd += Number(r.offering_amount) || 0;
          zar += Number(r.offering_zar) || 0;
          att += Number(r.attendance_count) || 0;
        });
      });
      setStats({ usd, zar, attendance: att });

    } catch (error) {
      console.error('Error fetching midweek data:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleScheduleService(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('events').insert([{
        title: `Midweek Service - ${format(parseISO(scheduleData.event_date), 'MMM d')}`,
        event_type: 'midweek',
        event_date: scheduleData.event_date,
        event_time: scheduleData.event_time,
        created_by: user.id
      }]);
      if (error) throw error;
      setShowScheduleForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateReport(e) {
    e.preventDefault();
    if (!reportData.account_id && (Number(reportData.offering_amount) > 0 || Number(reportData.offering_zar) > 0)) {
        return alert("Please select a fund account to deposit offerings.");
    }

    setSaving(true);
    try {
      // 1. Record the service report
      const { data: report, error } = await supabase.from('service_reports').insert([{
        ...reportData,
        event_id: selectedService.id,
        offering_amount: reportData.offering_amount || 0,
        offering_zar: reportData.offering_zar || 0,
        created_by: user.id
      }]).select().single();

      if (error) throw error;

      // 2. Update Account Balances & Ledger for USD
      if (Number(reportData.offering_amount) > 0) {
        await supabase.from('ledger_entries').insert([{
          account_id: reportData.account_id,
          entry_type: 'INCOME',
          amount: reportData.offering_amount,
          currency: 'USD',
          description: `Midweek Offering (USD) - ${format(parseISO(selectedService.event_date), 'MMM d')}`,
          reference_id: report.id,
          recorded_by: user.id
        }]);
        
        const account = await supabase.from('accounts').select('balance_usd').eq('id', reportData.account_id).single();
        await supabase.from('accounts').update({ 
            balance_usd: (Number(account.data.balance_usd) || 0) + Number(reportData.offering_amount) 
        }).eq('id', reportData.account_id);
      }

      // 3. Update Account Balances & Ledger for ZAR
      if (Number(reportData.offering_zar) > 0) {
        await supabase.from('ledger_entries').insert([{
          account_id: reportData.account_id,
          entry_type: 'INCOME',
          amount: reportData.offering_zar,
          currency: 'ZAR',
          description: `Midweek Offering (ZAR) - ${format(parseISO(selectedService.event_date), 'MMM d')}`,
          reference_id: report.id,
          recorded_by: user.id
        }]);

        const account = await supabase.from('accounts').select('balance_zar').eq('id', reportData.account_id).single();
        await supabase.from('accounts').update({ 
            balance_zar: (Number(account.data.balance_zar) || 0) + Number(reportData.offering_zar) 
        }).eq('id', reportData.account_id);
      }

      setReportData({ attendance_count: '', offering_amount: '', offering_zar: '', notes: '', account_id: '' });
      setShowReportForm(false);
      setSelectedService(null);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1.5 bg-primary/5 text-primary rounded-lg border border-primary/10">
              <Calendar className="w-4 h-4" />
            </span>
            <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Spiritual Records</p>
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Midweek Hub</h1>
          <p className="text-slate-500 mt-1 font-medium">Schedule services and record attendance/offerings</p>
        </div>

        {user && !showScheduleForm && (
          <button
            onClick={() => setShowScheduleForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Schedule New Service
          </button>
        )}
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-premium bg-white border-slate-100 shadow-sm p-6 flex items-center gap-5">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lifetime Offerings</p>
            <div className="flex items-baseline gap-3 mt-1">
              <p className="text-xl font-black text-slate-900">${stats.usd.toLocaleString()}</p>
              <p className="text-xl font-black text-slate-400">/ R {stats.zar.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="card-premium bg-white border-slate-100 shadow-sm p-6 flex items-center gap-5">
          <div className="p-4 bg-primary/5 text-primary rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Attendance Scanned</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.attendance.toLocaleString()}</p>
          </div>
        </div>
        <div className="card-premium bg-white border-slate-100 shadow-sm p-6 flex items-center gap-5">
          <div className="p-4 bg-secondary/10 text-secondary rounded-2xl">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verified Reports</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{services.filter(s => s.service_reports?.length > 0).length} Archives</p>
          </div>
        </div>
      </div>

      {showScheduleForm && (
        <div className="card-premium border-primary/20 bg-primary/5 animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Schedule Midweek Service
            </h2>
            <button onClick={() => setShowScheduleForm(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleScheduleService} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">Service Date</label>
              <input
                type="date" required
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                value={scheduleData.event_date}
                onChange={(e) => setScheduleData({ ...scheduleData, event_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">Service Time</label>
              <input
                type="time" required
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                value={scheduleData.event_time}
                onChange={(e) => setScheduleData({ ...scheduleData, event_time: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-primary/10">
              <button type="button" onClick={() => setShowScheduleForm(false)} className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary px-8">
                {saving ? 'Scheduling...' : 'Schedule Service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showReportForm && selectedService && (
        <div className="card-premium border-secondary/20 bg-secondary/5 animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-secondary flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Recording Service Report: {format(parseISO(selectedService.event_date), 'MMMM d, yyyy')}
            </h2>
            <button onClick={() => { setShowReportForm(false); setSelectedService(null); }} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleCreateReport} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-bold text-slate-700 ml-1">Attendance Count</label>
                <input
                  type="number" required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm"
                  value={reportData.attendance_count}
                  onChange={(e) => setReportData({ ...reportData, attendance_count: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-bold text-slate-700 ml-1 text-primary">Offering (USD)</label>
                <input
                  type="number" step="0.01" required
                  placeholder="0.00"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm"
                  value={reportData.offering_amount}
                  onChange={(e) => setReportData({ ...reportData, offering_amount: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-bold text-slate-700 ml-1 text-secondary">Offering (ZAR)</label>
                <input
                  type="number" step="0.01" required
                  placeholder="0.00"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm"
                  value={reportData.offering_zar}
                  onChange={(e) => setReportData({ ...reportData, offering_zar: e.target.value })}
                />
              </div>
            </div>
            <div className="md:col-span-2 space-y-4">
              <div>
                <label className="text-sm font-bold text-slate-700 ml-1">Deposit Offering To</label>
                <select 
                  required={(Number(reportData.offering_amount) > 0 || Number(reportData.offering_zar) > 0)}
                  className="w-full mt-1.5 px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all"
                  value={reportData.account_id}
                  onChange={(e) => setReportData({...reportData, account_id: e.target.value})}
                >
                  <option value="">Select funding account...</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-bold text-slate-700 ml-1">Minutes / Notes / Announcements Shared</label>
                <textarea
                  required
                  className="w-full px-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm h-40 resize-none"
                  placeholder="Detail the sermon topic, shared section news, or special prayers..."
                  value={reportData.notes}
                  onChange={(e) => setReportData({ ...reportData, notes: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowReportForm(false); setSelectedService(null); }} className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={saving} className="btn-secondary px-8 text-white font-bold h-12 rounded-xl flex items-center gap-2">
                  {saving ? 'Recording...' : <><CheckCircle2 className="w-5 h-5" /> Save Record</>}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Services List */}
      <div className="space-y-6">
        <h3 className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2">Recent & Upcoming Services</h3>
        {loading ? (
          <div className="h-64 bg-slate-100 rounded-3xl animate-pulse"></div>
        ) : services.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {services.map((service, idx) => {
              const hasReport = service.service_reports?.length > 0;
              const report = hasReport ? service.service_reports[0] : null;
              const isPastService = isPast(parseISO(service.event_date)) || isToday(parseISO(service.event_date));

              return (
                <div key={service.id} className="card-premium group relative animate-in flex flex-col md:flex-row items-center justify-between gap-6 hover:border-primary/20 transition-all border-slate-100 shadow-sm">
                  <div className="flex items-center gap-6 w-full md:w-auto">
                    <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center shrink-0 ${hasReport ? 'bg-emerald-50 text-emerald-600' : 'bg-primary/5 text-primary'}`}>
                      <span className="text-[10px] uppercase font-black tracking-widest">{format(parseISO(service.event_date), 'MMM')}</span>
                      <span className="text-3xl font-black">{format(parseISO(service.event_date), 'dd')}</span>
                    </div>
                    <div>
                      <h4 className="text-xl font-black text-slate-900 leading-tight">Midweek Service Outcome</h4>
                      <p className="text-sm text-slate-400 font-bold mt-1.5 flex items-center gap-2">
                        <Clock className="w-4 h-4" /> {service.event_time}
                        <span className="w-1.5 h-1.5 bg-slate-200 rounded-full"></span>
                        {hasReport ? (
                          <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Official Report Recorded</span>
                        ) : (
                          <span className="text-primary italic">Awaiting service completion...</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {hasReport ? (
                    <div className="flex items-center gap-10 bg-slate-50/80 px-8 py-4 rounded-2xl border border-slate-100/50 w-full md:w-auto">
                      <div className="text-center">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Attendance</p>
                        <p className="text-lg font-black text-slate-800">{report.attendance_count}</p>
                      </div>
                      <div className="text-center border-l border-slate-200 pl-8">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total ($/R)</p>
                        <p className="text-sm font-black text-emerald-600 line-clamp-1">${report.offering_amount} / R{report.offering_zar}</p>
                      </div>
                      <button
                        onClick={() => setSelectedReport({ ...report, events: service })}
                        className="p-3 bg-white text-primary border border-slate-100 rounded-xl shadow-sm hover:bg-primary hover:text-white transition-all ml-4"
                      >
                        <ArrowUpRight className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    user && isPastService && (
                      <button
                        onClick={() => { setSelectedService(service); setShowReportForm(true); }}
                        className="flex items-center gap-2 px-6 py-3 bg-white text-secondary border-2 border-secondary/20 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-secondary hover:text-white transition-all shadow-sm"
                      >
                        <FileText className="w-5 h-5" />
                        Record Report
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-24 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
            <BookOpen className="w-16 h-16 text-slate-200 mx-auto mb-6" />
            <h3 className="text-2xl font-black text-slate-700 uppercase tracking-tight">Scheduler Empty</h3>
            <p className="text-slate-500 mt-2 max-w-sm mx-auto font-medium">Schedule your midweek services here to track attendance, offerings, and section records.</p>
          </div>
        )}
      </div>

      {/* Report Modal View */}
      {selectedReport && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in-slide-up flex flex-col max-h-[85vh]">
            <div className="p-10 bg-primary text-white shrink-0 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20"></div>
              <div className="flex justify-between items-start relative z-10">
                <div>
                  <span className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">Official Record</span>
                  <h2 className="text-3xl font-black mt-4">Midweek Service Report</h2>
                  <p className="text-blue-100 text-sm mt-2 flex items-center gap-2 font-bold opacity-80">
                    <Calendar className="w-4 h-4" />
                    {format(parseISO(selectedReport.events?.event_date), 'EEEE, MMMM do yyyy')}
                  </p>
                </div>
                <button onClick={() => setSelectedReport(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-8 h-8" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-10 space-y-10">
              <div className="grid grid-cols-3 gap-6 p-8 bg-slate-50 rounded-3xl border border-slate-100 shadow-sm">
                <div className="text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Attendance</p>
                  <p className="text-3xl font-black text-slate-800">{selectedReport.attendance_count}</p>
                </div>
                <div className="text-center border-l border-slate-200">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">USD Total</p>
                  <p className="text-3xl font-black text-emerald-600">${selectedReport.offering_amount}</p>
                </div>
                <div className="text-center border-l border-slate-200">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">ZAR Total</p>
                  <p className="text-3xl font-black text-secondary">R {selectedReport.offering_zar}</p>
                </div>
              </div>

              <div className="space-y-4 px-2">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Minutes & Shared News
                </h4>
                <div className="p-8 bg-white border border-slate-100 rounded-3xl text-slate-700 leading-relaxed text-lg whitespace-pre-wrap font-bold italic opacity-80">
                  {selectedReport.notes}
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 shrink-0 text-center flex items-center justify-center gap-3">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Verified Authentication Protocol · SectionHub Cloud
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

