import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  UserPlus, 
  ShieldCheck, 
  Mail, 
  Shield, 
  Trash2, 
  ExternalLink, 
  AlertCircle,
  Clock,
  CheckCircle2,
  X
} from 'lucide-react';
import { format } from 'date-fns';

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteData, setInviteData] = useState({ email: '', role: 'secretary' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStaff();
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchStaff() {
    try {
      setLoading(true);
      // Fetch staff details joined with profiles or just the staff table
      // Note: We can't join with auth.users directly from the client.
      // We will rely on the staff table which should contain email/role info.
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error fetching staff:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddStaff(e) {
    e.preventDefault();
    setSaving(true);
    try {
      // In a real production app with Service Role edge functions, 
      // you would call an edge function to invite the user.
      // For this implementation, we record the intent in the staff table 
      // and provide instructions for the Supabase Dashboard.
      
      const { error } = await supabase
        .from('staff')
        .insert([{ 
          role: inviteData.role,
          // We'll store the email for record until they link up via Auth
          // (Adding a custom email column to staff table if needed)
        }]);

      if (error) throw error;
      alert("Staff record created. Please ensure you invite this email via the Supabase Dashboard to grant login access.");
      setShowInviteForm(false);
      fetchStaff();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  const getRoleBadge = (role) => {
    switch(role) {
      case 'admin': return 'bg-primary text-white border-primary shadow-sm shadow-primary/20';
      case 'treasurer': return 'bg-emerald-500 text-white border-emerald-500 shadow-sm shadow-emerald-200';
      case 'secretary': return 'bg-secondary text-white border-secondary shadow-sm shadow-secondary/20';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Staff Management</h1>
          <p className="text-slate-500 mt-1">Manage administrative access (Admins, Treasurers, and Secretaries).</p>
        </div>
        
        {user && !showInviteForm && (
          <button 
            onClick={() => setShowInviteForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            Invite New Staff
          </button>
        )}
      </div>

      {showInviteForm && (
        <div className="card-premium border-primary/20 bg-primary/5 animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Invite Portal
            </h2>
            <button onClick={() => setShowInviteForm(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm">
                <X className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm mb-6 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-primary mt-1 flex-shrink-0" />
            <div>
                <p className="text-sm text-slate-700 font-medium">Invitation Policy</p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    By adding staff here, you define their **system role**. You must also send an invitation via the **Supabase Dashboard &gt; Authentication** to enable their login account.
                </p>
                <a 
                    href="https://supabase.com/dashboard/project/_/auth/users" 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary text-xs font-bold mt-3 hover:underline"
                >
                    Open Supabase Auth
                    <ExternalLink className="w-3 h-3" />
                </a>
            </div>
          </div>

          <form onSubmit={handleAddStaff} className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Staff Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="email" required
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                    placeholder="staff@sectionhub.com"
                    value={inviteData.email}
                    onChange={(e) => setInviteData({...inviteData, email: e.target.value})}
                  />
                </div>
             </div>
             <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">System Role</label>
                <div className="relative">
                  <Shield className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <select 
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm cursor-pointer"
                    value={inviteData.role}
                    onChange={(e) => setInviteData({...inviteData, role: e.target.value})}
                  >
                    <option value="admin">Administrator</option>
                    <option value="treasurer">Treasurer</option>
                    <option value="secretary">Secretary</option>
                  </select>
                </div>
             </div>
             
             <div className="md:col-span-2 flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowInviteForm(false)} className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-8 flex items-center gap-2">
                    {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Grant Role Access'}
                </button>
             </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          Array(2).fill(0).map((_, i) => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse"></div>)
        ) : staff.length > 0 ? (
          staff.map((member) => (
            <div key={member.id} className="card-premium flex items-center justify-between p-5 hover:border-primary/20 transition-all group animate-in">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-primary/5 rounded-2xl flex items-center justify-center text-primary font-black text-lg">
                    {member.user_id ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <Clock className="w-6 h-6 text-amber-500" />}
                 </div>
                 <div>
                    <div className="flex items-center gap-3">
                        <p className="font-bold text-slate-900 leading-none">Administrative Staff</p>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${getRoleBadge(member.role)}`}>
                            {member.role}
                        </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-2">
                        {member.user_id ? 'Authenticated Access' : 'Pending Auth Link'}
                        <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                        Added {format(new Date(member.created_at), 'MMM d, yyyy')}
                    </p>
                 </div>
              </div>

              <div className="flex items-center gap-2">
                 {user && (
                    <button className="p-2.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                        <Trash2 className="w-5 h-5" />
                    </button>
                 )}
              </div>
            </div>
          ))
        ) : (
          <div className="py-20 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
             <Shield className="w-12 h-12 text-slate-200 mx-auto mb-4" />
             <h3 className="text-lg font-bold text-slate-700">No staff members yet</h3>
             <p className="text-slate-500">Add people who need management access to SectionHub.</p>
          </div>
        )}
      </div>

      <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200/50 flex flex-col md:flex-row items-center gap-8 justify-between">
         <div className="max-w-md">
            <h4 className="text-xl font-bold text-slate-900">Invite by Email Information</h4>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed font-medium">
                The SectionHub invitation system ensures maximum security. When you grant a role here, you define what they can see. When you invite via Supabase, you define how they log in.
            </p>
         </div>
         <div className="flex gap-4">
            <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center font-black text-primary text-xl mb-2">1</div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Assign Role</p>
            </div>
            <div className="w-10 h-[1px] bg-slate-200 mt-6"></div>
            <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center font-black text-primary text-xl mb-2">2</div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Send Invite</p>
            </div>
            <div className="w-10 h-[1px] bg-slate-200 mt-6"></div>
            <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 flex items-center justify-center font-black text-xl mb-2">3</div>
                <p className="text-[10px] font-black text-primary uppercase tracking-widest">Staff Logs In</p>
            </div>
         </div>
      </div>
    </div>
  );
}
