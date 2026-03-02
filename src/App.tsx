import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  ListTodo, 
  LogOut, 
  User as UserIcon, 
  ShieldCheck, 
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  ChevronRight,
  ClipboardList,
  History,
  X,
  Search,
  Building2,
  DoorOpen,
  MessageSquare,
  TrendingUp,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Complaint, ComplaintCategory, ComplaintHistory } from './types';

const CATEGORIES: ComplaintCategory[] = ['Electrical', 'Plumbing', 'Carpentry', 'Internet', 'Cleaning', 'Other'];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'login' | 'register' | 'dashboard' | 'profile'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auth State
  const [authForm, setAuthForm] = useState({ username: '', password: '', role: 'student' as 'student' | 'admin' });

  // Profile State
  const [profileForm, setProfileForm] = useState({ full_name: '', email: '', phone: '' });

  // Student State
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [expandedComplaintId, setExpandedComplaintId] = useState<number | null>(null);
  const [studentComplaintHistory, setStudentComplaintHistory] = useState<Record<number, ComplaintHistory[]>>({});
  const [newComplaint, setNewComplaint] = useState({
    category: 'Electrical' as ComplaintCategory,
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    room_number: '',
    block: ''
  });
  const [studentSearch, setStudentSearch] = useState('');

  // Admin State
  const [adminComplaints, setAdminComplaints] = useState<Complaint[]>([]);
  const [filter, setFilter] = useState({ status: 'all', category: 'all' });
  const [adminSearch, setAdminSearch] = useState('');
  const [selectedHistory, setSelectedHistory] = useState<ComplaintHistory[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyComplaintId, setHistoryComplaintId] = useState<number | null>(null);

  // Status Update Modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusUpdateData, setStatusUpdateData] = useState<{ id: number, status: string, comment: string } | null>(null);

  useEffect(() => {
    if (user) {
      fetchComplaints();
      setProfileForm({
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  const fetchComplaints = async () => {
    if (!user) return;
    try {
      const endpoint = user.role === 'admin' ? '/api/complaints/admin' : `/api/complaints/student/${user.id}`;
      const res = await fetch(endpoint);
      const data = await res.json();
      if (user.role === 'admin') setAdminComplaints(data);
      else setComplaints(data);
    } catch (err) {
      console.error('Failed to fetch complaints');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = view === 'login' ? '/api/login' : '/api/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data);
        setView('dashboard');
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  const submitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newComplaint, student_id: user.id })
      });
      if (res.ok) {
        setNewComplaint({ category: 'Electrical', description: '', priority: 'medium', room_number: '', block: '' });
        fetchComplaints();
      }
    } catch (err) {
      console.error('Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async () => {
    if (!statusUpdateData) return;
    try {
      const res = await fetch(`/api/complaints/${statusUpdateData.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: statusUpdateData.status, 
          admin_id: user?.id,
          comment: statusUpdateData.comment 
        })
      });
      if (res.ok) {
        setIsStatusModalOpen(false);
        setStatusUpdateData(null);
        fetchComplaints();
      }
    } catch (err) {
      console.error('Update failed');
    }
  };

  const fetchHistory = async (id: number, forStudentView = false) => {
    try {
      const res = await fetch(`/api/complaints/${id}/history`);
      const data = await res.json();
      if (forStudentView) {
        setStudentComplaintHistory(prev => ({ ...prev, [id]: data }));
      } else {
        setSelectedHistory(data);
        setHistoryComplaintId(id);
        setIsHistoryModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch history');
    }
  };

  const toggleExpand = (id: number) => {
    if (expandedComplaintId === id) {
      setExpandedComplaintId(null);
    } else {
      setExpandedComplaintId(id);
      if (!studentComplaintHistory[id]) {
        fetchHistory(id, true);
      }
    }
  };

  const logout = () => {
    setUser(null);
    setView('login');
    setAuthForm({ username: '', password: '', role: 'student' });
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm)
      });
      if (res.ok) {
        setUser({ ...user, ...profileForm });
        setView('dashboard');
      } else {
        setError('Failed to update profile');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-black/5"
        >
          <div className="p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center">
                <ShieldCheck className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">HostelOps</h1>
                <p className="text-sm text-zinc-500">Complaint Management System</p>
              </div>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Username</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                  placeholder="Enter your username"
                  value={authForm.username}
                  onChange={e => setAuthForm({...authForm, username: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Password</label>
                <input
                  type="password"
                  required
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                  placeholder="••••••••"
                  value={authForm.password}
                  onChange={e => setAuthForm({...authForm, password: e.target.value})}
                />
              </div>
              
              {view === 'register' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Role</label>
                  <select
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                    value={authForm.role}
                    onChange={e => setAuthForm({...authForm, role: e.target.value as 'student' | 'admin'})}
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}

              {error && <p className="text-red-500 text-sm font-medium px-1">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-black text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50 mt-4"
              >
                {loading ? 'Processing...' : view === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button 
                onClick={() => setView(view === 'login' ? 'register' : 'login')}
                className="text-sm text-zinc-500 hover:text-black transition-colors"
              >
                {view === 'login' ? "Don't have an account? Register" : "Already have an account? Login"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F4] font-sans text-zinc-900">
      {/* Navigation */}
      <nav className="bg-white border-bottom border-zinc-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6" />
              <span className="font-bold text-xl tracking-tight">HostelOps</span>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setView(view === 'profile' ? 'dashboard' : 'profile')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all ${view === 'profile' ? 'bg-black text-white' : 'bg-zinc-100 hover:bg-zinc-200'}`}
              >
                <UserIcon className={`w-4 h-4 ${view === 'profile' ? 'text-white' : 'text-zinc-500'}`} />
                <span className="text-sm font-medium">{user.username}</span>
                <span className={`text-[10px] uppercase font-bold tracking-widest px-1.5 rounded-md border ${view === 'profile' ? 'bg-white/20 border-white/20' : 'bg-white border-zinc-200 text-zinc-400'}`}>{user.role}</span>
              </button>
              <button 
                onClick={logout}
                className="p-2 hover:bg-zinc-100 rounded-full transition-colors text-zinc-500 hover:text-red-600"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'profile' ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto"
          >
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-hidden">
              <div className="p-8 border-b border-zinc-100 bg-zinc-50/50">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center">
                    <UserIcon className="text-white w-8 h-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">Personal Profile</h2>
                    <p className="text-zinc-500">Manage your account information and contact details.</p>
                  </div>
                </div>
              </div>
              
              <form onSubmit={handleProfileUpdate} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Full Name</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                      placeholder="Enter your full name"
                      value={profileForm.full_name}
                      onChange={e => setProfileForm({...profileForm, full_name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Email Address</label>
                    <input
                      type="email"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                      placeholder="your@email.com"
                      value={profileForm.email}
                      onChange={e => setProfileForm({...profileForm, email: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 ml-1">Phone Number</label>
                    <input
                      type="tel"
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                      placeholder="+1 (555) 000-0000"
                      value={profileForm.phone}
                      onChange={e => setProfileForm({...profileForm, phone: e.target.value})}
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setView('dashboard')}
                    className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-600 rounded-xl font-semibold hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 bg-black text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        ) : user.role === 'student' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Submit Form */}
            <div className="lg:col-span-1">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-200"
              >
                <div className="flex items-center gap-2 mb-6">
                  <PlusCircle className="w-5 h-5 text-zinc-400" />
                  <h2 className="text-lg font-bold">New Complaint</h2>
                </div>
                <form onSubmit={submitComplaint} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Block</label>
                      <input
                        type="text"
                        required
                        className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                        placeholder="e.g. A-Block"
                        value={newComplaint.block}
                        onChange={e => setNewComplaint({...newComplaint, block: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Room No.</label>
                      <input
                        type="text"
                        required
                        className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                        placeholder="e.g. 302"
                        value={newComplaint.room_number}
                        onChange={e => setNewComplaint({...newComplaint, room_number: e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Category</label>
                    <select
                      className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                      value={newComplaint.category}
                      onChange={e => setNewComplaint({...newComplaint, category: e.target.value as ComplaintCategory})}
                    >
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Priority</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['low', 'medium', 'high'] as const).map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setNewComplaint({...newComplaint, priority: p})}
                          className={`py-2 rounded-xl text-xs font-bold uppercase tracking-widest border transition-all ${
                            newComplaint.priority === p 
                              ? 'bg-black text-white border-black' 
                              : 'bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Description</label>
                    <textarea
                      required
                      rows={4}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all resize-none"
                      placeholder="Describe the issue in detail..."
                      value={newComplaint.description}
                      onChange={e => setNewComplaint({...newComplaint, description: e.target.value})}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-black text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Submitting...' : 'Submit Complaint'}
                  </button>
                </form>
              </motion.div>
            </div>

            {/* Complaint List */}
            <div className="lg:col-span-2 space-y-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input 
                  type="text"
                  placeholder="Search your complaints..."
                  className="w-full pl-11 pr-4 py-3 bg-white border border-zinc-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                />
              </div>

              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-hidden"
              >
                <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <ListTodo className="w-5 h-5 text-zinc-400" />
                    <h2 className="text-lg font-bold">My Complaints</h2>
                  </div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{complaints.length} Total</span>
                </div>
                <div className="divide-y divide-zinc-100">
                  {complaints.length === 0 ? (
                    <div className="p-12 text-center">
                      <ClipboardList className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
                      <p className="text-zinc-500">No complaints submitted yet.</p>
                    </div>
                  ) : (
                    complaints
                      .filter(c => c.description.toLowerCase().includes(studentSearch.toLowerCase()) || c.category.toLowerCase().includes(studentSearch.toLowerCase()))
                      .map(c => (
                      <div key={c.id} className="border-b border-zinc-100 last:border-0">
                        <button 
                          onClick={() => toggleExpand(c.id)}
                          className={`w-full text-left p-6 hover:bg-zinc-50 transition-colors group ${expandedComplaintId === c.id ? 'bg-zinc-50' : ''}`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-3">
                              <span className={`w-2 h-2 rounded-full ${
                                c.status === 'pending' ? 'bg-amber-400' :
                                c.status === 'in-progress' ? 'bg-blue-400' :
                                c.status === 'resolved' ? 'bg-emerald-400' : 'bg-rose-400'
                              }`} />
                              <h3 className="font-bold text-zinc-900">{c.category}</h3>
                              <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                c.priority === 'high' ? 'text-rose-600 border-rose-100 bg-rose-50' :
                                c.priority === 'medium' ? 'text-amber-600 border-amber-100 bg-amber-50' :
                                'text-zinc-500 border-zinc-100 bg-zinc-50'
                              }`}>
                                {c.priority}
                              </span>
                            </div>
                            <span className="text-xs text-zinc-400 font-medium">{new Date(c.created_at).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-4 mb-3">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                              <Building2 className="w-3 h-3" />
                              {c.block}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                              <DoorOpen className="w-3 h-3" />
                              Room {c.room_number}
                            </div>
                          </div>
                          <p className={`text-sm text-zinc-600 mb-4 ${expandedComplaintId === c.id ? '' : 'line-clamp-2'}`}>{c.description}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {c.status === 'pending' && <Clock className="w-3.5 h-3.5 text-amber-500" />}
                              {c.status === 'resolved' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                              {c.status === 'rejected' && <AlertCircle className="w-3.5 h-3.5 text-rose-500" />}
                              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">{c.status.replace('-', ' ')}</span>
                            </div>
                            <motion.div
                              animate={{ rotate: expandedComplaintId === c.id ? 90 : 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
                            </motion.div>
                          </div>
                        </button>

                        <AnimatePresence>
                          {expandedComplaintId === c.id && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden bg-zinc-50/50"
                            >
                              <div className="px-6 pb-6 pt-2 space-y-6">
                                <div className="h-px bg-zinc-200 w-full" />
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                  <div>
                                    <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">Full Description</h4>
                                    <p className="text-sm text-zinc-700 leading-relaxed bg-white p-4 rounded-2xl border border-zinc-100 shadow-sm">
                                      {c.description}
                                    </p>
                                  </div>
                                  
                                  <div>
                                    <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">Status History</h4>
                                    <div className="space-y-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200">
                                      {studentComplaintHistory[c.id]?.length === 0 ? (
                                        <p className="text-xs text-zinc-400 pl-6">No history recorded yet.</p>
                                      ) : (
                                        studentComplaintHistory[c.id]?.map((h, idx) => (
                                          <div key={h.id} className="relative pl-6">
                                            <div className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${
                                              idx === 0 ? 'bg-black' : 'bg-zinc-300'
                                            }`} />
                                            <div className="flex flex-col">
                                              <div className="flex items-center gap-2 mb-0.5">
                                                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-900">
                                                  {h.status.replace('-', ' ')}
                                                </span>
                                                <span className="text-[9px] text-zinc-400 font-medium">
                                                  {new Date(h.changed_at).toLocaleString()}
                                                </span>
                                              </div>
                                              <p className="text-[11px] text-zinc-500">
                                                By <span className="font-semibold text-zinc-700">{h.admin_name}</span>
                                              </p>
                                              {h.comment && (
                                                <div className="mt-2 text-[11px] text-zinc-600 bg-white p-2 rounded-lg border border-zinc-100 italic">
                                                  "{h.comment}"
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        ) : (
          /* Admin Dashboard */
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-zinc-100 rounded-xl"><TrendingUp className="w-4 h-4 text-zinc-500" /></div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Total</span>
                </div>
                <p className="text-3xl font-bold">{adminComplaints.length}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-amber-50 rounded-xl"><AlertTriangle className="w-4 h-4 text-amber-500" /></div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Pending</span>
                </div>
                <p className="text-3xl font-bold">{adminComplaints.filter(c => c.status === 'pending').length}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-50 rounded-xl"><Clock className="w-4 h-4 text-blue-500" /></div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Active</span>
                </div>
                <p className="text-3xl font-bold">{adminComplaints.filter(c => c.status === 'in-progress').length}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-emerald-50 rounded-xl"><CheckCircle className="w-4 h-4 text-emerald-500" /></div>
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Resolved</span>
                </div>
                <p className="text-3xl font-bold">{adminComplaints.filter(c => c.status === 'resolved').length}</p>
              </div>
            </div>

            <div className="flex flex-col lg:row-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
              <div className="flex-1 w-full">
                <h2 className="text-2xl font-bold tracking-tight">Admin Oversight</h2>
                <p className="text-zinc-500 text-sm">Manage and track all hostel maintenance requests.</p>
              </div>
              <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input 
                    type="text"
                    placeholder="Search students, rooms..."
                    className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
                    value={adminSearch}
                    onChange={e => setAdminSearch(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl">
                  <Filter className="w-4 h-4 text-zinc-400" />
                  <select 
                    className="bg-transparent text-sm font-medium outline-none"
                    value={filter.status}
                    onChange={e => setFilter({...filter, status: e.target.value})}
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl">
                  <select 
                    className="bg-transparent text-sm font-medium outline-none"
                    value={filter.category}
                    onChange={e => setFilter({...filter, category: e.target.value})}
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-100">
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Student & Location</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Complaint</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Priority</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Status</th>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-zinc-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {adminComplaints
                      .filter(c => filter.status === 'all' || c.status === filter.status)
                      .filter(c => filter.category === 'all' || c.category === filter.category)
                      .filter(c => 
                        c.student_name?.toLowerCase().includes(adminSearch.toLowerCase()) || 
                        c.room_number.includes(adminSearch) || 
                        c.block.toLowerCase().includes(adminSearch.toLowerCase()) ||
                        c.description.toLowerCase().includes(adminSearch.toLowerCase())
                      )
                      .map(c => (
                        <tr key={c.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-zinc-100 rounded-full flex items-center justify-center text-xs font-bold text-zinc-500">
                                {c.student_name?.[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-zinc-900">{c.student_name}</p>
                                <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                                  <span>{c.block}</span>
                                  <span className="w-1 h-1 bg-zinc-200 rounded-full" />
                                  <span>Room {c.room_number}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-zinc-900">{c.category}</p>
                            <p className="text-xs text-zinc-500 line-clamp-1 max-w-xs">{c.description}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                              c.priority === 'high' ? 'text-rose-600 border-rose-100 bg-rose-50' :
                              c.priority === 'medium' ? 'text-amber-600 border-amber-100 bg-amber-50' :
                              'text-zinc-500 border-zinc-100 bg-zinc-50'
                            }`}>
                              {c.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${
                                c.status === 'pending' ? 'bg-amber-400' :
                                c.status === 'in-progress' ? 'bg-blue-400' :
                                c.status === 'resolved' ? 'bg-emerald-400' : 'bg-rose-400'
                              }`} />
                              <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">{c.status.replace('-', ' ')}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <select
                                className="text-xs font-bold uppercase tracking-widest bg-zinc-100 border-none rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-black/5"
                                value={c.status}
                                onChange={e => {
                                  setStatusUpdateData({ id: c.id, status: e.target.value, comment: '' });
                                  setIsStatusModalOpen(true);
                                }}
                              >
                                <option value="pending">Pending</option>
                                <option value="in-progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                                <option value="rejected">Rejected</option>
                              </select>
                              <button
                                onClick={() => fetchHistory(c.id)}
                                className="p-1.5 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-black"
                                title="View History"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* History Modal */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-zinc-400" />
                  <h2 className="text-lg font-bold">Complaint History</h2>
                </div>
                <button 
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                {selectedHistory.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-zinc-500">No history recorded for this complaint.</p>
                  </div>
                ) : (
                  <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-100">
                    {selectedHistory.map((h, idx) => (
                      <div key={h.id} className="relative pl-8">
                        <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center ${
                          idx === 0 ? 'bg-black' : 'bg-zinc-200'
                        }`}>
                          <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        </div>
                        <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                              h.status === 'resolved' ? 'text-emerald-600 border-emerald-100 bg-emerald-50' :
                              h.status === 'rejected' ? 'text-rose-600 border-rose-100 bg-rose-50' :
                              h.status === 'in-progress' ? 'text-blue-600 border-blue-100 bg-blue-50' :
                              'text-amber-600 border-amber-100 bg-amber-50'
                            }`}>
                              {h.status.replace('-', ' ')}
                            </span>
                            <span className="text-[10px] text-zinc-400 font-medium">
                              {new Date(h.changed_at).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-600">
                            Updated by <span className="font-bold text-zinc-900">{h.admin_name}</span>
                          </p>
                          {h.comment && (
                            <div className="mt-2 text-xs text-zinc-500 bg-white p-2 rounded-xl border border-zinc-100 italic">
                              "{h.comment}"
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex justify-end">
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="px-6 py-2 bg-black text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Status Update Modal */}
      <AnimatePresence>
        {isStatusModalOpen && statusUpdateData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-zinc-400" />
                  <h2 className="text-lg font-bold">Update Status</h2>
                </div>
                <button 
                  onClick={() => setIsStatusModalOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">New Status</label>
                  <div className="flex items-center gap-2 p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                    <div className={`w-2 h-2 rounded-full ${
                      statusUpdateData.status === 'pending' ? 'bg-amber-400' :
                      statusUpdateData.status === 'in-progress' ? 'bg-blue-400' :
                      statusUpdateData.status === 'resolved' ? 'bg-emerald-400' : 'bg-rose-400'
                    }`} />
                    <span className="text-sm font-bold uppercase tracking-widest">{statusUpdateData.status.replace('-', ' ')}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Admin Comment (Optional)</label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all resize-none"
                    placeholder="Add a note about this update..."
                    value={statusUpdateData.comment}
                    onChange={e => setStatusUpdateData({...statusUpdateData, comment: e.target.value})}
                  />
                </div>
              </div>
              <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex gap-3">
                <button
                  onClick={() => setIsStatusModalOpen(false)}
                  className="flex-1 py-2 bg-white border border-zinc-200 text-zinc-600 rounded-xl font-semibold hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={updateStatus}
                  className="flex-1 py-2 bg-black text-white rounded-xl font-semibold hover:bg-zinc-800 transition-colors"
                >
                  Confirm Update
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
