import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Plus, 
  HandCoins, 
  DollarSign, 
  Calendar, 
  Search, 
  Filter, 
  ChevronRight, 
  Target, 
  Users, 
  Clock, 
  CheckCircle2, 
  TrendingUp,
  CreditCard,
  Wallet,
  Banknote,
  Package,
  X,
  ShieldAlert,
  Coins
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function Contributions() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showContributionForm, setShowContributionForm] = useState(false);
  const [accounts, setAccounts] = useState([]);
  
  const [eventData, setEventData] = useState({ 
    title: '', 
    description: '', 
    event_type: 'general', 
    target_amount: '', 
    target_currency: 'USD',
    deadline: ''
  });

  const [contribData, setContribData] = useState({ 
    user_id: '', 
    contribution_type: 'money', 
    amount: '', 
    currency: 'USD',
    item_name: '', 
    payment_method: 'cash',
    account_id: '' 
  });
  
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
    fetchMembers();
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

  async function fetchMembers() {
    const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
    setMembers(data || []);
  }

  async function fetchData() {
    try {
      setLoading(true);
      // Filter out midweek events from the contributions page
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select(`
          *,
          contributions (*)
        `)
        .neq('event_type', 'midweek')
        .order('created_at', { ascending: false });

      if (eventsError) throw eventsError;
      setEvents(eventsData || []);
    } catch (error) {
      console.error('Error fetching data:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateEvent(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('events').insert([{ 
        ...eventData, 
        created_by: user.id 
      }]);
      if (error) throw error;
      setEventData({ title: '', description: '', event_type: 'general', target_amount: '', target_currency: 'USD', deadline: '' });
      setShowEventForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRecordContribution(e) {
    e.preventDefault();
    if (!contribData.user_id) return alert("Please select a member.");
    if (contribData.contribution_type === 'money' && !contribData.account_id) return alert("Please select a fund account.");
    
    setSaving(true);
    try {
      // 1. Record the contribution
      const { data: contribution, error } = await supabase.from('contributions').insert([{
        event_id: selectedEvent.id,
        user_id: contribData.user_id,
        contribution_type: contribData.contribution_type,
        currency: contribData.currency,
        amount: contribData.contribution_type === 'money' ? contribData.amount : null,
        item_name: contribData.contribution_type === 'item' ? contribData.item_name : null,
        payment_method: contribData.payment_method,
        recorded_by: user.id
      }]).select().single();

      if (error) throw error;

      // 2. If it's money, also create a ledger entry and update account balance
      if (contribData.contribution_type === 'money') {
        const { error: ledError } = await supabase.from('ledger_entries').insert([{
          account_id: contribData.account_id,
          entry_type: 'INCOME',
          amount: contribData.amount,
          currency: contribData.currency,
          description: `Contribution for ${selectedEvent.title} from ${members.find(m => m.id === contribData.user_id)?.full_name || 'Member'}`,
          reference_id: contribution.id,
          recorded_by: user.id
        }]);
        if (ledError) throw ledError;

        // Update account balance
        const account = await supabase.from('accounts').select('*').eq('id', contribData.account_id).single();
        const balanceField = contribData.currency === 'USD' ? 'balance_usd' : 'balance_zar';
        const newBalance = (Number(account.data[balanceField]) || 0) + Number(contribData.amount);
        
        await supabase.from('accounts').update({ [balanceField]: newBalance }).eq('id', contribData.account_id);
      }

      setContribData({ user_id: '', contribution_type: 'money', currency: 'USD', amount: '', item_name: '', payment_method: 'cash', account_id: '' });
      setShowContributionForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  const getEventTotals = (event) => {
    const usd = event.contributions?.filter(c => c.currency === 'USD').reduce((sum, c) => sum + (Number(c.amount) || 0), 0) || 0;
    const zar = event.contributions?.filter(c => c.currency === 'ZAR').reduce((sum, c) => sum + (Number(c.amount) || 0), 0) || 0;
    return { usd, zar };
  };

  const calculateEventProgress = (event) => {
    if (!event.target_amount || event.target_amount === 0) return 0;
    const totals = getEventTotals(event);
    const relevantTotal = event.target_currency === 'USD' ? totals.usd : totals.zar;
    return Math.min(Math.round((relevantTotal / event.target_amount) * 100), 100);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Contributions</h1>
          <p className="text-slate-500 mt-1">Manage Funeral funds, Visit requests, and general contributions</p>
        </div>
        
        {user && !showEventForm && (
          <button 
            onClick={() => setShowEventForm(true)}
            className="btn-primary flex items-center gap-2 self-start md:self-auto"
          >
            <Plus className="w-5 h-5" />
            New Fund Request
          </button>
        )}
      </div>

      {showEventForm && (
        <div className="card-premium border-primary/20 bg-primary/5 animate-in">
          <h2 className="text-xl font-bold text-primary flex items-center gap-2 mb-6">
            <Target className="w-5 h-5" />
            New Fund Request
          </h2>
          <form onSubmit={handleCreateEvent} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Title</label>
                <input 
                  type="text" required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                  placeholder="e.g. Funeral Fund - Late Mr. Smith"
                  value={eventData.title}
                  onChange={(e) => setEventData({...eventData, title: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Type</label>
                <select 
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm cursor-pointer"
                  value={eventData.event_type}
                  onChange={(e) => setEventData({...eventData, event_type: e.target.value})}
                >
                  <option value="general">General Contribution</option>
                  <option value="funeral">Funeral Fund</option>
                  <option value="pastor_visit">Pastor Visit Request</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Contribution Deadline</label>
                <input 
                  type="date" required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                  value={eventData.deadline}
                  onChange={(e) => setEventData({...eventData, deadline: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 ml-1 text-xs">Target Amount</label>
                  <input 
                    type="number" required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                    placeholder="0.00"
                    value={eventData.target_amount}
                    onChange={(e) => setEventData({...eventData, target_amount: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 ml-1 text-xs">Goal Currency</label>
                  <select 
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm cursor-pointer"
                    value={eventData.target_currency}
                    onChange={(e) => setEventData({...eventData, target_currency: e.target.value})}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="ZAR">ZAR (R)</option>
                  </select>
                </div>
              </div>
              <div>
                  <label className="text-sm font-semibold text-slate-700 ml-1">Description</label>
                  <textarea 
                    className="w-full px-4 py-11 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm resize-none"
                    rows={4}
                    placeholder="Provide details about the purpose of this fund..."
                    value={eventData.description}
                    onChange={(e) => setEventData({...eventData, description: e.target.value})}
                  />
               </div>
               <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowEventForm(false)} className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary px-8 flex items-center gap-2">
                    {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Create Request'}
                  </button>
               </div>
            </div>
          </form>
        </div>
      )}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse"></div>)
        ) : events.map((event, idx) => {
          const progress = calculateEventProgress(event);
          const totals = getEventTotals(event);
          return (
            <div key={event.id} className="card-premium group relative animate-in flex flex-col h-full" style={{ animationDelay: `${idx * 0.05}s` }}>
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl border ${event.event_type === 'funeral' ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-primary/5 border-primary/10 text-primary'}`}>
                  <HandCoins className="w-6 h-6" />
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shadow-sm ${new Date(event.deadline) < new Date() ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                  {new Date(event.deadline) < new Date() ? 'CLOSED' : 'ACTIVE'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-2">{event.title}</h3>
              <p className="text-xs text-slate-400 font-bold mt-2 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" />
                  Ends {format(parseISO(event.deadline), 'MMM d, yyyy')}
              </p>
              <p className="text-slate-500 text-sm mt-3 line-clamp-2 flex-grow">{event.description || 'No description provided.'}</p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Target className="w-4 h-4" /> Goal Progress ({event.target_currency})</span>
                  <span className="text-slate-900 font-bold">{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out shadow-sm ${progress === 100 ? 'bg-emerald-500' : 'bg-primary-light'}`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <div className="space-y-2 pt-2">
                   <div className="flex items-center justify-between">
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-1">
                         <DollarSign className="w-3 h-3" /> Collected (USD)
                      </p>
                      <p className="text-sm font-black text-primary">${totals.usd.toLocaleString()}</p>
                   </div>
                   <div className="flex items-center justify-between">
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-1">
                         <Coins className="w-3 h-3" /> Collected (ZAR)
                      </p>
                      <p className="text-sm font-black text-secondary">R {totals.zar.toLocaleString()}</p>
                   </div>
                   <div className="flex items-center justify-between border-t border-slate-50 pt-2 bg-slate-50/50 p-2 rounded-lg">
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Goal ({event.target_currency})</p>
                      <p className="text-sm font-black text-slate-700">
                        {event.target_currency === 'USD' ? `$${(event.target_amount || 0).toLocaleString()}` : `R ${(event.target_amount || 0).toLocaleString()}`}
                      </p>
                   </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-50">
                <button 
                   onClick={() => setSelectedEvent(event)}
                   className="w-full flex items-center justify-center gap-2 group/btn font-bold text-primary hover:text-secondary transition-colors"
                >
                   View Details
                   <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in duration-200">
           <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in-slide-up">
              <div className="p-6 bg-primary text-white flex items-center justify-between shrink-0">
                 <div>
                    <h2 className="text-2xl font-bold">{selectedEvent.title}</h2>
                    <p className="text-blue-100 text-sm mt-1 flex items-center gap-2">
                       <Clock className="w-4 h-4" />
                       Deadline: {format(parseISO(selectedEvent.deadline), 'MMMM d, yyyy')}
                    </p>
                 </div>
                 <button onClick={() => setSelectedEvent(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <X className="w-6 h-6" />
                 </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-5 gap-10">
                 <div className="lg:col-span-2 space-y-8">
                    <div className="space-y-4">
                       <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Summary Statistics</h3>
                       <div className="space-y-3">
                          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                             <div>
                                <p className="text-2xl font-black text-slate-800">${getEventTotals(selectedEvent).usd.toLocaleString()}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">USD Collected</p>
                             </div>
                             <DollarSign className="w-8 h-8 text-primary/20" />
                          </div>
                          <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                             <div>
                                <p className="text-2xl font-black text-slate-800">R {getEventTotals(selectedEvent).zar.toLocaleString()}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">ZAR Collected</p>
                             </div>
                             <Coins className="w-8 h-8 text-secondary/20" />
                          </div>
                          <div className="p-5 bg-primary/5 rounded-2xl border border-primary/10 flex items-center justify-between">
                             <div>
                                <p className="text-2xl font-black text-primary">{selectedEvent.contributions?.length || 0}</p>
                                <p className="text-[10px] text-primary/60 font-bold uppercase">Total Contributors</p>
                             </div>
                             <Users className="w-8 h-8 text-primary/20" />
                          </div>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Quick Actions</h3>
                       {user ? (
                         <button 
                           onClick={() => setShowContributionForm(true)}
                           className="w-full btn-primary h-14 flex items-center justify-center gap-3 shadow-lg shadow-primary/20"
                         >
                            <HandCoins className="w-5 h-5" />
                            Record New Contribution
                         </button>
                       ) : (
                         <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center">
                            <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 font-medium">Only administrators can record contributions.</p>
                         </div>
                       )}
                    </div>
                 </div>

                 <div className="lg:col-span-3 space-y-6">
                    <div className="flex items-center justify-between">
                       <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Contribution Logs</h3>
                       <span className="text-xs bg-slate-100 px-2 py-1 rounded-md text-slate-500 font-bold">{selectedEvent.contributions?.length || 0} Entries</span>
                    </div>

                    <div className="space-y-3">
                       {selectedEvent.contributions && selectedEvent.contributions.length > 0 ? (
                         selectedEvent.contributions.map((c, i) => (
                           <div key={i} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:border-primary/20 transition-all group shadow-sm">
                              <div className="flex items-center gap-4">
                                 <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${c.contribution_type === 'item' ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary'}`}>
                                    {c.contribution_type === 'money' ? (c.currency === 'USD' ? <DollarSign className="w-5 h-5" /> : <Coins className="w-5 h-5" />) : <Package className="w-5 h-5" />}
                                 </div>
                                 <div className="flex flex-col">
                                    <p className="font-bold text-slate-900 leading-tight">Member Contribution</p>
                                    <p className="text-[10px] text-slate-400 mt-1 uppercase font-black tracking-widest">{c.payment_method} · {members.find(m => m.id === c.user_id)?.full_name || 'Anonymous'}</p>
                                 </div>
                              </div>
                              <div className="text-right">
                                 <p className={`font-black tracking-tight ${c.contribution_type === 'money' ? (c.currency === 'USD' ? 'text-primary' : 'text-secondary') : 'text-slate-500'}`}>
                                    {c.contribution_type === 'money' ? (c.currency === 'USD' ? `$${(Number(c.amount) || 0).toLocaleString()}` : `R ${(Number(c.amount) || 0).toLocaleString()}`) : c.item_name}
                                 </p>
                                 <p className="text-[10px] text-slate-300 mt-1 font-bold">
                                    {format(new Date(c.created_at), 'MMM d, h:mm a')}
                                 </p>
                              </div>
                           </div>
                         ))
                       ) : (
                         <div className="py-12 text-center">
                            <HandCoins className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-400 text-sm italic">No contributions recorded for this event yet.</p>
                         </div>
                       )}
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Record Contribution Modal */}
      {showContributionForm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in duration-200">
           <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in-slide-up">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                 <h2 className="text-xl font-bold text-slate-900">Record Contribution</h2>
                 <button onClick={() => setShowContributionForm(false)} className="p-1 hover:bg-slate-100 rounded-full">
                    <X className="w-5 h-5" />
                 </button>
              </div>
              <form onSubmit={handleRecordContribution} className="p-6 space-y-6">
                 <div className="space-y-4">
                    <div>
                        <label className="text-sm font-bold text-slate-700 ml-1">Select Member</label>
                        <div className="relative mt-1.5">
                           <Users className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                           <select 
                              required
                              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                              value={contribData.user_id}
                              onChange={(e) => setContribData({...contribData, user_id: e.target.value})}
                           >
                              <option value="">Choose a member...</option>
                              {members.map(m => (
                                 <option key={m.id} value={m.id}>{m.full_name}</option>
                              ))}
                           </select>
                        </div>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button 
                       type="button"
                       className={`py-2 px-3 rounded-lg text-sm font-bold transition-all ${contribData.contribution_type === 'money' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                       onClick={() => setContribData({...contribData, contribution_type: 'money'})}
                    >
                       Money
                    </button>
                    <button 
                       type="button"
                       className={`py-2 px-3 rounded-lg text-sm font-bold transition-all ${contribData.contribution_type === 'item' ? 'bg-white shadow-sm text-secondary' : 'text-slate-500 hover:text-slate-700'}`}
                       onClick={() => setContribData({...contribData, contribution_type: 'item'})}
                    >
                       Item
                    </button>
                 </div>

                 {contribData.contribution_type === 'money' ? (
                   <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-sm font-bold text-slate-700 ml-1">Currency</label>
                            <select 
                                className="w-full mt-1.5 px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                value={contribData.currency}
                                onChange={(e) => setContribData({...contribData, currency: e.target.value})}
                            >
                               <option value="USD">USD ($)</option>
                               <option value="ZAR">ZAR (R)</option>
                            </select>
                         </div>
                         <div>
                            <label className="text-sm font-bold text-slate-700 ml-1">Amount</label>
                            <input 
                              type="number" required
                              className="w-full mt-1.5 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              placeholder="0.00"
                              value={contribData.amount}
                              onChange={(e) => setContribData({...contribData, amount: e.target.value})}
                            />
                         </div>
                      </div>
                      <div>
                        <label className="text-sm font-bold text-slate-700 ml-1">Deposit to Account</label>
                        <div className="relative mt-1.5">
                           <Wallet className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                           <select 
                              required
                              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                              value={contribData.account_id}
                              onChange={(e) => setContribData({...contribData, account_id: e.target.value})}
                           >
                              <option value="">Select funding account...</option>
                              {accounts.map(a => (
                                 <option key={a.id} value={a.id}>{a.name}</option>
                              ))}
                           </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-bold text-slate-700 ml-1">Payment Method</label>
                        <div className="grid grid-cols-3 gap-3 mt-1.5">
                           {['cash', 'ecocash', 'bank'].map(method => (
                              <button 
                                 key={method}
                                 type="button"
                                 onClick={() => setContribData({...contribData, payment_method: method})}
                                 className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${contribData.payment_method === method ? 'bg-primary border-primary text-white shadow-md' : 'bg-white border-slate-100 text-slate-400 hover:border-slate-300'}`}
                              >
                                 {method}
                              </button>
                           ))}
                        </div>
                      </div>
                   </div>
                 ) : (
                   <div>
                      <label className="text-sm font-bold text-slate-700 ml-1">Item Name / List</label>
                      <textarea 
                        required
                        className="w-full mt-1.5 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm resize-none"
                        rows={3}
                        placeholder="e.g. 2x Bags of Flour, 5kg Sugar"
                        value={contribData.item_name}
                        onChange={(e) => setContribData({...contribData, item_name: e.target.value})}
                      />
                   </div>
                 )}

                 <button 
                    type="submit" 
                    disabled={saving}
                    className="w-full btn-primary h-14 flex items-center justify-center gap-3 mt-4"
                 >
                    {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Record Contribution'}
                 </button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
