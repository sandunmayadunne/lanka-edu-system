// app/student/layout.tsx
"use client";
import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { auth, db } from "../../../lib/firebaseConfig";
import { useTheme } from "../../../components/ThemeProvider";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme} className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:scale-105 transition-all text-sm shrink-0">
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const [userData, setUserData] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData({ ...docSnap.data(), email: user.email }); // Email ekath gannawa
        }
      } else {
        router.push("/auth");
      }
    });
    return () => unsub();
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  const navClass = (path: string) => pathname === path 
    ? "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 font-bold px-4 py-2 rounded-xl" 
    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 font-medium transition-all px-4 py-2 rounded-xl";

  if (!userData) return (
    <div className="h-screen flex justify-center items-center bg-slate-50 dark:bg-slate-950">
      <div className="animate-spin w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full"></div>
    </div>
  );

  const isCoursePlayer = pathname.includes('/student/my-learning/') && pathname.split('/').length > 3;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] transition-colors duration-300 font-sans flex flex-col">
      
      {/* Top Navigation Bar */}
      {!isCoursePlayer && (
        <header className="bg-white/70 dark:bg-[#0B1120]/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-50 transition-colors duration-300 shadow-sm shrink-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between relative">
          
          <div className="flex items-center gap-4 md:gap-10">
            {/* Hamburger Icon for Mobile */}
            <button 
              className="md:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
              )}
            </button>

            <Link href="/student" className="flex items-center gap-2 sm:gap-3 group">
              <img src="/assets/logo.png" alt="Logo" className="w-8 h-8 object-contain transform group-hover:scale-105 transition-all" />
              <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                EDU<span className="text-blue-600">SYSTEM</span>
              </span>
            </Link>
            
            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-2 mt-0.5">
              <Link href="/student" className={navClass("/student")}>Home</Link>
              <Link href="/student/my-learning" className={navClass("/student/my-learning")}>My Learning</Link>
              <Link href="/student/settings" className={navClass("/student/settings")}>Profile</Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <ThemeToggle />
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block"></div>
            
            {/* User Profile Menu (Desktop Only) */}
            <div className="hidden md:flex items-center gap-3 group relative cursor-pointer">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-white leading-none mb-1">{userData.name}</p>
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-black uppercase tracking-widest bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded-full inline-block">Student</span>
              </div>
              
              <div className="relative">
                {userData.profileImage ? (
                  <img src={userData.profileImage} alt="" className="w-11 h-11 rounded-full border-2 border-white dark:border-[#0B1120] shadow-md object-cover ring-2 ring-slate-100 dark:ring-slate-800" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-md ring-2 ring-white dark:ring-[#0B1120]">
                    {userData.name?.charAt(0)}
                  </div>
                )}
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-[#0B1120] rounded-full"></div>
              </div>
              
              {/* Desktop Dropdown Menu on Hover */}
              <div className="absolute top-full right-0 mt-3 w-56 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 translate-y-2 group-hover:translate-y-0 overflow-hidden z-50">
                <div className="p-3">
                  <Link href="/student/settings" className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    My Profile
                  </Link>
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors mt-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    Log Out
                  </button>
                </div>
              </div>
            </div>
          </div>

          </div>

          {/* Mobile Navigation Menu Dropdown */}
          {isMobileMenuOpen && (
            <div className="md:hidden absolute top-20 left-0 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xl animate-in slide-in-from-top-2 z-40">
              <nav className="flex flex-col p-4 space-y-2">
                
                {/* Mobile User Info Profile Box */}
                <div className="flex items-center gap-4 p-4 mb-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                  {userData.profileImage ? (
                    <img src={userData.profileImage} alt="" className="w-12 h-12 rounded-full object-cover ring-2 ring-white dark:ring-slate-700 shadow-sm" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                      {userData.name?.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{userData.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userData.email}</p>
                  </div>
                </div>

                <Link 
                  href="/student" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`${navClass("/student")} block w-full`}
                >
                  <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                    Home
                  </div>
                </Link>
                <Link 
                  href="/student/my-learning" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`${navClass("/student/my-learning")} block w-full`}
                >
                  <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                    My Learning
                  </div>
                </Link>
                <Link 
                  href="/student/settings" 
                  onClick={() => setIsMobileMenuOpen(false)} 
                  className={`${navClass("/student/settings")} block w-full`}
                >
                  <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    Profile
                  </div>
                </Link>

                {/* Mobile Log Out Button */}
                <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleLogout();
                    }} 
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    Log Out
                  </button>
                </div>
              </nav>
            </div>
          )}
        </header>
      )}
      
      {/* Page Content */}
      <main className={`flex-1 flex flex-col ${isCoursePlayer ? "" : "pt-2 sm:pt-4"}`}>
        {children}
      </main>

    </div>
  );
}