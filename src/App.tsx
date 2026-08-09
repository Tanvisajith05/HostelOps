import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  ShieldCheck, 
  User as UserIcon, 
  LogOut, 
  PlusCircle, 
  ListTodo, 
  Filter, 
  Search, 
  Building2, 
  DoorOpen, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  ClipboardList, 
  Users, 
  UserCheck, 
  Wrench, 
  AlertTriangle, 
  X, 
  Globe, 
  Sparkles, 
  RefreshCw, 
  Layers, 
  Lock, 
  CheckCircle, 
  Phone, 
  Mail, 
  BadgeCheck,
  Zap,
  ArrowRight,
  CheckSquare,
  Square,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Complaint, ComplaintCategory, ComplaintHistory, MAINTENANCE_STAFF } from './types';

const CATEGORIES: ComplaintCategory[] = [
  'Electrical', 
  'Plumbing', 
  'Carpentry', 
  'Internet', 
  'Cleaning', 
  'Sanitation', 
  'Other'
];

const BLOCKS = ['Block A', 'Block B', 'Block C', 'Block D', 'Godavari Block', 'Kaveri Block', 'Ganga Block'];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'public' | 'login' | 'register' | 'submit' | 'my_complaints' | 'admin' | 'profile'>('public');
  
  // Public Dashboard Complaints
  const [publicComplaints, setPublicComplaints] = useState<Complaint[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [groupByRoom, setGroupByRoom] = useState(false);

  // Join Modal State for Guest Users
  const [pendingJoinComplaintId, setPendingJoinComplaintId] = useState<number | null>(null);

  // Auth State
  const [authForm, setAuthForm] = useState({
    usn: '',
    full_name: '',
    username: '',
    password: '',
    role: 'student' as 'student' | 'admin',
    email: '',
    phone: ''
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Profile State
  const [profileForm, setProfileForm] = useState({ full_name: '', email: '', phone: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Student New Complaint Submission State
  const [newComplaint, setNewComplaint] = useState({
    category: 'Electrical' as ComplaintCategory,
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    room_number: '',
    block: 'Block A'
  });
  const [submissionState, setSubmissionState] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error';
    message: string;
    complaintId?: number;
  }>({ status: 'idle', message: '' });

  // Student My Complaints State
  const [studentComplaints, setStudentComplaints] = useState<Complaint[]>([]);

  // Admin State
  const [adminComplaints, setAdminComplaints] = useState<Complaint[]>([]);

  // History / Audit Modal
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<ComplaintHistory[]>([]);
  const [historyComplaintId, setHistoryComplaintId] = useState<number | null>(null);

  // Status & Assignment Update Modal
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateTarget, setUpdateTarget] = useState<Complaint | null>(null);
  const [updateStatusVal, setUpdateStatusVal] = useState<string>('pending');
  const [updateStaffVal, setUpdateStaffVal] = useState<string>('Unassigned');
  const [updateCommentVal, setUpdateCommentVal] = useState<string>('');
  const [updating, setUpdating] = useState(false);

  // Bulk Operations State
  const [selectedComplaintIds, setSelectedComplaintIds] = useState<number[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkStatusVal, setBulkStatusVal] = useState<string>('resolved');
  const [bulkStaffVal, setBulkStaffVal] = useState<string>('Unassigned');
  const [bulkCommentVal, setBulkCommentVal] = useState<string>('');
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkSuccessMessage, setBulkSuccessMessage] = useState<string>('');

  // Affected Students List Modal
  const [affectedModalComplaint, setAffectedModalComplaint] = useState<Complaint | null>(null);

  // Forgot / Reset Password Modal State
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetUsn, setResetUsn] = useState('');
  const [resetFullName, setResetFullName] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Load Public & Admin Complaints on Mount, View Switch & Auto-polling
  useEffect(() => {
    fetchPublicComplaints();
    fetchAdminComplaints();

    if (user) {
      if (user.role === 'admin') {
        fetchAdminComplaints();
      } else {
        fetchStudentComplaints();
      }
      setProfileForm({
        full_name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    }

    // Background auto-refresh interval (every 8 seconds) so admin portal stays 100% up-to-date
    const interval = setInterval(() => {
      fetchPublicComplaints();
      fetchAdminComplaints();
    }, 8000);

    return () => clearInterval(interval);
  }, [user]);

  // Refetch when view changes to admin
  useEffect(() => {
    if (view === 'admin') {
      fetchAdminComplaints();
    }
  }, [view]);

  const fetchPublicComplaints = async () => {
    setLoadingPublic(true);
    try {
      const url = user ? `/api/complaints/public?user_id=${user.id}` : '/api/complaints/public';
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setPublicComplaints(data);
      }
    } catch (err) {
      console.error('Failed to fetch public complaints');
    } finally {
      setLoadingPublic(false);
    }
  };

  const fetchStudentComplaints = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/complaints/student/${user.id}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setStudentComplaints(data);
      }
    } catch (err) {
      console.error('Failed to fetch student complaints');
    }
  };

  const fetchAdminComplaints = async () => {
    try {
      const res = await fetch('/api/complaints/admin');
      const data = await res.json();
      if (Array.isArray(data)) {
        setAdminComplaints(data);
      }
    } catch (err) {
      console.error('Failed to fetch admin complaints');
    }
  };

  // Auth Handler
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    setAuthSuccess('');

    const endpoint = view === 'login' ? '/api/login' : '/api/register';
    
    // Frontend Validations for Registration
    if (view === 'register') {
      if (authForm.role === 'student' && (!authForm.usn || authForm.usn.trim().length < 3)) {
        setAuthError('Please enter a valid USN / Student ID (e.g. 1RV21CS001).');
        setAuthLoading(false);
        return;
      }
      if (!authForm.full_name || authForm.full_name.trim().length < 2) {
        setAuthError('Please enter your full name.');
        setAuthLoading(false);
        return;
      }
      if (!authForm.password || authForm.password.trim().length < 4) {
        setAuthError('Password must be at least 4 characters long.');
        setAuthLoading(false);
        return;
      }
    } else {
      if (!authForm.username || !authForm.password) {
        setAuthError('Please enter your USN / Username and Password.');
        setAuthLoading(false);
        return;
      }
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usn: authForm.usn,
          username: authForm.username || authForm.usn,
          full_name: authForm.full_name,
          password: authForm.password,
          role: authForm.role,
          email: authForm.email,
          phone: authForm.phone
        })
      });

      const data = await res.json();

      if (res.ok) {
        setUser(data);
        setAuthSuccess(`Welcome, ${data.full_name || data.username}!`);
        
        // If user was attempting to join a complaint before logging in
        if (pendingJoinComplaintId) {
          const compId = pendingJoinComplaintId;
          setPendingJoinComplaintId(null);
          await joinComplaint(compId, data);
        }

        setTimeout(() => {
          setView(data.role === 'admin' ? 'admin' : 'public');
          setAuthSuccess('');
        }, 600);
      } else {
        setAuthError(data.error || 'Authentication failed. Please check your credentials.');
      }
    } catch (err) {
      setAuthError('Network error occurred. Please verify your connection.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Password Reset Handler
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');
    setResetSuccess('');

    if (!resetUsn || !resetFullName || !resetNewPassword) {
      setResetError('Please enter your USN, Full Name, and New Password.');
      setResetLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usn: resetUsn,
          full_name: resetFullName,
          new_password: resetNewPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        setResetSuccess(data.message || 'Password reset successfully! You can now log in.');
        setTimeout(() => {
          setResetModalOpen(false);
          setResetSuccess('');
          setResetUsn('');
          setResetFullName('');
          setResetNewPassword('');
        }, 2000);
      } else {
        setResetError(data.error || 'Failed to reset password.');
      }
    } catch (err) {
      setResetError('Network error resetting password. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  // Submit Complaint Handler with Full Form State (Idle, Loading, Success, Error)
  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setView('login');
      return;
    }

    // Client-side Validations
    if (!newComplaint.block || !newComplaint.block.trim()) {
      setSubmissionState({ status: 'error', message: 'Please select or enter a Hostel Block.' });
      return;
    }
    if (!newComplaint.room_number || !newComplaint.room_number.trim()) {
      setSubmissionState({ status: 'error', message: 'Please enter a valid Room Number (e.g. 102, 304B).' });
      return;
    }
    if (!newComplaint.description || newComplaint.description.trim().length < 8) {
      setSubmissionState({ status: 'error', message: 'Description must be at least 8 characters explaining the issue clearly.' });
      return;
    }

    setSubmissionState({ status: 'loading', message: 'Saving complaint to database...' });

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: user.id,
          usn: user.usn,
          student_name: user.full_name,
          category: newComplaint.category,
          description: newComplaint.description,
          priority: newComplaint.priority,
          room_number: newComplaint.room_number.trim(),
          block: newComplaint.block.trim()
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSubmissionState({
          status: 'success',
          message: data.message || `Complaint #${data.id} registered and saved in database successfully!`,
          complaintId: data.id
        });

        // Trigger subtle confetti celebration animation
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.65 },
          colors: ['#3b82f6', '#10b981', '#6366f1', '#f59e0b', '#ec4899'],
          disableForReducedMotion: true
        });
        
        // Reset form
        setNewComplaint({
          category: 'Electrical',
          description: '',
          priority: 'medium',
          room_number: '',
          block: 'Block A'
        });

        fetchPublicComplaints();
        fetchStudentComplaints();
        fetchAdminComplaints();
      } else {
        setSubmissionState({
          status: 'error',
          message: data.error || 'Failed to register complaint. Please try again.'
        });
      }
    } catch (err) {
      setSubmissionState({
        status: 'error',
        message: 'Network error: Unable to connect to server. Please try again later.'
      });
    }
  };

  // Join Existing Complaint Action
  const joinComplaint = async (complaintId: number, currentUserOverride?: User) => {
    const activeUser = currentUserOverride || user;
    if (!activeUser) {
      setPendingJoinComplaintId(complaintId);
      setView('login');
      return;
    }

    try {
      const res = await fetch(`/api/complaints/${complaintId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: activeUser.id,
          usn: activeUser.usn,
          full_name: activeUser.full_name
        })
      });

      const data = await res.json();
      if (res.ok) {
        fetchPublicComplaints();
        fetchAdminComplaints();
        if (activeUser.role === 'student') fetchStudentComplaints();
      } else {
        alert(data.error || 'Unable to join complaint.');
      }
    } catch (err) {
      alert('Network error joining complaint.');
    }
  };

  // Admin Update Status & Staff Handler
  const handleAdminUpdate = async () => {
    if (!updateTarget || !user) return;
    setUpdating(true);

    try {
      const res = await fetch(`/api/complaints/${updateTarget.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updateStatusVal,
          assigned_staff: updateStaffVal,
          comment: updateCommentVal,
          admin_id: user.id
        })
      });

      const data = await res.json();
      if (res.ok) {
        setUpdateModalOpen(false);
        setUpdateTarget(null);
        setUpdateCommentVal('');
        fetchPublicComplaints();
        fetchAdminComplaints();
      } else {
        alert(data.error || 'Failed to update status.');
      }
    } catch (err) {
      alert('Network error updating complaint.');
    } finally {
      setUpdating(false);
    }
  };

  // Bulk Selection Handlers
  const toggleSelectComplaint = (id: number) => {
    setSelectedComplaintIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedComplaintIds.length === adminComplaints.length && adminComplaints.length > 0) {
      setSelectedComplaintIds([]);
    } else {
      setSelectedComplaintIds(adminComplaints.map(c => c.id));
    }
  };

  const deselectAll = () => {
    setSelectedComplaintIds([]);
  };

  // Quick Bulk Update: Resolve all selected
  const handleQuickBulkResolve = async () => {
    if (selectedComplaintIds.length === 0 || !user) return;
    if (!confirm(`Are you sure you want to mark ${selectedComplaintIds.length} selected complaint(s) as RESOLVED?`)) {
      return;
    }

    setBulkUpdating(true);
    try {
      const res = await fetch('/api/complaints/bulk-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaint_ids: selectedComplaintIds,
          status: 'resolved',
          admin_id: user.id,
          comment: 'Bulk marked as resolved by admin'
        })
      });

      const data = await res.json();
      if (res.ok) {
        setBulkSuccessMessage(`Successfully resolved ${data.count} complaint(s)!`);
        setTimeout(() => setBulkSuccessMessage(''), 4000);
        setSelectedComplaintIds([]);
        fetchPublicComplaints();
        fetchAdminComplaints();
      } else {
        alert(data.error || 'Failed to bulk resolve complaints.');
      }
    } catch (err) {
      alert('Network error performing bulk resolution.');
    } finally {
      setBulkUpdating(false);
    }
  };

  // Custom Bulk Update Handler (Modal Submit)
  const handleBulkUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedComplaintIds.length === 0 || !user) return;

    setBulkUpdating(true);
    try {
      const res = await fetch('/api/complaints/bulk-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaint_ids: selectedComplaintIds,
          status: bulkStatusVal,
          assigned_staff: bulkStaffVal,
          comment: bulkCommentVal || `Bulk update (${bulkStatusVal}${bulkStaffVal !== 'Unassigned' ? `, Assigned: ${bulkStaffVal}` : ''})`,
          admin_id: user.id
        })
      });

      const data = await res.json();
      if (res.ok) {
        setBulkModalOpen(false);
        setBulkSuccessMessage(`Updated ${data.count} selected complaint(s) successfully.`);
        setTimeout(() => setBulkSuccessMessage(''), 4000);
        setSelectedComplaintIds([]);
        setBulkCommentVal('');
        fetchPublicComplaints();
        fetchAdminComplaints();
      } else {
        alert(data.error || 'Failed to perform bulk update.');
      }
    } catch (err) {
      alert('Network error performing bulk update.');
    } finally {
      setBulkUpdating(false);
    }
  };

  // Fetch History Modal Handler
  const openHistory = async (complaintId: number) => {
    try {
      const res = await fetch(`/api/complaints/${complaintId}/history`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSelectedHistory(data);
        setHistoryComplaintId(complaintId);
        setHistoryModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to fetch history');
    }
  };

  // Profile Update Handler
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileLoading(true);
    setProfileMessage(null);

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm)
      });

      if (res.ok) {
        setUser({ ...user, ...profileForm });
        setProfileMessage({ type: 'success', text: 'Profile details updated successfully!' });
      } else {
        setProfileMessage({ type: 'error', text: 'Failed to update profile.' });
      }
    } catch (err) {
      setProfileMessage({ type: 'error', text: 'Network error updating profile.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setView('public');
    setAuthForm({ usn: '', full_name: '', username: '', password: '', role: 'student', email: '', phone: '' });
  };

  // Filter Logic for Public Board
  const filteredPublicComplaints = publicComplaints.filter(c => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      c.description.toLowerCase().includes(query) ||
      c.category.toLowerCase().includes(query) ||
      c.block.toLowerCase().includes(query) ||
      c.room_number.toLowerCase().includes(query) ||
      c.usn.toLowerCase().includes(query) ||
      c.student_name.toLowerCase().includes(query) ||
      (c.assigned_staff && c.assigned_staff.toLowerCase().includes(query));

    const matchesBlock = blockFilter === 'all' || c.block.toLowerCase() === blockFilter.toLowerCase();
    const matchesCategory = categoryFilter === 'all' || c.category.toLowerCase() === categoryFilter.toLowerCase();
    const matchesStatus = statusFilter === 'all' || c.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesPriority = priorityFilter === 'all' || c.priority.toLowerCase() === priorityFilter.toLowerCase();

    return matchesSearch && matchesBlock && matchesCategory && matchesStatus && matchesPriority;
  });

  // Grouped Clusters Calculation
  const groupedComplaints = React.useMemo<Record<string, Complaint[]>>(() => {
    const groups: Record<string, Complaint[]> = {};
    filteredPublicComplaints.forEach(c => {
      const key = `${c.block} - Room ${c.room_number} (${c.category})`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    });
    return groups;
  }, [filteredPublicComplaints]);

  // Statistics Calculation
  const stats = React.useMemo(() => {
    const total = publicComplaints.length;
    const pending = publicComplaints.filter(c => c.status === 'pending').length;
    const inProgress = publicComplaints.filter(c => c.status === 'in-progress' || c.status === 'under-review').length;
    const resolved = publicComplaints.filter(c => c.status === 'resolved').length;
    return { total, pending, inProgress, resolved };
  }, [publicComplaints]);

  return (
    <div className="min-h-screen bg-[#F5F5F4] font-sans text-zinc-900 selection:bg-black selection:text-white">
      {/* --- MAIN NAVIGATION --- */}
      <nav className="bg-white border-b border-zinc-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            {/* Logo */}
            <button 
              onClick={() => setView('public')}
              className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity"
            >
              <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-white shadow-md">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-zinc-900 block leading-tight">HostelOps</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 block">Smart Complaint Portal</span>
              </div>
            </button>

            {/* Nav Controls */}
            <div className="flex items-center gap-2 sm:gap-3">
              
              {/* Public Stream Tab */}
              <button
                onClick={() => setView('public')}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'public' ? 'bg-black text-white shadow-sm' : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>Public Dashboard</span>
              </button>

              {/* Submit Complaint Button */}
              <button
                onClick={() => {
                  if (!user) {
                    setView('login');
                  } else {
                    setView('submit');
                  }
                  setSubmissionState({ status: 'idle', message: '' });
                }}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'submit' ? 'bg-black text-white shadow-sm' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">File Complaint</span>
                <span className="sm:hidden">File</span>
              </button>

              {/* Logged In Features */}
              {user ? (
                <>
                  {user.role === 'student' && (
                    <button
                      onClick={() => setView('my_complaints')}
                      className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                        view === 'my_complaints' ? 'bg-black text-white shadow-sm' : 'text-zinc-600 hover:bg-zinc-100'
                      }`}
                    >
                      <ListTodo className="w-4 h-4" />
                      <span className="hidden md:inline">My Activity</span>
                    </button>
                  )}

                  {user.role === 'admin' && (
                    <button
                      onClick={() => setView('admin')}
                      className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all ${
                        view === 'admin' ? 'bg-black text-white shadow-sm' : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                      }`}
                    >
                      <Wrench className="w-4 h-4 text-amber-600" />
                      <span>Admin Portal</span>
                    </button>
                  )}

                  <button
                    onClick={() => setView('profile')}
                    className={`px-3 py-1.5 rounded-full flex items-center gap-2 border transition-all ${
                      view === 'profile' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    <UserIcon className="w-4 h-4 text-zinc-400" />
                    <div className="text-left hidden sm:block">
                      <p className="text-xs font-bold leading-none">{user.full_name || user.username}</p>
                      <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-mono mt-0.5">{user.usn}</p>
                    </div>
                  </button>

                  <button
                    onClick={logout}
                    title="Sign Out"
                    className="p-2 hover:bg-red-50 text-zinc-400 hover:text-red-600 rounded-xl transition-colors ml-1"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setView('login');
                    setAuthError('');
                  }}
                  className="px-4 py-2 bg-black text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-zinc-800 transition-colors shadow-sm flex items-center gap-1.5"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>Student Login</span>
                </button>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* --- CONTENT CONTAINER --- */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* --- VIEW 1: PUBLIC COMPLAINT DASHBOARD --- */}
        {view === 'public' && (
          <div className="space-y-8">
            
            {/* Hero / Overview Banner */}
            <div className="bg-gradient-to-br from-zinc-900 via-zinc-800 to-black rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 skew-x-12 transform translate-x-12 pointer-events-none" />
              <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-amber-300 mb-4 border border-white/10">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Transparent Hostel Maintenance System</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                  Live Public Complaint Stream
                </h1>
                <p className="text-zinc-300 text-sm sm:text-base mt-2 leading-relaxed">
                  View reported maintenance issues across all hostel blocks in real time. Avoid duplicate reports by joining existing issues reported by fellow students.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      if (!user) setView('login');
                      else setView('submit');
                    }}
                    className="px-5 py-2.5 bg-white text-black font-bold text-sm rounded-xl hover:bg-zinc-100 transition-colors shadow-md flex items-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Report New Issue</span>
                  </button>
                  <button
                    onClick={fetchPublicComplaints}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-xl transition-colors backdrop-blur-md flex items-center gap-2"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingPublic ? 'animate-spin' : ''}`} />
                    <span>Refresh Stream</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Statistics Counters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-900 font-bold">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Total Reported</p>
                  <p className="text-2xl font-black text-zinc-900">{stats.total}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 font-bold">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Pending / Review</p>
                  <p className="text-2xl font-black text-amber-900">{stats.pending}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold">
                  <Wrench className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">In Progress</p>
                  <p className="text-2xl font-black text-blue-900">{stats.inProgress}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Resolved</p>
                  <p className="text-2xl font-black text-emerald-900">{stats.resolved}</p>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white p-5 rounded-3xl border border-zinc-200 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
                
                {/* Search Box */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Search by Block, Room #, Category, USN, or Staff name..."
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-3 text-zinc-400 hover:text-black text-xs font-bold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* View Mode Toggle */}
                <button
                  onClick={() => setGroupByRoom(!groupByRoom)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border ${
                    groupByRoom ? 'bg-black text-white border-black' : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>{groupByRoom ? 'Grouped Room Clusters' : 'Individual Cards'}</span>
                </button>
              </div>

              {/* Filter Selectors */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-zinc-100">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Hostel Block</label>
                  <select
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-black"
                    value={blockFilter}
                    onChange={e => setBlockFilter(e.target.value)}
                  >
                    <option value="all">All Blocks</option>
                    {BLOCKS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Category</label>
                  <select
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-black"
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Status</label>
                  <select
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-black"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="under-review">Under Review</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Priority</label>
                  <select
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-black"
                    value={priorityFilter}
                    onChange={e => setPriorityFilter(e.target.value)}
                  >
                    <option value="all">All Priorities</option>
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Complaint List Display */}
            {loadingPublic ? (
              <div className="p-16 bg-white rounded-3xl border border-zinc-200 text-center">
                <RefreshCw className="w-8 h-8 text-zinc-400 animate-spin mx-auto mb-3" />
                <p className="text-zinc-500 font-semibold text-sm">Loading complaints data...</p>
              </div>
            ) : filteredPublicComplaints.length === 0 ? (
              <div className="p-16 bg-white rounded-3xl border border-zinc-200 text-center space-y-3">
                <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 mx-auto">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-zinc-900">No Complaints Match Filters</h3>
                <p className="text-zinc-500 text-sm max-w-md mx-auto">
                  There are no reported complaints matching your current search criteria or filter options.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setBlockFilter('all');
                    setCategoryFilter('all');
                    setStatusFilter('all');
                    setPriorityFilter('all');
                  }}
                  className="px-4 py-2 bg-black text-white text-xs font-bold rounded-xl hover:bg-zinc-800 transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : groupByRoom ? (
              /* Grouped Clusters View */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(Object.entries(groupedComplaints) as [string, Complaint[]][]).map(([groupTitle, items]) => {
                  const first = items[0];
                  const totalStudents = items.reduce((sum, item) => sum + item.joined_count, 0);

                  return (
                    <motion.div
                      key={groupTitle}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-6 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2.5 py-0.5 bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-md">
                              {first.block}
                            </span>
                            <span className="px-2 py-0.5 bg-zinc-200 text-zinc-800 text-[10px] font-bold rounded-md">
                              Room {first.room_number}
                            </span>
                          </div>
                          <h3 className="font-extrabold text-lg text-zinc-900">{first.category} Issues</h3>
                        </div>

                        <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-full font-bold text-xs">
                          <Users className="w-3.5 h-3.5 text-amber-600" />
                          <span>{totalStudents} Affected</span>
                        </div>
                      </div>

                      <div className="p-6 space-y-4 flex-1">
                        {items.map(item => (
                          <div key={item.id} className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/60 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-mono text-zinc-400 font-bold">#{item.id} • {new Date(item.created_at).toLocaleDateString()}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                                item.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                                item.status === 'under-review' ? 'bg-purple-100 text-purple-800' :
                                item.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                                item.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' :
                                'bg-rose-100 text-rose-800'
                              }`}>
                                {item.status.replace('-', ' ')}
                              </span>
                            </div>

                            <p className="text-xs text-zinc-700 line-clamp-2 leading-relaxed">{item.description}</p>

                            <div className="flex items-center justify-between pt-2 border-t border-zinc-200/40 text-[11px]">
                              <span className="text-zinc-500 font-medium">By: <strong className="text-zinc-800">{item.student_name}</strong> ({item.usn})</span>
                              
                              <button
                                onClick={() => joinComplaint(item.id)}
                                disabled={item.is_joined_by_user}
                                className={`px-2.5 py-1 rounded-lg font-bold text-[10px] transition-all flex items-center gap-1 ${
                                  item.is_joined_by_user
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-black text-white hover:bg-zinc-800'
                                }`}
                              >
                                {item.is_joined_by_user ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    <span>Joined ({item.joined_count})</span>
                                  </>
                                ) : (
                                  <>
                                    <Users className="w-3 h-3" />
                                    <span>Join (+1)</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              /* Individual Cards View */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPublicComplaints.map(c => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
                  >
                    <div className="p-6 border-b border-zinc-100 space-y-3">
                      
                      {/* Top Badges */}
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${
                            c.status === 'pending' ? 'bg-amber-400' :
                            c.status === 'under-review' ? 'bg-purple-400' :
                            c.status === 'in-progress' ? 'bg-blue-400' :
                            c.status === 'resolved' ? 'bg-emerald-400' : 'bg-rose-400'
                          }`} />
                          <span className="font-extrabold text-xs tracking-wider uppercase text-zinc-900">{c.category}</span>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                          c.priority === 'high' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          c.priority === 'medium' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          'bg-zinc-50 text-zinc-600 border-zinc-200'
                        }`}>
                          {c.priority} priority
                        </span>
                      </div>

                      {/* Location & Title */}
                      <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
                        <span className="flex items-center gap-1 bg-zinc-100 px-2 py-0.5 rounded-md text-zinc-800">
                          <Building2 className="w-3 h-3" />
                          {c.block}
                        </span>
                        <span className="flex items-center gap-1 bg-zinc-100 px-2 py-0.5 rounded-md text-zinc-800">
                          <DoorOpen className="w-3 h-3" />
                          Room {c.room_number}
                        </span>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-zinc-700 font-medium leading-relaxed bg-zinc-50 p-3.5 rounded-2xl border border-zinc-100/80">
                        {c.description}
                      </p>

                      {/* Staff Assignment if assigned */}
                      {c.assigned_staff && c.assigned_staff !== 'Unassigned' && (
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50/60 p-2.5 rounded-xl border border-blue-100">
                          <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate">Assigned: {c.assigned_staff}</span>
                        </div>
                      )}
                    </div>

                    {/* Footer / Join Actions */}
                    <div className="p-6 bg-zinc-50/80 border-t border-zinc-100 space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-zinc-900">{c.student_name}</p>
                          <p className="text-[10px] font-mono text-zinc-400">{c.usn}</p>
                        </div>
                        <span className="text-[10px] font-medium text-zinc-400">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>

                      <div className="pt-2 border-t border-zinc-200/50 flex items-center justify-between">
                        
                        {/* Affected Count */}
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-700">
                          <Users className="w-4 h-4 text-amber-500" />
                          <span>{c.joined_count} Student{c.joined_count > 1 ? 's' : ''} Affected</span>
                        </div>

                        {/* Join Button */}
                        <button
                          onClick={() => joinComplaint(c.id)}
                          disabled={c.is_joined_by_user}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 ${
                            c.is_joined_by_user
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-black text-white hover:bg-zinc-800 shadow-sm'
                          }`}
                        >
                          {c.is_joined_by_user ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Joined</span>
                            </>
                          ) : (
                            <>
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>Join (+1)</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Audit History Trigger */}
                      <button
                        onClick={() => openHistory(c.id)}
                        className="w-full text-center text-[11px] font-bold text-zinc-400 hover:text-black pt-1 transition-colors flex items-center justify-center gap-1"
                      >
                        <Clock className="w-3 h-3" />
                        <span>View Status Audit Log</span>
                      </button>

                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- VIEW 2 & 3: AUTHENTICATION (LOGIN & REGISTER WITH MANDATORY USN) --- */}
        {(view === 'login' || view === 'register') && (
          <div className="max-w-md mx-auto py-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl shadow-xl border border-zinc-200 overflow-hidden"
            >
              {/* Header */}
              <div className="p-8 border-b border-zinc-100 bg-zinc-50/50 text-center">
                <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-extrabold text-zinc-900">
                  {view === 'login' ? 'Student & Admin Sign In' : 'Create Student Account'}
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  {view === 'login' ? 'Enter your credentials to manage complaints' : 'Unique USN identification required for registration'}
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleAuth} className="p-8 space-y-4">
                
                {/* Role Switcher in Register Mode */}
                {view === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Account Role</label>
                    <select
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                      value={authForm.role}
                      onChange={e => setAuthForm({ ...authForm, role: e.target.value as 'student' | 'admin' })}
                    >
                      <option value="student">Student (Requires USN)</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                )}

                {/* USN Field for Registration */}
                {view === 'register' && authForm.role === 'student' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      University Seat Number (USN) / Student ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono uppercase focus:ring-2 focus:ring-black outline-none transition-all"
                      placeholder="e.g. 1RV21CS001"
                      value={authForm.usn}
                      onChange={e => setAuthForm({ ...authForm, usn: e.target.value.toUpperCase() })}
                    />
                    <p className="text-[10px] text-zinc-400 mt-1">Mandatory unique identifier. Multiple students with the same name can register with different USNs.</p>
                  </div>
                )}

                {/* Full Name in Register */}
                {view === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all"
                      placeholder="e.g. Rahul Sharma"
                      value={authForm.full_name}
                      onChange={e => setAuthForm({ ...authForm, full_name: e.target.value })}
                    />
                  </div>
                )}

                {/* Username / USN in Login */}
                {view === 'login' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      USN or Username <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-black outline-none transition-all"
                      placeholder="e.g. 1RV21CS001 or admin"
                      value={authForm.username}
                      onChange={e => setAuthForm({ ...authForm, username: e.target.value, usn: e.target.value })}
                    />
                  </div>
                )}

                {/* Password */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Password <span className="text-red-500">*</span>
                    </label>
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetUsn(authForm.usn || authForm.username || '');
                          setResetFullName('');
                          setResetNewPassword('');
                          setResetError('');
                          setResetSuccess('');
                          setResetModalOpen(true);
                        }}
                        className="text-xs font-bold text-amber-600 hover:text-amber-800 transition-colors"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all"
                    placeholder="••••••••"
                    value={authForm.password}
                    onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                  />
                </div>

                {/* Optional Email/Phone in Register */}
                {view === 'register' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                        placeholder="student@univ.edu"
                        value={authForm.email}
                        onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Phone (Optional)</label>
                      <input
                        type="tel"
                        className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                        placeholder="9123456789"
                        value={authForm.phone}
                        onChange={e => setAuthForm({ ...authForm, phone: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* Error Banner */}
                {authError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                {/* Success Banner */}
                {authSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{authSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-black text-white rounded-xl font-bold text-sm hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                >
                  {authLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>{view === 'login' ? 'Sign In' : 'Complete Registration'}</span>
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setView(view === 'login' ? 'register' : 'login');
                      setAuthError('');
                    }}
                    className="text-xs font-semibold text-zinc-500 hover:text-black transition-colors"
                  >
                    {view === 'login' ? "Don't have an account? Register with USN" : "Already registered? Login to your account"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* --- VIEW 4: COMPLAINT SUBMISSION FORM (STUDENT) --- */}
        {view === 'submit' && (
          <div className="max-w-2xl mx-auto py-4">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-hidden"
            >
              {/* Header */}
              <div className="p-8 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider mb-1">
                    <PlusCircle className="w-4 h-4" />
                    <span>Hostel Issue Reporting</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-zinc-900">File a Maintenance Complaint</h2>
                </div>
                <button
                  onClick={() => setView('public')}
                  className="p-2 text-zinc-400 hover:text-black rounded-full hover:bg-zinc-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmitComplaint} className="p-8 space-y-6">

                {/* State Banner Feedback */}
                {submissionState.status === 'success' && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 space-y-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Saved Successfully!</span>
                    </div>
                    <p className="text-xs">{submissionState.message}</p>
                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setView('public')}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors"
                      >
                        View on Public Stream
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubmissionState({ status: 'idle', message: '' })}
                        className="px-3 py-1.5 bg-white text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors"
                      >
                        Submit Another
                      </button>
                    </div>
                  </div>
                )}

                {submissionState.status === 'error' && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 space-y-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      <AlertTriangle className="w-5 h-5 text-rose-600" />
                      <span>Submission Error</span>
                    </div>
                    <p className="text-xs leading-relaxed">{submissionState.message}</p>
                  </div>
                )}

                {/* Location Input Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Hostel Block <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                      value={newComplaint.block}
                      onChange={e => setNewComplaint({ ...newComplaint, block: e.target.value })}
                    >
                      {BLOCKS.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Room Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                      placeholder="e.g. 102, 304B"
                      value={newComplaint.room_number}
                      onChange={e => setNewComplaint({ ...newComplaint, room_number: e.target.value })}
                    />
                  </div>
                </div>

                {/* Category & Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Issue Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                      value={newComplaint.category}
                      onChange={e => setNewComplaint({ ...newComplaint, category: e.target.value as ComplaintCategory })}
                    >
                      {CATEGORIES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Priority Level
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                      value={newComplaint.priority}
                      onChange={e => setNewComplaint({ ...newComplaint, priority: e.target.value as 'low' | 'medium' | 'high' })}
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High (Urgent Repair)</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Issue Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none resize-none"
                    placeholder="Describe the issue clearly (e.g. Water leaking from ceiling, Wi-Fi router red light blinking)..."
                    value={newComplaint.description}
                    onChange={e => setNewComplaint({ ...newComplaint, description: e.target.value })}
                  />
                  <p className="text-[10px] text-zinc-400 mt-1">Minimum 8 characters. Please verify details before submitting.</p>
                </div>

                {/* Submit Controls */}
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setView('public')}
                    className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold text-sm rounded-xl hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submissionState.status === 'loading'}
                    className="flex-1 py-3 bg-black text-white font-bold text-sm rounded-xl hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                  >
                    {submissionState.status === 'loading' ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Saving to Database...</span>
                      </>
                    ) : (
                      <span>Submit Complaint</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* --- VIEW 5: STUDENT MY COMPLAINTS --- */}
        {view === 'my_complaints' && user && (
          <div className="space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-zinc-200 shadow-sm flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-extrabold text-zinc-900">My Complaints & Subscriptions</h2>
                <p className="text-xs text-zinc-500 mt-1">Track issues created or joined by {user.full_name} ({user.usn})</p>
              </div>
              <button
                onClick={() => setView('submit')}
                className="px-4 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>New Complaint</span>
              </button>
            </div>

            {studentComplaints.length === 0 ? (
              <div className="p-16 bg-white rounded-3xl border border-zinc-200 text-center space-y-3">
                <ListTodo className="w-10 h-10 text-zinc-300 mx-auto" />
                <p className="text-zinc-500 font-semibold text-sm">You have not submitted or joined any complaints yet.</p>
                <button
                  onClick={() => setView('public')}
                  className="px-4 py-2 bg-black text-white text-xs font-bold rounded-xl"
                >
                  Browse Public Board
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {studentComplaints.map(c => (
                  <div key={c.id} className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold uppercase text-zinc-400 font-mono">#{c.id}</span>
                          <span className="font-extrabold text-sm text-zinc-900">{c.category}</span>
                        </div>
                        <p className="text-xs text-zinc-500 font-semibold">{c.block} • Room {c.room_number}</p>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                        c.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                        c.status === 'under-review' ? 'bg-purple-100 text-purple-800' :
                        c.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                        c.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {c.status.replace('-', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-700 bg-zinc-50 p-3 rounded-xl border border-zinc-100">{c.description}</p>

                    <div className="flex justify-between items-center pt-2 text-xs border-t border-zinc-100">
                      <span className="text-zinc-400 font-medium">👥 {c.joined_count} Student{c.joined_count > 1 ? 's' : ''} Affected</span>
                      <button
                        onClick={() => openHistory(c.id)}
                        className="text-black font-bold hover:underline flex items-center gap-1 text-[11px]"
                      >
                        <Clock className="w-3 h-3" />
                        <span>Audit Log</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- VIEW 6: ADMIN DASHBOARD PORTAL --- */}
        {view === 'admin' && user?.role === 'admin' && (
          <div className="space-y-8">
            
            {/* Admin Header */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-zinc-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Hostel Maintenance Control Panel</span>
                </div>
                <h1 className="text-2xl font-extrabold text-zinc-900">Administrator Management Dashboard</h1>
                <p className="text-xs text-zinc-500 mt-0.5">Assign staff, update resolution status, and oversee student complaint feeds</p>
              </div>

              <button
                onClick={fetchAdminComplaints}
                className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Realtime Stream</span>
              </button>
            </div>

            {/* Complaints Management Table */}
            <div className="bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h3 className="font-extrabold text-base text-zinc-900">Active Complaints Master Feed</h3>
                  <p className="text-xs text-zinc-400">Select complaints using checkboxes for bulk actions</p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedComplaintIds.length > 0 && (
                    <button
                      onClick={deselectAll}
                      className="px-3 py-1 bg-zinc-100 hover:bg-zinc-200 rounded-full text-xs font-bold text-zinc-600 transition-colors"
                    >
                      Clear ({selectedComplaintIds.length})
                    </button>
                  )}
                  <span className="px-3 py-1 bg-zinc-100 rounded-full text-xs font-bold text-zinc-600">
                    {adminComplaints.length} Total Records
                  </span>
                </div>
              </div>

              {/* Bulk Action Bar Banner */}
              {selectedComplaintIds.length > 0 && (
                <div className="p-4 bg-zinc-900 text-white flex flex-wrap justify-between items-center gap-3 border-b border-zinc-800">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                    <span>{selectedComplaintIds.length} Complaint{selectedComplaintIds.length > 1 ? 's' : ''} Selected</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <button
                      onClick={handleQuickBulkResolve}
                      disabled={bulkUpdating}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark as Resolved</span>
                    </button>

                    <button
                      onClick={() => {
                        setBulkStatusVal('resolved');
                        setBulkStaffVal('Unassigned');
                        setBulkCommentVal('');
                        setBulkModalOpen(true);
                      }}
                      disabled={bulkUpdating}
                      className="px-3 py-1.5 bg-white text-zinc-900 hover:bg-zinc-100 font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <Wrench className="w-3.5 h-3.5 text-zinc-700" />
                      <span>Bulk Assign Staff & Status...</span>
                    </button>

                    <button
                      onClick={deselectAll}
                      className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl transition-colors"
                    >
                      Deselect
                    </button>
                  </div>
                </div>
              )}

              {/* Success Notification */}
              {bulkSuccessMessage && (
                <div className="p-4 bg-emerald-50 border-b border-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{bulkSuccessMessage}</span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/50 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                      <th className="p-4 w-10 text-center">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-black rounded cursor-pointer"
                          checked={selectedComplaintIds.length === adminComplaints.length && adminComplaints.length > 0}
                          onChange={toggleSelectAll}
                          title="Select all complaints"
                        />
                      </th>
                      <th className="p-4">ID & Date</th>
                      <th className="p-4">Student & USN</th>
                      <th className="p-4">Location & Category</th>
                      <th className="p-4">Description</th>
                      <th className="p-4">Priority</th>
                      <th className="p-4">Assigned Staff</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {adminComplaints.map(c => {
                      const isSelected = selectedComplaintIds.includes(c.id);
                      return (
                        <tr 
                          key={c.id} 
                          className={`transition-colors ${isSelected ? 'bg-amber-50/60' : 'hover:bg-zinc-50/80'}`}
                        >
                          <td className="p-4 text-center">
                            <input
                              type="checkbox"
                              className="w-4 h-4 accent-black rounded cursor-pointer"
                              checked={isSelected}
                              onChange={() => toggleSelectComplaint(c.id)}
                            />
                          </td>

                          <td className="p-4 font-mono font-bold text-zinc-500">
                            #{c.id}
                            <p className="text-[10px] font-sans text-zinc-400 font-normal">{new Date(c.created_at).toLocaleDateString()}</p>
                          </td>

                          <td className="p-4">
                            <p className="font-bold text-zinc-900">{c.student_name}</p>
                            <p className="font-mono text-[10px] text-zinc-400">{c.usn}</p>
                            <button
                              type="button"
                              onClick={() => setAffectedModalComplaint(c)}
                              className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-2.5 py-1 rounded-full mt-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-2xs"
                              title="Click to view full list of students affected by this issue"
                            >
                              <Users className="w-3.5 h-3.5 text-amber-600" />
                              <span>{c.joined_count} Affected</span>
                            </button>
                          </td>

                          <td className="p-4">
                            <span className="font-bold text-zinc-800">{c.block}</span>
                            <p className="text-[11px] text-zinc-500">Room {c.room_number}</p>
                            <span className="inline-block mt-1 px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded text-[10px] font-bold">
                              {c.category}
                            </span>
                          </td>

                          <td className="p-4 max-w-xs">
                            <p className="text-zinc-700 line-clamp-2 leading-relaxed">{c.description}</p>
                          </td>

                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              c.priority === 'high' ? 'bg-rose-100 text-rose-800' :
                              c.priority === 'medium' ? 'bg-amber-100 text-amber-800' :
                              'bg-zinc-100 text-zinc-700'
                            }`}>
                              {c.priority}
                            </span>
                          </td>

                          <td className="p-4 font-semibold">
                            <span className={c.assigned_staff === 'Unassigned' ? 'text-zinc-400 italic' : 'text-blue-700 font-bold'}>
                              {c.assigned_staff || 'Unassigned'}
                            </span>
                          </td>

                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                              c.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                              c.status === 'under-review' ? 'bg-purple-100 text-purple-800' :
                              c.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                              c.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {c.status.replace('-', ' ')}
                            </span>
                          </td>

                          <td className="p-4 text-right">
                            <button
                              onClick={() => {
                                setUpdateTarget(c);
                                setUpdateStatusVal(c.status);
                                setUpdateStaffVal(c.assigned_staff || 'Unassigned');
                                setUpdateCommentVal('');
                                setUpdateModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 transition-colors shadow-sm"
                            >
                              Manage / Update
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW 7: PROFILE VIEW --- */}
        {view === 'profile' && user && (
          <div className="max-w-xl mx-auto py-4">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-4">
                <div className="w-14 h-14 bg-black text-white rounded-2xl flex items-center justify-center font-bold text-xl">
                  {user.full_name ? user.full_name.charAt(0) : 'U'}
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-zinc-900">{user.full_name}</h2>
                  <p className="text-xs font-mono font-bold text-zinc-400">USN: {user.usn} • Role: {user.role.toUpperCase()}</p>
                </div>
              </div>

              <form onSubmit={handleProfileUpdate} className="p-8 space-y-4">
                
                {profileMessage && (
                  <div className={`p-3.5 rounded-xl text-xs font-bold ${
                    profileMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}>
                    {profileMessage.text}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-black outline-none"
                    value={profileForm.full_name}
                    onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Email Address</label>
                  <input
                    type="email"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none"
                    value={profileForm.email}
                    onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none"
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="w-full py-3 bg-black text-white font-bold text-sm rounded-xl hover:bg-zinc-800 transition-colors shadow-md"
                  >
                    {profileLoading ? 'Saving Profile...' : 'Save Profile Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

      </main>

      {/* --- MODAL 1: STATUS & STAFF UPDATE MODAL (ADMIN) --- */}
      <AnimatePresence>
        {updateModalOpen && updateTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-zinc-200"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                <div>
                  <h3 className="font-extrabold text-lg text-zinc-900">Manage Complaint #{updateTarget.id}</h3>
                  <p className="text-xs text-zinc-500">{updateTarget.block} • Room {updateTarget.room_number} ({updateTarget.category})</p>
                </div>
                <button
                  onClick={() => setUpdateModalOpen(false)}
                  className="p-2 text-zinc-400 hover:text-black rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                
                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Update Status</label>
                  <select
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-black outline-none"
                    value={updateStatusVal}
                    onChange={e => setUpdateStatusVal(e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="under-review">Under Review</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* Staff Assignment */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Assign Maintenance Staff</label>
                  <select
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-black outline-none"
                    value={updateStaffVal}
                    onChange={e => setUpdateStaffVal(e.target.value)}
                  >
                    {MAINTENANCE_STAFF.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Comment / Note */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Admin Audit Comment (Optional)</label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-black outline-none resize-none"
                    placeholder="E.g. Plumber inspected the line and replaced flush valve..."
                    value={updateCommentVal}
                    onChange={e => setUpdateCommentVal(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex gap-3">
                <button
                  onClick={() => setUpdateModalOpen(false)}
                  className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold text-xs rounded-xl hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAdminUpdate}
                  disabled={updating}
                  className="flex-1 py-3 bg-black text-white font-bold text-xs rounded-xl hover:bg-zinc-800 transition-colors shadow-md flex items-center justify-center gap-2"
                >
                  {updating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Changes</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL 2: HISTORY / AUDIT LOG MODAL --- */}
      <AnimatePresence>
        {historyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-zinc-200"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-zinc-500" />
                  <h3 className="font-extrabold text-lg text-zinc-900">Audit History Log #{historyComplaintId}</h3>
                </div>
                <button
                  onClick={() => setHistoryModalOpen(false)}
                  className="p-2 text-zinc-400 hover:text-black rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 max-h-96 overflow-y-auto space-y-4">
                {selectedHistory.length === 0 ? (
                  <p className="text-center text-xs text-zinc-400 py-6">No historical records found.</p>
                ) : (
                  selectedHistory.map(h => (
                    <div key={h.id} className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/60 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-zinc-900 uppercase tracking-wide">{h.status.replace('-', ' ')}</span>
                        <span className="text-[10px] text-zinc-400 font-mono">{new Date(h.changed_at).toLocaleString()}</span>
                      </div>

                      {h.assigned_staff && h.assigned_staff !== 'Unassigned' && (
                        <p className="text-xs text-blue-700 font-semibold">Staff: {h.assigned_staff}</p>
                      )}

                      {h.comment && (
                        <p className="text-xs text-zinc-600 bg-white p-2.5 rounded-xl border border-zinc-100 italic">
                          "{h.comment}"
                        </p>
                      )}

                      <p className="text-[10px] text-zinc-400 pt-1">Logged by: <strong className="text-zinc-700">{h.admin_name}</strong></p>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-zinc-50 border-t border-zinc-100 text-right">
                <button
                  onClick={() => setHistoryModalOpen(false)}
                  className="px-5 py-2 bg-black text-white text-xs font-bold rounded-xl"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL 3: BULK UPDATE MODAL (ADMIN) --- */}
      <AnimatePresence>
        {bulkModalOpen && selectedComplaintIds.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-zinc-200"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                <div>
                  <h3 className="font-extrabold text-lg text-zinc-900">Bulk Update ({selectedComplaintIds.length} Selected)</h3>
                  <p className="text-xs text-zinc-500">Update status and maintenance assignment for selected complaints</p>
                </div>
                <button
                  onClick={() => setBulkModalOpen(false)}
                  className="p-2 text-zinc-400 hover:text-black rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleBulkUpdateSubmit} className="p-6 space-y-4">
                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Update Status</label>
                  <select
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-black outline-none"
                    value={bulkStatusVal}
                    onChange={e => setBulkStatusVal(e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="under-review">Under Review</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* Staff Assignment */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Assign Maintenance Staff</label>
                  <select
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-black outline-none"
                    value={bulkStaffVal}
                    onChange={e => setBulkStaffVal(e.target.value)}
                  >
                    {MAINTENANCE_STAFF.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Comment / Note */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Admin Audit Comment (Optional)</label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:ring-2 focus:ring-black outline-none resize-none"
                    placeholder="E.g. Assigned electrician to fix all Block A power outlet complaints..."
                    value={bulkCommentVal}
                    onChange={e => setBulkCommentVal(e.target.value)}
                  />
                </div>

                {/* Action Controls */}
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setBulkModalOpen(false)}
                    className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold text-sm rounded-xl hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={bulkUpdating}
                    className="flex-1 py-3 bg-black text-white font-bold text-sm rounded-xl hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                  >
                    {bulkUpdating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Updating {selectedComplaintIds.length} Items...</span>
                      </>
                    ) : (
                      <span>Apply Bulk Changes</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL 4: AFFECTED STUDENTS LIST MODAL (ADMIN) --- */}
      <AnimatePresence>
        {affectedModalComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-zinc-200"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px] font-extrabold uppercase">
                      {affectedModalComplaint.category}
                    </span>
                    <span className="font-mono text-xs font-bold text-zinc-400">
                      Complaint #{affectedModalComplaint.id}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-lg text-zinc-900 mt-1">
                    {affectedModalComplaint.block} • Room {affectedModalComplaint.room_number}
                  </h3>
                </div>
                <button
                  onClick={() => setAffectedModalComplaint(null)}
                  className="p-2 text-zinc-400 hover:text-black rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-500 text-white rounded-xl flex items-center justify-center font-bold shrink-0 shadow-sm">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-extrabold text-sm text-amber-900">
                      {affectedModalComplaint.joined_count} Student{affectedModalComplaint.joined_count > 1 ? 's' : ''} Affected
                    </p>
                    <p className="text-xs text-amber-700 leading-snug">
                      List of all students who reported or joined this complaint.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-400">
                    Affected Student Records
                  </h4>

                  {/* Primary Creator */}
                  <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-2xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-sm text-zinc-900">{affectedModalComplaint.student_name}</p>
                        <span className="px-2 py-0.5 bg-black text-white text-[9px] font-extrabold uppercase rounded-full">
                          Primary Creator
                        </span>
                      </div>
                      <p className="text-xs font-mono text-zinc-500 mt-0.5">USN: {affectedModalComplaint.usn}</p>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-semibold">
                      {new Date(affectedModalComplaint.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Joined Students */}
                  {affectedModalComplaint.joined_students && affectedModalComplaint.joined_students.length > 0 ? (
                    affectedModalComplaint.joined_students.map((js, idx) => (
                      <div key={idx} className="p-3.5 bg-white border border-zinc-200 rounded-2xl flex items-center justify-between hover:bg-zinc-50 transition-colors">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-extrabold text-sm text-zinc-900">{js.full_name}</p>
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-extrabold uppercase rounded-full">
                              Voted / Joined
                            </span>
                          </div>
                          <p className="text-xs font-mono text-zinc-500 mt-0.5">USN: {js.usn}</p>
                        </div>
                        <span className="text-[10px] text-zinc-400 font-semibold">
                          {js.joined_at ? new Date(js.joined_at).toLocaleDateString() : 'Joined'}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-zinc-400 italic p-3 text-center bg-zinc-50 rounded-xl">
                      No other students have voted or joined this complaint yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 bg-zinc-50 border-t border-zinc-100 text-right">
                <button
                  onClick={() => setAffectedModalComplaint(null)}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL 5: FORGOT / RESET PASSWORD MODAL --- */}
      <AnimatePresence>
        {resetModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-zinc-200"
            >
              <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                <div>
                  <h3 className="font-extrabold text-lg text-zinc-900">Reset Account Password</h3>
                  <p className="text-xs text-zinc-500">Verify your USN & Full Name to update your password</p>
                </div>
                <button
                  onClick={() => {
                    setResetModalOpen(false);
                    setResetError('');
                    setResetSuccess('');
                  }}
                  className="p-2 text-zinc-400 hover:text-black rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleResetPassword} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    Registered USN / Student ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono uppercase focus:ring-2 focus:ring-black outline-none"
                    placeholder="e.g. 1RV21CS001"
                    value={resetUsn}
                    onChange={e => setResetUsn(e.target.value.toUpperCase())}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    Registered Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none"
                    placeholder="e.g. Rahul Sharma"
                    value={resetFullName}
                    onChange={e => setResetFullName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    New Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none"
                    placeholder="Enter new password (min 4 characters)"
                    value={resetNewPassword}
                    onChange={e => setResetNewPassword(e.target.value)}
                  />
                </div>

                {resetError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                {resetSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{resetSuccess}</span>
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setResetModalOpen(false);
                      setResetError('');
                      setResetSuccess('');
                    }}
                    className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-700 font-bold text-xs rounded-xl hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="flex-1 py-3 bg-black text-white font-bold text-xs rounded-xl hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                  >
                    {resetLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Set New Password</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
