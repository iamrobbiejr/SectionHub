import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Plus,
  Megaphone,
  Calendar,
  Tag,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Clock,
  X
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    category: 'general',
    event_date: '',
    event_time: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchAnnouncements() {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (error) {
      console.error('Error fetching announcements:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('announcements')
        .insert([{
          ...formData,
          event_date: formData.event_date || null,
          event_time: formData.event_time || null,
          created_by: user.id
        }]);

      if (error) throw error;

      setFormData({ title: '', message: '', category: 'general', event_date: '', event_time: '' });
      setShowForm(false);
      fetchAnnouncements();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchAnnouncements();
    } catch (error) {
      alert(error.message);
    }
  }

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'funeral': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'pastor_visit': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'midweek': return 'bg-red-50 text-red-700 border-red-100';
      default: return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Announcements</h1>
          <p className="text-slate-500 mt-1">Stay updated with the latest section news</p>
        </div>

        {user && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Announcement
          </button>
        )}
      </div>

      {showForm && (
        <div className="card-premium border-primary/20 bg-primary/5 shadow-xl animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <Megaphone className="w-5 h-5" />
              Create Announcement
            </h2>
            <button
              onClick={() => setShowForm(false)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleCreate} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midweek Service Reminder"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-white shadow-sm"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Category</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <select
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-white appearance-none shadow-sm cursor-pointer"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="general">General</option>
                    <option value="funeral">Funeral</option>
                    <option value="pastor_visit">Pastor Visit</option>
                    <option value="midweek">Midweek Service</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Event Date (Optional for Calendar)</label>
                <input
                  type="date"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-white shadow-sm"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Event Time (Optional)</label>
                <input
                  type="time"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all bg-white shadow-sm"
                  value={formData.event_time}
                  onChange={(e) => setFormData({ ...formData, event_time: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2.5 text-slate-600 font-semibold hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-8 flex items-center gap-2 min-w-[140px] justify-center"
              >
                {saving ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Post Announcement
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-48 bg-slate-100 rounded-2xl animate-pulse border border-slate-50"></div>
          ))
        ) : announcements.length > 0 ? (
          announcements.map((ann, idx) => (
            <div key={ann.id} className="card-premium group relative animate-in" style={{ animationDelay: `${idx * 0.05}s` }}>
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getCategoryColor(ann.category)}`}>
                      {ann.category.replace('_', ' ')}
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-400 text-sm font-medium">
                      <Clock className="w-4 h-4" />
                      Posted {format(new Date(ann.created_at), 'MMM d, yyyy')}
                    </span>
                    {ann.event_date && (
                      <span className="flex items-center gap-1.5 text-primary text-sm font-bold">
                        <Calendar className="w-4 h-4" />
                        Scheduled: {format(parseISO(ann.event_date), 'MMMM d, yyyy')}
                        {ann.event_time && ` at ${ann.event_time}`}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-slate-900 group-hover:text-primary transition-colors">{ann.title}</h2>
                    <p className="mt-3 text-slate-600 leading-relaxed whitespace-pre-wrap">{ann.message}</p>
                  </div>
                </div>

                {user && (
                  <div className="flex md:flex-col items-center gap-2 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-6">
                    <button
                      onClick={() => handleDelete(ann.id)}
                      className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      title="Delete announcement"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
            <div className="bg-white w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-sm mb-4">
              <AlertCircle className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700">No announcements yet</h3>
            <p className="text-slate-500">Check back later for updates from the section leadership.</p>
          </div>
        )}
      </div>
    </div>
  );
}
