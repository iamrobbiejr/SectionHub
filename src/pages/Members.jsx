import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Plus, 
  Users, 
  UserPlus, 
  Mail, 
  Phone, 
  Shield, 
  Search, 
  Filter, 
  MoreVertical, 
  Trash2, 
  Edit, 
  MapPin, 
  CheckCircle2, 
  X,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({ 
    full_name: '', 
    phone: '', 
    role: 'member', 
    address: '',
    section: '' 
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMembers();
    checkUser();
  }, []);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchMembers() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setMembers(data || []);
    } catch (error) {
      console.error('Error fetching members:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingMember) {
        const { error } = await supabase
          .from('profiles')
          .update(formData)
          .eq('id', editingMember.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('profiles')
          .insert([formData]);
        if (error) throw error;
      }

      setFormData({ full_name: '', phone: '', role: 'member', address: '', section: '' });
      setShowForm(false);
      setEditingMember(null);
      fetchMembers();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this member? This action cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', id);
      if (error) throw error;
      fetchMembers();
    } catch (error) {
      alert(error.message);
    }
  }

  const handleEdit = (member) => {
    setEditingMember(member);
    setFormData({
      full_name: member.full_name,
      phone: member.phone || '',
      role: member.role || 'member',
      address: member.address || '',
      section: member.section || ''
    });
    setShowForm(true);
  };

  const filteredMembers = members.filter(m => 
    m.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.phone?.includes(searchTerm)
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Member Directory</h1>
          <p className="text-slate-500 mt-1">Manage all community records without needing login credentials.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative group flex-1 md:w-64">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 group-hover:text-primary transition-colors" />
            <input 
              type="text" 
              placeholder="Search members..."
              className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {user && !showForm && (
            <button 
                onClick={() => setShowForm(true)}
                className="btn-primary flex items-center gap-2 py-2 text-sm"
            >
                <UserPlus className="w-4 h-4" />
                Add Member
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="card-premium border-primary/20 bg-primary/5 animate-in">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              {editingMember ? <Edit className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
              {editingMember ? 'Edit Member Record' : 'Create New Member Record'}
            </h2>
            <button 
              onClick={() => { setShowForm(false); setEditingMember(null); }}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-all shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Full Name</label>
                <input 
                  type="text" required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                  placeholder="e.g. Tendai Makuve"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 ml-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                    placeholder="+263 770 000 000"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-4">
               <div>
                  <label className="text-sm font-semibold text-slate-700 ml-1">Address / Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                      placeholder="e.g. Warren Park 1, Harare"
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                    />
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-sm font-semibold text-slate-700 ml-1">Section / Group</label>
                    <input 
                      type="text"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
                      placeholder="e.g. Section A"
                      value={formData.section}
                      onChange={(e) => setFormData({...formData, section: e.target.value})}
                    />
                 </div>
                 <div>
                    <label className="text-sm font-semibold text-slate-700 ml-1">Record Type</label>
                    <select 
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm cursor-pointer"
                      value={formData.role}
                      onChange={(e) => setFormData({...formData, role: e.target.value})}
                    >
                      <option value="member">General Member</option>
                      <option value="admin">Administrator Record</option>
                    </select>
                 </div>
               </div>
            </div>
            
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
               <button 
                  type="button" 
                  onClick={() => { setShowForm(false); setEditingMember(null); }} 
                  className="px-6 py-2.5 text-slate-500 font-medium hover:bg-white rounded-xl transition-all"
               >
                  Cancel
               </button>
               <button 
                  type="submit" 
                  disabled={saving} 
                  className="btn-primary px-8 flex items-center gap-2"
               >
                  {saving ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : (editingMember ? 'Update Member' : 'Save Member')}
               </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-in">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Contact</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Address</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-6 py-8"><div className="h-10 bg-slate-50 rounded-lg w-full"></div></td>
                  </tr>
                ))
              ) : filteredMembers.length > 0 ? (
                filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/5 rounded-full flex items-center justify-center text-primary font-bold">
                          {member.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 leading-none">{member.full_name}</p>
                          <p className="text-xs text-slate-400 mt-1">{member.section || 'General'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                        member.role === 'admin' ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20' : 
                        'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        <Shield className="w-3 h-3" />
                        {member.role === 'admin' ? 'Leader' : 'Member'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-600 flex items-center gap-2 font-medium">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> 
                        {member.phone || 'N/A'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-600 flex items-center gap-2 truncate max-w-[200px]">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        {member.address || 'Not specified'}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {user && (
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                                onClick={() => handleEdit(member)}
                                className="p-2 text-slate-400 hover:text-primary hover:bg-white rounded-lg transition-colors"
                            >
                                <Edit className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => handleDelete(member.id)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-white rounded-lg transition-colors"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <Users className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-slate-700">No members found</h3>
                    <p className="text-slate-500">Try adjusting your search or add a new record.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
