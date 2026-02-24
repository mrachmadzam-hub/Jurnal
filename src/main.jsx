import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, onSnapshot } from 'firebase/firestore';
import { 
  Flame, Zap, Trophy, Calendar, Clock, Bookmark, Send, Moon, Sun,
  Sparkles, BookOpen, ChevronRight, Edit3, Quote, Plus, History,
  Star, Target, Crown, Medal, Award, CheckCircle2, Cloud
} from 'lucide-react';

// --- FIREBASE CONFIG ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'zamo-reading-journal';

const App = () => {
  // --- DATA AWAL ---
  const initialBooks = [
    { 
      id: 1, 
      title: "Ilmu Komunikasi: Suatu Pengantar", 
      author: "Prof. Deddy Mulyana, M.A., Ph.D.", 
      totalPages: 584, 
      currentPage: 0, 
      theme: "from-blue-600 to-cyan-400",
      accent: "#3b82f6",
      period: "2 Mar - 23 Apr",
      weeks: "1 - 8"
    },
    { 
      id: 2, 
      title: "Talk Like TED", 
      author: "Carmine Gallo", 
      totalPages: 326, 
      currentPage: 0, 
      theme: "from-rose-600 to-orange-400",
      accent: "#f43f5e",
      period: "4 Mei - 2 Jun",
      weeks: "9 - 13"
    },
    { 
      id: 3, 
      title: "Bicara Itu Ada Seninya", 
      author: "Oh Su Hyang", 
      totalPages: 256, 
      currentPage: 0, 
      theme: "from-purple-600 to-fuchsia-400",
      accent: "#8b5cf6",
      period: "8 Jun - 4 Jul",
      weeks: "14 - 17"
    }
  ];

  const motivationQuotes = [
    { text: "Reading is to the mind what exercise is to the body.", author: "Joseph Addison" },
    { text: "Every page turned is a small victory for your future self.", author: "James Clear" },
    { text: "Knowledge is the only thing that compounds faster than money.", author: "Naval Ravikant" },
    { text: "Read what you love until you love to read.", author: "Naval Ravikant" },
    { text: "A reader lives a thousand lives before he dies.", author: "George R.R. Martin" }
  ];

  // --- STATES ---
  const [user, setUser] = useState(null);
  const [books, setBooks] = useState(initialBooks);
  const [activeId, setActiveId] = useState(1);
  const [isDark, setIsDark] = useState(true);
  const [inputPage, setInputPage] = useState("");
  const [insightText, setInsightText] = useState("");
  const [logs, setLogs] = useState([]);
  const [insights, setInsights] = useState([]);
  const [currentQuote, setCurrentQuote] = useState(motivationQuotes[0]);
  const [showAchievements, setShowAchievements] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // --- AUTHENTICATION (RULE 3) ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- FIRESTORE DATA SYNC (RULE 1 & 2) ---
  useEffect(() => {
    if (!user) return;

    const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'profile');
    const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'logs');
    const insightsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'insights');
    const booksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'books');

    // Real-time listener for logs
    const unsubLogs = onSnapshot(logsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLogs(data.sort((a, b) => b.timestamp - a.timestamp));
    }, (err) => console.error("Logs fetch error:", err));

    // Real-time listener for insights
    const unsubInsights = onSnapshot(insightsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setInsights(data.sort((a, b) => b.timestamp - a.timestamp));
    }, (err) => console.error("Insights fetch error:", err));

    // Real-time listener for books progress
    const unsubBooks = onSnapshot(booksRef, (snapshot) => {
      const savedBooks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (savedBooks.length > 0) {
        setBooks(prev => prev.map(ib => {
          const found = savedBooks.find(sb => sb.id === String(ib.id));
          return found ? { ...ib, currentPage: found.currentPage } : ib;
        }));
      }
    });

    return () => {
      unsubLogs();
      unsubInsights();
      unsubBooks();
    };
  }, [user]);

  // --- ACTIONS ---
  const shuffleQuote = () => {
    const randomIndex = Math.floor(Math.random() * motivationQuotes.length);
    setCurrentQuote(motivationQuotes[randomIndex]);
  };

  const activeBook = useMemo(() => books.find(b => b.id === activeId), [books, activeId]);
  
  const stats = useMemo(() => {
    const totalRead = books.reduce((acc, b) => acc + b.currentPage, 0);
    const totalAll = books.reduce((acc, b) => acc + b.totalPages, 0);
    const percentage = totalAll > 0 ? Math.round((totalRead / totalAll) * 100) : 0;
    
    const achievementsList = [
      { id: 'first_step', title: 'First Step', desc: 'Mulai baca halaman pertama', icon: <Zap size={16}/>, unlocked: totalRead > 0 },
      { id: 'century', title: 'Century Club', desc: 'Tembus 100+ halaman', icon: <Star size={16}/>, unlocked: totalRead >= 100 },
      { id: 'marathon', title: 'Marathoner', desc: 'Tembus 500+ halaman', icon: <Flame size={16}/>, unlocked: totalRead >= 500 },
      { id: 'finisher', title: 'The Finisher', desc: 'Tamatin 1 buku', icon: <CheckCircle2 size={16}/>, unlocked: books.some(b => b.currentPage >= b.totalPages) }
    ];

    let rank = "Fledgling Reader";
    let level = 1;
    if (totalRead > 100) { rank = "Page Turner"; level = 2; }
    if (totalRead > 500) { rank = "Scholar Apprentice"; level = 3; }

    return { percentage, totalRead, streak: logs.length, rank, level, achievements: achievementsList };
  }, [books, logs]);

  const updateProgress = async () => {
    if (!user) return;
    const val = parseInt(inputPage);
    if (isNaN(val) || val <= 0) return;
    
    setIsSyncing(true);
    const newPage = Math.min(activeBook.currentPage + val, activeBook.totalPages);
    const pagesRead = newPage - activeBook.currentPage;
    
    if (pagesRead > 0) {
      try {
        // Save book progress
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'books', String(activeId)), {
          currentPage: newPage,
          updatedAt: Date.now()
        }, { merge: true });

        // Save log
        const logId = crypto.randomUUID();
        await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'logs', logId), {
          book: activeBook.title,
          pages: pagesRead,
          date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          timestamp: Date.now(),
          accent: activeBook.accent
        });
        
        shuffleQuote();
      } catch (err) {
        console.error("Save error:", err);
      }
    }
    setInputPage("");
    setIsSyncing(false);
  };

  const saveInsight = async () => {
    if (!user || !insightText.trim()) return;
    setIsSyncing(true);
    try {
      const insightId = crypto.randomUUID();
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'insights', insightId), {
        bookTitle: activeBook.title,
        text: insightText.trim(),
        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        timestamp: Date.now(),
        accent: activeBook.accent
      });
      setInsightText("");
      shuffleQuote();
    } catch (err) {
      console.error("Insight save error:", err);
    }
    setIsSyncing(false);
  };

  return (
    <div className={`min-h-screen transition-all duration-700 font-sans ${isDark ? 'bg-[#0a0a0f] text-white' : 'bg-[#f8f9fb] text-slate-900'}`}>
      
      {/* Sync Status Overlay */}
      {isSyncing && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
           <Cloud size={12} /> Menyimpan ke Cloud...
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-10 relative z-10">
        
        {/* Header */}
        <header className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-4 group cursor-pointer" onClick={shuffleQuote}>
            <div className={`p-3 rounded-2xl bg-gradient-to-tr ${activeBook.theme} shadow-lg shadow-blue-500/20`}>
              <Sparkles size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter uppercase italic">Zamo's Journal V3</h1>
              {user && <p className="text-[8px] font-mono opacity-30 mt-1">SECURED BY CLOUD: {user.uid}</p>}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
                onClick={() => setShowAchievements(!showAchievements)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl ${showAchievements ? 'bg-blue-600 text-white' : isDark ? 'bg-white/5' : 'bg-black/5'} border border-white/10`}
            >
               <Trophy size={16} className={showAchievements ? 'text-white' : 'text-yellow-400'} />
            </button>
            <button 
              onClick={() => setIsDark(!isDark)}
              className={`p-4 rounded-2xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-black/5 border-black/10'}`}
            >
              {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-blue-600" />}
            </button>
          </div>
        </header>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Hero Card */}
          <div className={`lg:col-span-8 p-10 rounded-[3rem] border backdrop-blur-3xl ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-white shadow-xl'}`}>
            <div className="flex flex-col md:flex-row justify-between items-start mb-16 gap-8">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.4em] opacity-40 mb-3">Overall Progress</p>
                <div className="flex items-baseline gap-3">
                  <h2 className="text-[10rem] font-black tracking-tighter leading-none">{stats.percentage}</h2>
                  <span className="text-5xl font-black opacity-20">%</span>
                </div>
              </div>
              <div className="flex flex-col gap-4">
                 <div className={`p-6 rounded-[2rem] ${isDark ? 'bg-white/5' : 'bg-black/5'} border`}>
                    <p className="text-[10px] font-black uppercase opacity-40">Rank: {stats.rank}</p>
                    <p className="text-4xl font-black">LVL {stats.level}</p>
                 </div>
              </div>
            </div>
            <div className={`relative h-4 w-full ${isDark ? 'bg-white/5' : 'bg-black/5'} rounded-full overflow-hidden`}>
              <div className={`absolute inset-0 bg-gradient-to-r ${activeBook.theme}`} style={{ width: `${stats.percentage}%` }} />
            </div>
          </div>

          {/* Interaction Card */}
          <div className={`lg:col-span-8 p-10 rounded-[3rem] border backdrop-blur-3xl ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white/80 border-white shadow-xl'}`}>
             <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-10">
                <div className="flex-1">
                  <h2 className="text-3xl font-black leading-tight mb-2 italic tracking-tighter">"{activeBook.title}"</h2>
                  <p className="text-xs font-bold opacity-40 uppercase tracking-widest">{activeBook.author}</p>
                </div>
                <div className="flex items-center gap-4">
                  <input 
                    type="number"
                    value={inputPage}
                    onChange={(e) => setInputPage(e.target.value)}
                    placeholder="00"
                    className="w-24 bg-transparent border-b-4 border-white/10 text-5xl font-black py-2 outline-none text-center"
                  />
                  <button onClick={updateProgress} className={`p-6 bg-gradient-to-tr ${activeBook.theme} rounded-3xl shadow-lg`}>
                    <Send size={28} className="text-white" />
                  </button>
                </div>
             </div>

             <div className={`p-6 rounded-3xl border ${isDark ? 'bg-white/5' : 'bg-black/5'} flex gap-4`}>
                <textarea 
                    value={insightText}
                    onChange={(e) => setInsightText(e.target.value)}
                    placeholder="Tulis insight penting hari ini..."
                    className="flex-1 bg-transparent border-none outline-none resize-none font-bold text-lg h-20"
                />
                <button onClick={saveInsight} className="self-end p-4 rounded-2xl bg-white/10 hover:bg-white/20">
                    <Plus size={20} />
                </button>
             </div>
          </div>

          {/* Logs View */}
          <div className={`lg:col-span-4 p-8 rounded-[3rem] border ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white shadow-xl'}`}>
             <h4 className="text-[10px] font-black uppercase tracking-[0.4em] opacity-30 mb-8">Reading Logs</h4>
             <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {logs.map(log => (
                  <div key={log.id} className="flex items-center gap-4">
                    <div className="w-1 h-8 rounded-full bg-blue-500 opacity-20" />
                    <div className="flex-1">
                      <div className="flex justify-between text-[10px] font-black opacity-40">
                        <span>{log.date}</span>
                        <span className="text-blue-500">+{log.pages}p</span>
                      </div>
                      <p className="text-xs font-bold line-clamp-1 italic">"{log.book}"</p>
                    </div>
                  </div>
                ))}
             </div>
          </div>

          {/* Library Select */}
          <div className="lg:col-span-12 p-8 rounded-[3rem] border bg-white/5 border-white/10">
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {books.map(b => (
                  <button 
                    key={b.id} 
                    onClick={() => setActiveId(b.id)}
                    className={`p-6 rounded-2xl flex flex-col gap-2 transition-all ${activeId === b.id ? `bg-gradient-to-r ${b.theme} text-white` : 'bg-white/5'}`}
                  >
                    <span className="text-[10px] font-black opacity-40 uppercase">Buku {b.id}</span>
                    <span className="text-xs font-black line-clamp-1 text-left">{b.title}</span>
                  </button>
                ))}
             </div>
          </div>

        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta_Sans:wght@400;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; margin: 0; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59, 130, 246, 0.2); border-radius: 10px; }
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
      `}} />
    </div>
  );
};

export default App;