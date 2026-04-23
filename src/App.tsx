/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  Clock, 
  LogOut, 
  LogIn, 
  Calendar, 
  History as HistoryIcon, 
  Briefcase,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  User
} from 'lucide-react';
import { motion } from 'motion/react';
import { AttendanceRecord } from './types';

const STORAGE_KEY = 'logmagang_records';
const CONFIG_KEY = 'logmagang_config';

const DEFAULT_STUDENTS = [
  "Budi Santoso",
  "Siti Aminah", 
  "Ahmad Fauzi",
  "Larasati Putri",
  "Rizky Ramadhan"
];

const DEFAULT_PLACEMENTS = [
  "Divisi Teknologi Informasi",
  "Divisi Pemasaran & Konten",
  "Divisi Sumber Daya Manusia",
  "Divisi Keuangan",
  "Divisi Operasional"
];

export default function App() {
  const [view, setView] = useState<'landing' | 'dashboard' | 'recap' | 'settings'>('landing');
  const [isGuruAuthenticated, setIsGuruAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [targetGuruView, setTargetGuruView] = useState<'recap' | 'settings'>('recap');
  
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [currentRecord, setCurrentRecord] = useState<AttendanceRecord | null>(null);
  const [activeLog, setActiveLog] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Dynamic lists
  const [students, setStudents] = useState<string[]>(DEFAULT_STUDENTS);
  const [placements, setPlacements] = useState<string[]>(DEFAULT_PLACEMENTS);
  
  // Selection states
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedPlacement, setSelectedPlacement] = useState('');

  // Input states for settings
  const [newStudent, setNewStudent] = useState('');
  const [newPlacement, setNewPlacement] = useState('');

  // Recap Filters
  const [recapFilterStudent, setRecapFilterStudent] = useState('Semua Siswa');
  const [recapFilterPlacement, setRecapFilterPlacement] = useState('Semua Penempatan');

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load data on mount
  useEffect(() => {
    // Load Config
    const savedConfig = localStorage.getItem(CONFIG_KEY);
    let currentStudents = DEFAULT_STUDENTS;
    let currentPlacements = DEFAULT_PLACEMENTS;

    if (savedConfig) {
      const config = JSON.parse(savedConfig);
      currentStudents = config.students || DEFAULT_STUDENTS;
      currentPlacements = config.placements || DEFAULT_PLACEMENTS;
      setStudents(currentStudents);
      setPlacements(currentPlacements);
    }
    
    setSelectedStudent(currentStudents[0]);
    setSelectedPlacement(currentPlacements[0]);

    // Load Records
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as AttendanceRecord[];
      setRecords(parsed);
      
      const today = new Date().toISOString().split('T')[0];
      const todayRecord = parsed.find(r => r.date === today);
      if (todayRecord) {
        setCurrentRecord(todayRecord);
        setActiveLog(todayRecord.activities);
        setSelectedStudent(todayRecord.studentName);
        setSelectedPlacement(todayRecord.placement);
      }
    }
  }, []);

  const saveRecords = (newRecords: AttendanceRecord[]) => {
    setRecords(newRecords);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newRecords));
  };

  const saveConfig = (newStudents: string[], newPlacements: string[]) => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify({ students: newStudents, placements: newPlacements }));
  };

  const addStudent = () => {
    if (!newStudent.trim()) return;
    const newList = [...students, newStudent.trim()];
    setStudents(newList);
    setNewStudent('');
    saveConfig(newList, placements);
  };

  const removeStudent = (name: string) => {
    const newList = students.filter(s => s !== name);
    setStudents(newList);
    saveConfig(newList, placements);
  };

  const addPlacement = () => {
    if (!newPlacement.trim()) return;
    const newList = [...placements, newPlacement.trim()];
    setPlacements(newList);
    setNewPlacement('');
    saveConfig(students, newList);
  };

  const removePlacement = (name: string) => {
    const newList = placements.filter(p => p !== name);
    setPlacements(newList);
    saveConfig(students, newList);
  };

  const handleClockIn = () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    const newRecord: AttendanceRecord = {
      id: crypto.randomUUID(),
      date: today,
      clockIn: now.toISOString(),
      clockOut: null,
      activities: '',
      status: 'IN',
      studentName: selectedStudent,
      placement: selectedPlacement
    };

    const newRecords = [newRecord, ...records.filter(r => r.date !== today)];
    saveRecords(newRecords);
    setCurrentRecord(newRecord);
  };

  const handleClockOut = () => {
    if (!currentRecord) return;

    const now = new Date();
    const updatedRecord: AttendanceRecord = {
      ...currentRecord,
      clockOut: now.toISOString(),
      status: 'OUT',
      activities: activeLog
    };

    const newRecords = records.map(r => r.id === currentRecord.id ? updatedRecord : r);
    saveRecords(newRecords);
    setCurrentRecord(updatedRecord);
  };

  const updateLog = (val: string) => {
    setActiveLog(val);
    if (currentRecord) {
      const updatedRecord = { ...currentRecord, activities: val };
      const newRecords = records.map(r => r.id === currentRecord.id ? updatedRecord : r);
      saveRecords(newRecords);
      setCurrentRecord(updatedRecord);
    }
  };

  const stats = useMemo(() => {
    const totalDays = records.length;
    let totalMs = 0;
    records.forEach(r => {
      if (r.clockIn && r.clockOut) {
        totalMs += new Date(r.clockOut).getTime() - new Date(r.clockIn).getTime();
      }
    });
    const totalHours = Math.round((totalMs / (1000 * 60 * 60)) * 10) / 10;
    return { totalDays, totalHours };
  }, [records]);

  const filteredRecap = useMemo(() => {
    return records.filter(r => {
      const matchStudent = recapFilterStudent === 'Semua Siswa' || r.studentName === recapFilterStudent;
      const matchPlacement = recapFilterPlacement === 'Semua Penempatan' || r.placement === recapFilterPlacement;
      return matchStudent && matchPlacement;
    });
  }, [records, recapFilterStudent, recapFilterPlacement]);

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat('id-ID', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    }).format(new Date(dateStr));
  };

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--';
    return new Intl.DateTimeFormat('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }).format(new Date(timeStr));
  };

  const calculateDuration = (inTime: string | null, outTime: string | null) => {
    if (!inTime || !outTime) return '--';
    const diff = new Date(outTime).getTime() - new Date(inTime).getTime();
    return (Math.round((diff / (1000 * 60 * 60)) * 10) / 10).toString() + 'H';
  };

  const displayTime = currentTime.toLocaleTimeString('id-ID', { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  });

  const loginGuru = () => {
    if (passwordInput === 'guru123') {
      setIsGuruAuthenticated(true);
      setShowPasswordModal(false);
      setPasswordInput('');
      setView(targetGuruView);
    } else {
      alert('Password salah! Coba lagi.');
      setPasswordInput('');
    }
  };

  const handleGuruAuth = (target: 'recap' | 'settings') => {
    if (isGuruAuthenticated) {
      setView(target);
    } else {
      setTargetGuruView(target);
      setShowPasswordModal(true);
    }
  };

  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="col-span-full text-center mb-8 space-y-2">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-xl shadow-indigo-100 mx-auto mb-4 tracking-tighter">SMART</div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Presensi Magang SMART</h1>
            <p className="text-slate-500 font-medium italic">Sistem Absensi & Jurnal Digital Cerdas</p>
          </div>

          {/* Siswa Card */}
          <motion.div 
            whileHover={{ y: -5 }}
            onClick={() => setView('dashboard')}
            className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm cursor-pointer hover:shadow-xl hover:border-indigo-200 transition-all text-center group"
          >
            <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <User size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Presensi Siswa</h2>
            <p className="text-slate-500 text-sm leading-relaxed">Absen masuk, absen keluar, dan catat jurnal harian magang.</p>
            <div className="mt-8 py-3 bg-slate-50 rounded-2xl text-slate-400 font-bold group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors uppercase text-xs tracking-widest">Masuk Halaman</div>
          </motion.div>

          {/* Guru Card */}
          <motion.div 
            whileHover={{ y: -5 }}
            onClick={() => handleGuruAuth('recap')}
            className="bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm cursor-pointer hover:shadow-xl hover:border-indigo-200 transition-all text-center group"
          >
            <div className="w-20 h-20 bg-slate-50 text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <HistoryIcon size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Laporan Guru</h2>
            <p className="text-slate-500 text-sm leading-relaxed">Lihat rekapitulasi kehadiran, durasi kerja, dan kelola daftar siswa.</p>
            <div className="mt-8 py-3 bg-slate-50 rounded-2xl text-slate-400 font-bold group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors uppercase text-xs tracking-widest">Masuk Halaman</div>
          </motion.div>
        </div>

        {/* Password Modal */}
        {showPasswordModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 z-50">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white p-8 rounded-[32px] max-w-sm w-full shadow-2xl space-y-6"
            >
              <div className="text-center">
                <h3 className="text-xl font-bold text-slate-900">Akses Terbatas</h3>
                <p className="text-slate-500 text-sm italic">Masukkan password Guru untuk melanjutkan.</p>
              </div>
              <input 
                autoFocus
                type="password"
                placeholder="••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loginGuru()}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-center tracking-widest"
              />
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 py-3 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition"
                >
                  Batal
                </button>
                <button 
                  onClick={loginGuru}
                  className="flex-1 py-3 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition"
                >
                  Verifikasi
                </button>
              </div>
              <p className="text-[10px] text-center text-slate-400">Default: guru123</p>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-100 uppercase tracking-tighter">P</div>
            <span className="font-bold text-xl tracking-tight text-slate-900 leading-tight">Presensi Magang SMART</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-8 overflow-y-auto">
          {/* SISWA SECTION */}
          <div className="space-y-2">
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Mode Siswa</p>
            <div 
              onClick={() => setView('dashboard')}
              className={`px-4 py-3 rounded-xl flex items-center gap-3 font-semibold transition-colors cursor-pointer ${
                view === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard size={20} />
              Presensi Harian
            </div>
          </div>

          {/* GURU SECTION */}
          <div className="space-y-2">
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Mode Guru</p>
            <div 
              onClick={() => setView('recap')}
              className={`px-4 py-3 rounded-xl flex items-center gap-3 font-semibold transition-colors cursor-pointer ${
                view === 'recap' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <HistoryIcon size={20} />
              Rekap Kehadiran
            </div>
            <div 
              onClick={() => setView('settings')}
              className={`px-4 py-3 rounded-xl flex items-center gap-3 font-semibold transition-colors cursor-pointer ${
                view === 'settings' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <ClipboardList size={20} />
              Pengaturan Daftar
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-300">
              <User size={16} />
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em]">Digital Terminal</p>
              <p className="text-[10px] text-slate-600 font-bold">SMK Bisa Hebat</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {view === 'dashboard' ? 'Presensi Siswa' : view === 'recap' ? 'Laporan Guru' : 'Konfigurasi'}
            </h1>
            <p className="text-sm text-slate-500">{formatDate(new Date().toISOString())}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              currentRecord?.status === 'IN' 
                ? 'bg-green-50 text-green-700 border-green-200' 
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}>
              {currentRecord?.status === 'IN' ? 'SYSTEM: ACTIVE' : 'SYSTEM: STANDBY'}
            </div>
          </div>
        </header>

        {/* Body Container */}
        <main className="flex-1 p-8 overflow-y-auto">
          {view === 'dashboard' ? (
            <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
              
              {/* Left Column: Presensi */}
              <div className="col-span-12 lg:col-span-7 space-y-8">
                <div className="bg-white rounded-[32px] border border-slate-200 p-8 shadow-sm">
                  <div className="text-center mb-8">
                    <p className="text-slate-400 font-medium uppercase tracking-[0.2em] text-[10px]">Waktu Sekarang</p>
                    <h2 className="text-5xl font-black text-slate-900 mt-2 tracking-tight">{displayTime}</h2>
                  </div>
                  
                  <div className="space-y-6">
                    {/* Selector Group */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Nama Siswa</label>
                        <select 
                          value={selectedStudent}
                          onChange={(e) => setSelectedStudent(e.target.value)}
                          disabled={currentRecord?.status === 'IN'}
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {students.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Penempatan</label>
                        <select 
                          value={selectedPlacement}
                          onChange={(e) => setSelectedPlacement(e.target.value)}
                          disabled={currentRecord?.status === 'IN'}
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {placements.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Jam Masuk</span>
                        <p className="text-xl font-bold text-slate-700">{formatTime(currentRecord?.clockIn || null)}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Jam Keluar</span>
                        <p className="text-xl font-bold text-slate-700">{formatTime(currentRecord?.clockOut || null)}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <ClipboardList size={16} className="text-indigo-600" />
                        Ringkasan Aktivitas
                      </label>
                      <textarea
                        value={activeLog}
                        onChange={(e) => updateLog(e.target.value)}
                        placeholder="Apa yang kamu kerjakan hari ini?"
                        className="w-full h-36 p-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 hover:border-slate-300 outline-none resize-none text-slate-600 transition-all text-sm leading-relaxed"
                        disabled={currentRecord?.status === 'OUT' && currentRecord.date === new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <div className="flex gap-4 pt-2">
                      {!currentRecord || currentRecord.status === 'OUT' ? (
                        <button 
                          onClick={handleClockIn}
                          disabled={currentRecord?.status === 'OUT' && currentRecord.date === new Date().toISOString().split('T')[0]}
                          className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          <LogIn size={20} />
                          {currentRecord?.date === new Date().toISOString().split('T')[0] ? 'Hadir (Selesai)' : 'Clock In'}
                        </button>
                      ) : (
                        <button 
                          onClick={handleClockOut}
                          className="flex-1 py-4 bg-white border-2 border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                          <LogOut size={20} />
                          Clock Out
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats Mini Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Calendar size={16} />
                      </div>
                      <p className="text-slate-500 text-sm font-medium">Total Kehadiran</p>
                    </div>
                    <p className="text-3xl font-black text-slate-900 tracking-tight">{stats.totalDays} <span className="text-sm font-normal text-gray-400">Hari</span></p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
                        <Clock size={16} />
                      </div>
                      <p className="text-slate-500 text-sm font-medium">Total Jam</p>
                    </div>
                    <p className="text-3xl font-black text-slate-900 tracking-tight">{stats.totalHours} <span className="text-sm font-normal text-gray-400">Jam</span></p>
                  </div>
                </div>
              </div>

              {/* Right Column: History */}
              <div className="col-span-12 lg:col-span-5 flex flex-col bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <HistoryIcon size={18} className="text-indigo-600" />
                    Riwayat Terbaru
                  </h3>
                </div>
                
                <div className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[600px] scrollbar-hide">
                  {records.length === 0 ? (
                    <div className="text-center py-12 px-6">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-4">
                        <ClipboardList size={32} />
                      </div>
                      <p className="text-slate-400 text-sm font-medium italic">Belum ada aktivitas tercatat.</p>
                    </div>
                  ) : (
                    records.map((record) => (
                      <motion.div 
                        key={record.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex gap-4 group"
                      >
                        <div className="w-12 h-12 bg-slate-50 rounded-2xl flex flex-col items-center justify-center shrink-0 border border-slate-100 group-hover:border-indigo-100 group-hover:bg-indigo-50 transition-colors">
                          <span className="text-[9px] uppercase font-bold text-slate-400 group-hover:text-indigo-400 leading-none mb-1">
                            {new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(record.date))}
                          </span>
                          <span className="text-lg font-black text-slate-900 group-hover:text-indigo-700 leading-none">
                            {new Date(record.date).getDate()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 border-b border-slate-50 pb-4 group-last:border-0">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-bold text-sm text-slate-800 truncate mb-1">
                              {record.studentName}
                            </h4>
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md font-black whitespace-nowrap shrink-0">
                              {calculateDuration(record.clockIn, record.clockOut)}
                            </span>
                          </div>
                          <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-tight mb-1">{record.placement}</p>
                          <p className="text-xs text-slate-500 line-clamp-2 italic leading-relaxed">
                            {record.activities || "Tidak ada detail kegiatan."}
                          </p>
                          <div className="flex gap-4 mt-2 text-[10px] text-slate-300 font-bold uppercase tracking-tight">
                            <span>IN: {formatTime(record.clockIn)}</span>
                            <span>OUT: {formatTime(record.clockOut)}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : view === 'recap' ? (
            /* RECAP VIEW FOR TEACHERS */
            <div className="max-w-7xl mx-auto space-y-8">
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-4 flex-1">
                  <h2 className="text-3xl font-black text-slate-900">Rekapitulasi Kehadiran</h2>
                  
                  {/* Filters */}
                  <div className="flex flex-wrap gap-4">
                    <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2">
                      <User size={16} className="text-slate-400 ml-2" />
                      <select 
                        value={recapFilterStudent}
                        onChange={(e) => setRecapFilterStudent(e.target.value)}
                        className="bg-transparent border-0 text-sm font-semibold text-slate-700 outline-none pr-8 py-1 cursor-pointer"
                      >
                        <option value="Semua Siswa">Semua Siswa</option>
                        {students.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2">
                      <Briefcase size={16} className="text-slate-400 ml-2" />
                      <select 
                        value={recapFilterPlacement}
                        onChange={(e) => setRecapFilterPlacement(e.target.value)}
                        className="bg-transparent border-0 text-sm font-semibold text-slate-700 outline-none pr-8 py-1 cursor-pointer"
                      >
                        <option value="Semua Penempatan">Semua Penempatan</option>
                        {placements.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-600 text-white px-6 py-4 rounded-3xl shadow-lg shadow-indigo-100 flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Total Data</p>
                    <p className="text-2xl font-black leading-none">{filteredRecap.length}</p>
                  </div>
                  <div className="w-px h-8 bg-white/20" />
                  <HistoryIcon size={24} />
                </div>
              </header>

              <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 border-b border-slate-100">
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tanggal</th>
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Siswa</th>
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Penempatan</th>
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Pukul</th>
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Durasi</th>
                        <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Aktivitas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRecap.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-20 text-center text-slate-400 italic">
                            Tidak ada data ditemukan untuk filter ini.
                          </td>
                        </tr>
                      ) : (
                        filteredRecap.map(r => (
                          <tr key={r.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="p-6 whitespace-nowrap">
                              <span className="text-sm font-bold text-slate-800">{new Date(r.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</span>
                            </td>
                            <td className="p-6 whitespace-nowrap">
                              <span className="text-sm font-bold text-indigo-600 block">{r.studentName}</span>
                            </td>
                            <td className="p-6 whitespace-nowrap">
                              <span className="text-[10px] font-bold text-slate-400 uppercase">{r.placement}</span>
                            </td>
                            <td className="p-6 whitespace-nowrap">
                              <div className="flex flex-col text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                                <span>IN: {formatTime(r.clockIn)}</span>
                                <span>OUT: {formatTime(r.clockOut)}</span>
                              </div>
                            </td>
                            <td className="p-6 text-center">
                              <span className="text-xs font-black bg-slate-100 px-3 py-1 rounded-full text-slate-600">
                                {calculateDuration(r.clockIn, r.clockOut)}
                              </span>
                            </td>
                            <td className="p-6">
                              <p className="text-sm text-slate-500 italic line-clamp-1 min-w-[200px]">
                                {r.activities || "—"}
                              </p>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            /* SETTINGS VIEW */
            <div className="max-w-4xl mx-auto space-y-8">
              <header className="space-y-2">
                <h2 className="text-3xl font-black text-slate-900">Pengaturan Daftar</h2>
                <p className="text-slate-500">Kelola daftar siswa dan divisi penempatan magang.</p>
              </header>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Student Management */}
                <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <User size={18} className="text-indigo-600" />
                    Kelola Daftar Siswa
                  </h3>
                  
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={newStudent}
                      onChange={(e) => setNewStudent(e.target.value)}
                      placeholder="Masukkan nama siswa..."
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                    />
                    <button 
                      onClick={addStudent}
                      className="bg-indigo-600 text-white px-4 rounded-xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-100 flex items-center justify-center"
                    >
                      Tambah
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                    {students.length === 0 ? (
                      <p className="text-center py-8 text-slate-400 text-sm italic">Belum ada siswa.</p>
                    ) : (
                      students.map(s => (
                        <div key={s} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 group hover:border-indigo-100 transition-colors">
                          <span className="text-sm font-semibold text-slate-700">{s}</span>
                          <button 
                            onClick={() => removeStudent(s)}
                            className="text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600 p-1"
                          >
                            <LogOut size={16} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Placement Management */}
                <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Briefcase size={18} className="text-indigo-600" />
                    Kelola Daftar Penempatan
                  </h3>
                  
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={newPlacement}
                      onChange={(e) => setNewPlacement(e.target.value)}
                      placeholder="Masukkan nama divisi..."
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                    />
                    <button 
                      onClick={addPlacement}
                      className="bg-indigo-600 text-white px-4 rounded-xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-100 flex items-center justify-center"
                    >
                      Tambah
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                    {placements.length === 0 ? (
                      <p className="text-center py-8 text-slate-400 text-sm italic">Belum ada penempatan.</p>
                    ) : (
                      placements.map(p => (
                        <div key={p} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 group hover:border-indigo-100 transition-colors">
                          <span className="text-sm font-semibold text-slate-700">{p}</span>
                          <button 
                            onClick={() => removePlacement(p)}
                            className="text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600 p-1"
                          >
                            <LogOut size={16} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
