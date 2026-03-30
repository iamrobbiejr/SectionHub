import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Plus, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw, 
  DollarSign, 
  Coins, 
  History, 
  TrendingUp,
  Search,
  Filter,
  X,
  CreditCard,
  Banknote,
  ShieldAlert,
  ArrowRightLeft,
  ChevronRight
} from 'lucide-react';
import { format } from 'date-fns';

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('all');

  const [accountData, setAccountData] = useState({ name: '', description: '' });
  const [expenseData, setExpenseData] = useState({ account_id: '', amount: '', currency: 'USD', description: '' });
  const [transferData, setTransferData] = useState({ from_account_id: '', to_account_id: '', amount: '', currency: 'USD', description: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    checkUser();
    fetchData();
  }, []);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  }

  async function fetchData() {
    try {
      setLoading(true);
      const [accRes, ledRes] = await Promise.all([
        supabase.from('accounts').select('*').order('name'),
        supabase.from('ledger_entries').select('*').order('created_at', { ascending: false }).limit(50)
      ]);
      setAccounts(accRes.data || []);
      setLedger(ledRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAccount(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('accounts').insert([accountData]);
      if (error) throw error;
      setAccountData({ name: '', description: '' });
      setShowAccountForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRecordExpense(e) {
    e.preventDefault();
    if (!expenseData.account_id) return alert("Select an account.");
    setSaving(true);
    try {
      // 1. Get current balance
      const account = accounts.find(a => a.id === expenseData.account_id);
      const balanceField = expenseData.currency === 'USD' ? 'balance_usd' : 'balance_zar';
      const newBalance = (Number(account[balanceField]) || 0) - Number(expenseData.amount);

      // 2. Insert ledger entry
      const { error: ledError } = await supabase.from('ledger_entries').insert([{
        account_id: expenseData.account_id,
        entry_type: 'EXPENSE',
        amount: expenseData.amount,
        currency: expenseData.currency,
        description: expenseData.description,
        recorded_by: user.id
      }]);
      if (ledError) throw ledError;

      // 3. Update account balance
      const { error: accError } = await supabase.from('accounts').update({
        [balanceField]: newBalance
      }).eq('id', expenseData.account_id);
      if (accError) throw accError;

      setExpenseData({ account_id: '', amount: '', currency: 'USD', description: '' });
      setShowExpenseForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleTransferFunds(e) {
    e.preventDefault();
    if (!transferData.from_account_id || !transferData.to_account_id) return alert("Select both accounts.");
    if (transferData.from_account_id === transferData.to_account_id) return alert("Cannot transfer to the same account.");
    
    setSaving(true);
    try {
      const fromAcc = accounts.find(a => a.id === transferData.from_account_id);
      const toAcc = accounts.find(a => a.id === transferData.to_account_id);
      const balanceField = transferData.currency === 'USD' ? 'balance_usd' : 'balance_zar';
      
      const newFromBalance = (Number(fromAcc[balanceField]) || 0) - Number(transferData.amount);
      const newToBalance = (Number(toAcc[balanceField]) || 0) + Number(transferData.amount);

      // 1. Ledger Entry for From Account (Expense/Outgoing)
      const { error: e1 } = await supabase.from('ledger_entries').insert([{
        account_id: transferData.from_account_id,
        entry_type: 'EXPENSE',
        amount: transferData.amount,
        currency: transferData.currency,
        description: `Transfer to ${toAcc.name}: ${transferData.description}`,
        recorded_by: user.id
      }]);
      if (e1) throw e1;

      // 2. Ledger Entry for To Account (Income/Incoming)
      const { error: e2 } = await supabase.from('ledger_entries').insert([{
        account_id: transferData.to_account_id,
        entry_type: 'INCOME',
        amount: transferData.amount,
        currency: transferData.currency,
        description: `Transfer from ${fromAcc.name}: ${transferData.description}`,
        recorded_by: user.id
      }]);
      if (e2) throw e2;

      // 3. Update Balances
      await supabase.from('accounts').update({ [balanceField]: newFromBalance }).eq('id', transferData.from_account_id);
      await supabase.from('accounts').update({ [balanceField]: newToBalance }).eq('id', transferData.to_account_id);

      setTransferData({ from_account_id: '', to_account_id: '', amount: '', currency: 'USD', description: '' });
      setShowTransferForm(false);
      fetchData();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  const totalUsd = accounts.reduce((sum, a) => sum + (Number(a.balance_usd) || 0), 0);
  const totalZar = accounts.reduce((sum, a) => sum + (Number(a.balance_zar) || 0), 0);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20 animate-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Fund Accounts</h1>
          <p className="text-slate-500 mt-1 font-medium">Manage liquid funds and track expenditures for transparency</p>
        </div>
        
        {user && (
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => setShowExpenseForm(true)}
              className="px-4 py-2 bg-red-50 text-red-600 rounded-xl font-bold text-sm border border-red-100 hover:bg-red-100 transition-all flex items-center gap-2"
            >
              <ArrowUpRight className="w-4 h-4" />
              Record Expense
            </button>
            <button 
              onClick={() => setShowTransferForm(true)}
              className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm border border-blue-100 hover:bg-blue-100 transition-all flex items-center gap-2"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Transfer Funds
            </button>
            <button 
              onClick={() => setShowAccountForm(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              New Account
            </button>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-premium border-primary/20 bg-primary shadow-lg shadow-primary/20 text-white">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                 <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                 <p className="text-[10px] font-black text-white/60 uppercase tracking-widest leading-none mb-1">Total Available USD</p>
                 <h2 className="text-2xl font-black">${totalUsd.toLocaleString()}</h2>
              </div>
           </div>
        </div>
        <div className="card-premium border-secondary/20 bg-secondary shadow-lg shadow-secondary/20 text-white">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                 <Coins className="w-6 h-6 text-white" />
              </div>
              <div>
                 <p className="text-[10px] font-black text-white/60 uppercase tracking-widest leading-none mb-1">Total Available ZAR</p>
                 <h2 className="text-2xl font-black">R {totalZar.toLocaleString()}</h2>
              </div>
           </div>
        </div>
        <div className="card-premium lg:col-span-2">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100">
                 <History className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Recent Activity</p>
                 <h2 className="text-xl font-black text-slate-800">{ledger.length} Transaction Records</h2>
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Accounts List */}
        <div className="lg:col-span-5 space-y-6">
          <h3 className="text-sm font-black text-primary uppercase tracking-[0.2em] px-1">Fund Categories</h3>
          <div className="space-y-4">
            {loading ? (
              Array(3).fill(0).map((_, i) => <div key={i} className="h-24 bg-slate-100 rounded-3xl animate-pulse"></div>)
            ) : accounts.length > 0 ? (
              accounts.map((acc) => (
                <div key={acc.id} onClick={() => setSelectedAccountId(acc.id === selectedAccountId ? 'all' : acc.id)} className={`p-6 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden group ${selectedAccountId === acc.id ? 'ring-2 ring-primary ring-inset' : ''}`}>
                  <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full -mr-4 -mt-4 group-hover:scale-110 transition-transform"></div>
                  <div className="flex justify-between items-start relative z-10">
                    <div>
                      <h4 className="font-bold text-slate-900 group-hover:text-primary transition-colors">{acc.name}</h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">{acc.description || 'No description'}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-slate-300 transition-transform ${selectedAccountId === acc.id ? 'rotate-90 text-primary' : ''}`} />
                  </div>
                  <div className="mt-6 flex gap-6 border-t border-slate-50 pt-4">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">USD Balance</p>
                      <p className="font-black text-slate-700 text-sm">${(Number(acc.balance_usd) || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ZAR Balance</p>
                      <p className="font-black text-slate-700 text-sm">R {(Number(acc.balance_zar) || 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center bg-white border border-dashed border-slate-200 rounded-3xl text-slate-400 text-sm">
                 No accounts found. Create your first fund category.
              </div>
            )}
          </div>
        </div>

        {/* Ledger Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between px-1">
             <h3 className="text-sm font-black text-primary uppercase tracking-[0.2em]">Transaction Ledger</h3>
             <span className="text-[10px] bg-slate-100 px-2 py-1 rounded-md text-slate-500 font-bold uppercase tracking-widest">
               {selectedAccountId === 'all' ? 'All Records' : `Filtering: ${accounts.find(a => a.id === selectedAccountId)?.name}`}
             </span>
          </div>

          <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-sm">
             <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                   <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                         <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date & Source</th>
                         <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Description</th>
                         <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Amount</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {ledger
                        .filter(entry => selectedAccountId === 'all' || entry.account_id === selectedAccountId)
                        .map((entry) => {
                         const account = accounts.find(a => a.id === entry.account_id);
                         return (
                           <tr key={entry.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4">
                                 <p className="text-xs font-bold text-slate-800">{format(new Date(entry.created_at), 'MMM d, yyyy')}</p>
                                 <p className="text-[10px] text-primary/70 font-black uppercase tracking-tighter mt-0.5">{account?.name || 'Unknown'}</p>
                              </td>
                              <td className="px-6 py-4">
                                 <div className="flex items-center gap-2">
                                    <span className={`w-1.5 h-1.5 rounded-full ${entry.entry_type === 'INCOME' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                    <p className="text-xs text-slate-600 font-medium line-clamp-1">{entry.description}</p>
                                 </div>
                              </td>
                              <td className="px-6 py-4 text-right">
                                 <p className={`text-sm font-black ${entry.entry_type === 'INCOME' ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {entry.entry_type === 'INCOME' ? '+' : '-'} {entry.currency === 'USD' ? '$' : 'R'} {Number(entry.amount).toLocaleString()}
                                 </p>
                              </td>
                           </tr>
                         );
                      })}
                      {ledger.length === 0 && (
                        <tr>
                           <td colSpan={3} className="px-6 py-12 text-center text-sm text-slate-400 italic">No ledger entries found.</td>
                        </tr>
                      )}
                   </tbody>
                </table>
             </div>
             <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-center">
                <button onClick={fetchData} className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 hover:text-primary transition-colors">
                   <RefreshCw className="w-3 h-3" />
                   Sync Ledger
                </button>
             </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAccountForm && (
        <Modal onClose={() => setShowAccountForm(false)} title="Create New Fund Account" icon={<Wallet className="w-5 h-5" />}>
           <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Account Name</label>
                 <input type="text" required value={accountData.name} onChange={e => setAccountData({...accountData, name: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none" placeholder="e.g. Cleaning Fund" />
              </div>
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Description</label>
                 <textarea rows={3} value={accountData.description} onChange={e => setAccountData({...accountData, description: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none" placeholder="Purpose of this account..." />
              </div>
              <button type="submit" disabled={saving} className="w-full btn-primary h-12 flex items-center justify-center gap-2">
                 {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Create Account'}
              </button>
           </form>
        </Modal>
      )}

      {showExpenseForm && (
        <Modal onClose={() => setShowExpenseForm(false)} title="Record Expenditure" icon={<ArrowUpRight className="w-5 h-5 text-red-500" />}>
           <form onSubmit={handleRecordExpense} className="space-y-5">
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">From Account</label>
                 <select required value={expenseData.account_id} onChange={e => setExpenseData({...expenseData, account_id: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none">
                    <option value="">Select Account...</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                 </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Currency</label>
                    <select value={expenseData.currency} onChange={e => setExpenseData({...expenseData, currency: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none">
                       <option value="USD">USD ($)</option>
                       <option value="ZAR">ZAR (R)</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Amount</label>
                    <input type="number" step="0.01" required value={expenseData.amount} onChange={e => setExpenseData({...expenseData, amount: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none" placeholder="0.00" />
                 </div>
              </div>
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Reason / Description</label>
                 <input type="text" required value={expenseData.description} onChange={e => setExpenseData({...expenseData, description: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none" placeholder="e.g. Bought vacuum cleaner" />
              </div>
              <button type="submit" disabled={saving} className="w-full bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-widest h-12 rounded-xl flex items-center justify-center gap-2 mt-4 shadow-lg shadow-red-100 transition-all">
                 {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Deduct Funds'}
              </button>
           </form>
        </Modal>
      )}

      {showTransferForm && (
        <Modal onClose={() => setShowTransferForm(false)} title="Internal Fund Transfer" icon={<ArrowRightLeft className="w-5 h-5 text-blue-500" />}>
           <form onSubmit={handleTransferFunds} className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">From Account</label>
                    <select required value={transferData.from_account_id} onChange={e => setTransferData({...transferData, from_account_id: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none">
                       <option value="">Source...</option>
                       {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                 </div>
                 <div className="flex justify-center -my-2 relative z-10">
                    <div className="bg-white p-1 rounded-full border border-slate-100 text-slate-300">
                       <ArrowDownLeft className="w-4 h-4" />
                    </div>
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">To Account</label>
                    <select required value={transferData.to_account_id} onChange={e => setTransferData({...transferData, to_account_id: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none">
                       <option value="">Destination...</option>
                       {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Currency</label>
                    <select value={transferData.currency} onChange={e => setTransferData({...transferData, currency: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none">
                       <option value="USD">USD ($)</option>
                       <option value="ZAR">ZAR (R)</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Amount</label>
                    <input type="number" step="0.01" required value={transferData.amount} onChange={e => setTransferData({...transferData, amount: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none" placeholder="0.00" />
                 </div>
              </div>
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Description (Internal Note)</label>
                 <input type="text" value={transferData.description} onChange={e => setTransferData({...transferData, description: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl mt-1.5 focus:ring-2 focus:ring-primary/20 transition-all outline-none" placeholder="Internal allocation" />
              </div>
              <button type="submit" disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest h-12 rounded-xl flex items-center justify-center gap-2 mt-4 shadow-lg shadow-blue-100 transition-all">
                 {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Execute Transfer'}
              </button>
           </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, title, onClose, icon }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in duration-200">
       <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in-slide-up">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-50 rounded-lg text-primary border border-slate-100">
                   {icon}
                </div>
                <h2 className="text-lg font-bold text-slate-900">{title}</h2>
             </div>
             <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                <X className="w-5 h-5" />
             </button>
          </div>
          <div className="p-8">
             {children}
          </div>
       </div>
    </div>
  );
}
