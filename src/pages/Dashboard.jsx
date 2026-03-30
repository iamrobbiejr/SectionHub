import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
   Megaphone,
   HandCoins,
   Users,
   CalendarCheck,
   TrendingUp,
   ArrowUpRight,
   Clock,
   Activity,
   Target,
   FileText,
   LayoutDashboard,
   ChevronLeft,
   ChevronRight,
   Calendar as CalendarIcon,
   X,
   MapPin,
   DollarSign,
   Coins
} from 'lucide-react';
import {
   format,
   addMonths,
   subMonths,
   startOfMonth,
   endOfMonth,
   startOfWeek,
   endOfWeek,
   isSameMonth,
   isSameDay,
   addDays,
   eachDayOfInterval,
   parseISO
} from 'date-fns';
import { NavLink } from 'react-router-dom';

export default function Dashboard() {
   const [stats, setStats] = useState({
      announcements: 0,
      usd_total: 0,
      zar_total: 0,
      members: 0,
      activeEvents: 0
   });
   const [recentAnnouncements, setRecentAnnouncements] = useState([]);
   const [calendarItems, setCalendarItems] = useState([]);
   const [loading, setLoading] = useState(true);

   // Calendar State
   const [currentMonth, setCurrentMonth] = useState(new Date());
   const [selectedDate, setSelectedDate] = useState(new Date());
   const [selectedItem, setSelectedItem] = useState(null);

   useEffect(() => {
      fetchDashboardData();
   }, [currentMonth]);

   async function fetchDashboardData() {
      try {
         setLoading(true);
         const [annRes, eventsRes, membersRes, accountsRes] = await Promise.all([
            supabase.from('announcements').select('*').order('created_at', { ascending: false }),
            supabase.from('events').select('*, contributions(*)').order('event_date', { ascending: true }),
            supabase.from('profiles').select('id', { count: 'exact' }),
            supabase.from('accounts').select('balance_usd, balance_zar')
         ]);

         // Calculate available balances from accounts
         const totalUsd = accountsRes.data?.reduce((sum, a) => sum + (Number(a.balance_usd) || 0), 0) || 0;
         const totalZar = accountsRes.data?.reduce((sum, a) => sum + (Number(a.balance_zar) || 0), 0) || 0;

         setStats({
            announcements: annRes.data?.length || 0,
            usd_total: totalUsd,
            zar_total: totalZar,
            members: membersRes.count || 0,
            activeEvents: eventsRes.data?.filter(e => e.event_date && new Date(e.event_date) >= new Date()).length || 0
         });

         setRecentAnnouncements(annRes.data?.slice(0, 3) || []);

         const items = [
            ...(eventsRes.data || []).map(e => ({ ...e, type: 'event' })),
            ...(annRes.data || []).filter(a => a.event_date).map(a => ({ ...a, type: 'announcement' }))
         ];
         setCalendarItems(items);

      } catch (error) {
         console.error('Error fetching dashboard data:', error.message);
      } finally {
         setLoading(false);
      }
   }

   const renderHeader = () => {
      return (
         <div className="flex items-center justify-between mb-6">
            <div className="flex flex-col">
               <span className="text-xs font-black text-primary uppercase tracking-[0.2em] mb-1">Community Schedule</span>
               <h3 className="text-2xl font-black text-slate-900">{format(currentMonth, 'MMMM yyyy')}</h3>
            </div>
            <div className="flex items-center gap-2">
               <button
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors border border-slate-100 shadow-sm"
               >
                  <ChevronLeft className="w-5 h-5 text-slate-600" />
               </button>
               <button
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors border border-slate-100 shadow-sm"
               >
                  <ChevronRight className="w-5 h-5 text-slate-600" />
               </button>
            </div>
         </div>
      );
   };

   const renderDays = () => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return (
         <div className="grid grid-cols-7 mb-2">
            {days.map((day, i) => (
               <div key={i} className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">{day}</div>
            ))}
         </div>
      );
   };

   const renderCells = () => {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(monthStart);
      const startDate = startOfWeek(monthStart);
      const endDate = endOfWeek(monthEnd);

      const dateFormat = "d";
      const rows = [];
      let days = [];
      let day = startDate;
      let formattedDate = "";

      while (day <= endDate) {
         for (let i = 0; i < 7; i++) {
            formattedDate = format(day, dateFormat);
            const cloneDay = day;

            const dayItems = calendarItems.filter(item => item.event_date && isSameDay(parseISO(item.event_date), cloneDay));

            days.push(
               <div
                  key={day.toString()}
                  className={`relative min-h-[6rem] border border-slate-50 p-2 transition-all cursor-pointer hover:bg-slate-50/50 ${!isSameMonth(day, monthStart) ? "bg-slate-50/30 text-slate-300" : "text-slate-700 font-bold"
                     } ${isSameDay(day, selectedDate) ? "bg-primary/5 border-primary/20 ring-1 ring-inset ring-primary/10" : ""}`}
                  onClick={() => setSelectedDate(cloneDay)}
               >
                  <span className="text-sm">{formattedDate}</span>
                  <div className="mt-1 space-y-1 overflow-hidden">
                     {dayItems.map((item, idx) => (
                        <div
                           key={idx}
                           onClick={(ev) => { ev.stopPropagation(); setSelectedItem(item); }}
                           className={`text-[9px] px-1.5 py-0.5 rounded-md truncate font-black uppercase tracking-tighter shadow-sm transform hover:scale-105 transition-transform ${item.type === 'announcement' ? 'bg-blue-600 text-white' :
                              item.event_type === 'funeral' ? 'bg-slate-900 text-white' :
                                 item.event_type === 'pastor_visit' ? 'bg-secondary text-white' :
                                    item.event_type === 'midweek' ? 'bg-red-500 text-white' : 'bg-primary text-white'
                              }`}
                        >
                           {item.type === 'announcement' ? '📣 ' : ''}{item.title}
                        </div>
                     ))}
                  </div>
               </div>
            );
            day = addDays(day, 1);
         }
         rows.push(
            <div className="grid grid-cols-7" key={day.toString()}>
               {days}
            </div>
         );
         days = [];
      }
      return <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">{rows}</div>;
   };

   return (
      <div className="space-y-10 animate-in pb-20">
         <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
               <div className="flex items-center gap-2 mb-2">
                  <span className="p-1.5 bg-primary/5 text-primary rounded-lg border border-primary/10">
                     <LayoutDashboard className="w-4 h-4" />
                  </span>
                  <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Platform Overview</p>
               </div>
               <h1 className="text-4xl font-black text-slate-900 tracking-tight">Main Dashboard</h1>
               <p className="text-slate-500 mt-1 font-medium">Monitoring activities, contributions, and schedule</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-100 rounded-2xl shadow-sm">
               <Clock className="w-4 h-4 text-primary" />
               <span className="text-sm font-bold text-slate-600">{format(new Date(), 'EEEE, do MMMM')}</span>
            </div>
         </header>

         {/* Stats Grid */}
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card-premium border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
                     <DollarSign className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                     <p className="text-[10px] font-black text-primary uppercase tracking-widest leading-none mb-1">Available USD</p>
                     <h2 className="text-2xl font-black text-slate-900">${stats.usd_total.toLocaleString()}</h2>
                  </div>
               </div>
            </div>
            <div className="card-premium border-secondary/20 bg-secondary/5 hover:bg-secondary/10 transition-colors">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center border border-secondary/20">
                     <Coins className="w-6 h-6 text-secondary" />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-secondary uppercase tracking-widest leading-none mb-1">Available ZAR</p>
                      <h2 className="text-2xl font-black text-slate-900">R {stats.zar_total.toLocaleString()}</h2>
                   </div>
                </div>
             </div>
             <div className="card-premium bg-white">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100">
                      <Users className="w-6 h-6 text-emerald-600" />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Members</p>
                      <h2 className="text-2xl font-black text-slate-900">{stats.members.toLocaleString()}</h2>
                   </div>
                </div>
             </div>
             <div className="card-premium bg-white">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100">
                      <Activity className="w-6 h-6 text-blue-600" />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Active Events</p>
                      <h2 className="text-2xl font-black text-slate-900">{stats.activeEvents}</h2>
                   </div>
                </div>
             </div>
          </div>
 
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
             {/* Calendar Column */}
             <div className="lg:col-span-8 space-y-6">
               <div className="flex items-center justify-between px-2">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                     <CalendarIcon className="w-5 h-5 text-primary" />
                     Community Calendar
                  </h3>
               </div>

               <div className="animate-in">
                  {renderHeader()}
                  {renderDays()}
                  {renderCells()}
               </div>

               <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                     <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">News</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-primary rounded-full"></span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">General</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Midweek</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-secondary rounded-full"></span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Visits</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-slate-900 rounded-full"></span>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Funerals</span>
                     </div>
                  </div>
               </div>
            </div>

            {/* Announcements Sidebar */}
            <div className="lg:col-span-4 space-y-6">
               <div className="flex items-center justify-between pr-2">
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                     <Megaphone className="w-5 h-5 text-secondary" />
                     Latest Updates
                  </h3>
                  <NavLink to="/announcements" className="text-xs font-black text-secondary uppercase tracking-widest hover:text-primary">View All</NavLink>
               </div>

               <div className="space-y-4">
                  {loading ? (
                     Array(3).fill(0).map((_, i) => <div key={i} className="h-24 bg-slate-100 rounded-3xl animate-pulse"></div>)
                  ) : recentAnnouncements.length > 0 ? (
                     recentAnnouncements.map((ann) => (
                        <div key={ann.id} className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                           <div className="absolute top-0 left-0 w-1.5 h-full bg-secondary group-hover:w-2 transition-all"></div>
                           <p className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                              {format(new Date(ann.created_at), 'MMM d')}
                              <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                              {ann.category}
                           </p>
                           <h4 className="font-bold text-slate-900 mt-1 line-clamp-1">{ann.title}</h4>
                           <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed italic">{ann.message}</p>
                        </div>
                     ))
                  ) : (
                     <div className="p-8 text-center bg-white border border-slate-100 rounded-3xl italic text-slate-400 text-sm">
                        No recent announcements.
                     </div>
                  )}
               </div>

               {/* Quick Link Card */}

            </div>
         </div>

         {/* Item Details Overlay */}
         {selectedItem && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in duration-300 overflow-hidden">
               <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in-slide-up border border-slate-100">
                  <div className={`relative h-48 p-10 flex flex-col justify-end ${selectedItem.type === 'announcement' ? 'bg-blue-600' : 'bg-primary'}`}>
                     <div className="absolute top-6 right-6 flex gap-2">
                        <button onClick={() => setSelectedItem(null)} className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-sm transition-all">
                           <X className="w-6 h-6" />
                        </button>
                     </div>
                     <div className="flex flex-col gap-2">
                        <span className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-white self-start">
                           {selectedItem.type === 'announcement' ? 'Announcement' : 'Scheduled Event'}
                        </span>
                        <h2 className="text-3xl font-black text-white leading-tight">{selectedItem.title}</h2>
                     </div>
                  </div>

                  <div className="p-10 space-y-8">
                     <div className="grid grid-cols-2 gap-6">
                        <div className="flex items-center gap-4 group">
                           <div className="w-12 h-12 bg-slate-50 flex items-center justify-center rounded-2xl border border-slate-100 group-hover:bg-primary/5 group-hover:border-primary/20 transition-all">
                              <CalendarIcon className="w-6 h-6 text-primary" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</p>
                              <p className="text-base font-bold text-slate-800">{format(parseISO(selectedItem.event_date), 'MMMM do, yyyy')}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-4 group">
                           <div className="w-12 h-12 bg-slate-50 flex items-center justify-center rounded-2xl border border-slate-100 group-hover:bg-secondary/5 group-hover:border-secondary/20 transition-all">
                              <Clock className="w-6 h-6 text-secondary" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</p>
                              <p className="text-base font-bold text-slate-800">{selectedItem.event_time || 'Check with Admin'}</p>
                           </div>
                        </div>
                     </div>

                     <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 italic text-slate-600 leading-relaxed font-bold tracking-tight">
                        {selectedItem.description || selectedItem.message || 'No additional details provided.'}
                     </div>

                     <div className="pt-2">
                        <NavLink
                           to={selectedItem.type === 'announcement' ? "/announcements" : "/contributions"}
                           className={`w-full flex items-center justify-center gap-3 py-4 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all hover:-translate-y-1 ${selectedItem.type === 'announcement' ? 'bg-blue-600 shadow-blue-200 hover:bg-blue-700' : 'bg-primary shadow-primary/20 hover:bg-primary-light'}`}
                        >
                           {selectedItem.type === 'announcement' ? <Megaphone className="w-5 h-5" /> : <HandCoins className="w-5 h-5" />}
                           {selectedItem.type === 'announcement' ? 'View All Announcements' : 'Go to Contributions'}
                           <ChevronRight className="w-4 h-4 ml-2" />
                        </NavLink>
                     </div>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}
