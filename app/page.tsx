// app/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db, auth } from "../lib/firebaseConfig";
import { collection, query, where, onSnapshot, limit } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "../components/ThemeProvider";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme} className="p-2.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white shadow-sm hover:scale-110 transition-all duration-300 text-sm font-bold flex items-center gap-2">
      {theme === "dark" ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
      )}
    </button>
  );
}

export default function Home() {
  const router = useRouter();
  const [featuredCourses, setFeaturedCourses] = useState<any[]>([]);
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => setCurrentUser(user));

    // Get ONLY 3 Featured Courses
    const qCourses = query(collection(db, "courses"), where("status", "==", "Active"), limit(3));
    const unsubCourses = onSnapshot(qCourses, (snapshot) => {
      const coursesArray: any[] = [];
      snapshot.forEach((doc) => coursesArray.push({ id: doc.id, ...doc.data() }));
      setFeaturedCourses(coursesArray);
    });

    // Get top 4 Lecturers
    const qLecturers = query(collection(db, "users"), where("role", "==", "lecturer"), where("status", "==", "Active"), limit(4));
    const unsubLecturers = onSnapshot(qLecturers, (snapshot) => {
      const lecturersArray: any[] = [];
      snapshot.forEach((doc) => lecturersArray.push({ id: doc.id, ...doc.data() }));
      setLecturers(lecturersArray);
    });

    return () => { unsubAuth(); unsubCourses(); unsubLecturers(); };
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors duration-300 scroll-smooth font-sans">

      {/* Header */}
      <header className="fixed w-full top-0 z-50 bg-white/80 dark:bg-[#0B1120]/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/50 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="relative w-12 h-12 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
              <img src="/assets/logo.png" alt="EduSystem" className="w-full h-full object-contain mix-blend-multiply invert hue-rotate-180 dark:mix-blend-screen dark:invert-0 dark:hue-rotate-0" />
            </div>
            <h1 className="text-2xl font-black tracking-tight hidden sm:block">Edu<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">System</span></h1>
          </div>

          <nav className="hidden md:flex items-center gap-10 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#about" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">About Us</a>
            <a href="#courses" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">Our Courses</a>
            <a href="#lecturers" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200">Lecturers</a>
          </nav>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            {currentUser ? (
              <Link href="/auth" className="relative group overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all duration-300 hover:scale-105">
                <span className="relative z-10">Dashboard</span>
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/auth" className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-bold text-sm px-4 py-2 transition-colors">Log In</Link>
                <Link href="/auth" className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-2.5 rounded-full text-sm font-bold shadow-md hover:scale-105 transition-transform duration-300">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-32 lg:pb-24 overflow-hidden flex items-center min-h-[85vh]">
        {/* Decorative Background Elements */}
        <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[120px] -z-10 mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-20 animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-indigo-500/20 rounded-full blur-[150px] -z-10 mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-20"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-left space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 text-blue-600 dark:text-blue-400 font-semibold text-sm">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
              </span>
              Empowering Future Leaders
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1]">
              Unlock Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600">
                True Potential
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 font-medium max-w-lg leading-relaxed">
              Experience a world-class learning management system. Connect with expert lecturers, access premium courses, and elevate your career.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-4">
              <Link href="/auth" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-bold shadow-xl shadow-blue-500/30 transition-all duration-300 hover:-translate-y-1 flex items-center gap-2">
                Get Started
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
              </Link>
              <a href="#courses" className="px-8 py-4 rounded-full font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 flex items-center gap-2">
                Explore Courses
              </a>
            </div>
          </div>

          <div className="relative lg:h-[600px] hidden lg:block">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/20 to-purple-600/20 rounded-3xl transform rotate-3 scale-105 blur-lg -z-10"></div>
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop"
              alt="Students learning"
              className="rounded-3xl object-cover w-full h-full shadow-2xl border border-white/10"
            />

            {/* Floating badges */}
            <div className="absolute -bottom-6 -left-6 bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 flex items-center gap-4 animate-bounce" style={{ animationDuration: '3s' }}>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Active Students</p>
                <p className="text-xl font-black text-slate-900 dark:text-white">10,000+</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="py-24 bg-slate-50 dark:bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1 relative">
              <div className="grid grid-cols-2 gap-4">
                <img src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=800&auto=format&fit=crop" alt="Campus" className="rounded-3xl w-full h-64 object-cover mt-12 shadow-lg hover:scale-[1.02] transition-transform duration-500" />
                <img src="https://images.unsplash.com/photo-1513258496099-48168024aec0?q=80&w=800&auto=format&fit=crop" alt="Library" className="rounded-3xl w-full h-64 object-cover shadow-lg hover:scale-[1.02] transition-transform duration-500" />
              </div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 p-5 rounded-full shadow-2xl border border-slate-100 dark:border-slate-700">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-inner">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="14 2 18 6 7 17 3 17 3 13 14 2" /></svg>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-8">
              <div className="space-y-4">
                <h2 className="text-blue-600 dark:text-blue-400 font-bold tracking-wider uppercase text-sm">About Us</h2>
                <h3 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white leading-tight">
                  Transforming Education for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">Digital Age</span>
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-lg leading-relaxed">
                  EduSystem is a modern learning platform designed to bridge the gap between passionate educators and eager learners. We provide high-quality, interactive, and accessible education to students worldwide.
                </p>
              </div>

              <div className="space-y-6">
                {[
                  { title: "Expert Instructors", desc: "Learn from industry professionals and experienced academics.", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><polyline points="16 11 18 13 22 9" /></svg> },
                  { title: "Flexible Learning", desc: "Study at your own pace with lifetime access to materials.", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
                  { title: "Recognized Certifications", desc: "Earn certificates that are valued by top companies.", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg> }
                ].map((item, i) => (
                  <div key={i} className="flex gap-5 group">
                    <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-slate-900 dark:text-white">{item.title}</h4>
                      <p className="text-slate-600 dark:text-slate-400 mt-1">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section id="courses" className="py-24 relative bg-white dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-blue-600 dark:text-blue-400 font-bold tracking-wider uppercase text-sm">Our Courses</h2>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white">Explore Premium Programs</h3>
            <p className="text-slate-600 dark:text-slate-400 text-lg">Hand-picked courses designed to give you practical skills and theoretical knowledge.</p>
          </div>

          {/* Course Categories */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
            {[
              { name: "Information Tech", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>, color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
              { name: "Business Mgt", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>, color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
              { name: "Language Arts", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 6 6" /><path d="m4 14 6-6 2-3" /><path d="M2 5h12" /><path d="M7 2h1" /><path d="m22 22-5-10-5 10" /><path d="M14 18h6" /></svg>, color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" },
              { name: "Art & Design", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="5.5" r="2.5" /><circle cx="8.5" cy="8.5" r="2.5" /><circle cx="5.5" cy="13.5" r="2.5" /><circle cx="8.5" cy="18.5" r="2.5" /><circle cx="13.5" cy="21.5" r="2.5" /><path d="M18.8 17.2a4 4 0 0 0 .5-5l-4-4a4 4 0 0 0-5.5-.2" /></svg>, color: "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" }
            ].map((cat, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 rounded-2xl p-6 text-center shadow-sm hover:shadow-md border border-slate-100 dark:border-slate-700 transition-all duration-300 hover:-translate-y-1 cursor-pointer group">
                <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 ${cat.color}`}>
                  {cat.icon}
                </div>
                <h4 className="font-bold text-slate-800 dark:text-slate-200">{cat.name}</h4>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-4">
            {featuredCourses.length > 0 ? featuredCourses.map((course) => (
              <div key={course.id} className="group bg-white dark:bg-slate-800 rounded-3xl shadow-lg hover:shadow-2xl hover:shadow-blue-500/10 dark:hover:shadow-blue-900/20 border border-slate-100 dark:border-slate-700 overflow-hidden transition-all duration-300 hover:-translate-y-2 flex flex-col">
                <div className="h-56 relative overflow-hidden bg-slate-100 dark:bg-slate-700">
                  {course.thumbnailUrl ? (
                    <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-slate-700 dark:to-slate-600 transition-transform duration-700 group-hover:scale-110">📘</div>
                  )}
                  <div className="absolute top-4 left-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm">
                    {course.category || "General"}
                  </div>
                </div>
                <div className="p-8 flex flex-col flex-1 space-y-4 relative">
                  <h4 className="font-black text-slate-900 dark:text-white text-2xl line-clamp-2 leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {course.title}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-2 leading-relaxed">
                    {course.description || "Join this amazing course to enhance your skills and boost your career. Learn from the best."}
                  </p>
                  <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-700/50">
                    <Link href="/auth" className="flex items-center justify-center gap-2 w-full bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-600 dark:hover:bg-blue-600 text-slate-700 dark:text-slate-300 hover:text-white font-bold py-3.5 rounded-xl transition-all duration-300">
                      View Details
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                    </Link>
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full text-center py-16 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-700">
                <div className="inline-flex p-5 rounded-full bg-slate-200 dark:bg-slate-700 mb-4 text-slate-500 dark:text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">No Courses Available</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-2">Check back later for new and exciting programs.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lecturers Section */}
      <section id="lecturers" className="py-24 bg-slate-50 dark:bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-blue-600 dark:text-blue-400 font-bold tracking-wider uppercase text-sm">Our Faculty</h2>
            <h3 className="text-4xl font-black text-slate-900 dark:text-white">Meet Our Experts</h3>
            <p className="text-slate-600 dark:text-slate-400 text-lg">Learn from the best. Our instructors are experienced professionals passionate about teaching.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {lecturers.length > 0 ? lecturers.map((lecturer) => (
              <div key={lecturer.id} className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center shadow-lg hover:shadow-2xl transition-all duration-300 group border border-slate-100 dark:border-slate-700 hover:-translate-y-2">
                <div className="relative w-36 h-36 mx-auto mb-6">
                  <div className="absolute inset-0 bg-blue-600 rounded-full scale-[1.05] opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 blur-md"></div>
                  {lecturer.profileImage ? (
                    <img src={lecturer.profileImage} alt={lecturer.name} className="w-full h-full object-cover rounded-full border-4 border-white dark:border-slate-800 shadow-sm" />
                  ) : (
                    <div className="w-full h-full bg-slate-100 dark:bg-slate-700 rounded-full border-4 border-white dark:border-slate-800 flex items-center justify-center shadow-sm overflow-hidden">
                      <img src="/assets/logo.png" alt="Logo" className="w-[60%] h-[60%] object-contain opacity-50 mix-blend-multiply invert hue-rotate-180 dark:mix-blend-screen dark:invert-0 dark:hue-rotate-0 grayscale hover:grayscale-0 transition-all duration-300" />
                    </div>
                  )}
                </div>
                <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{lecturer.name}</h4>
                <div className="inline-block px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold mb-4">
                  Lecturer
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-4 leading-relaxed">
                  {lecturer.qualifications || "Passionate educator dedicated to student success."}
                </p>
              </div>
            )) : (
              <div className="col-span-full text-center py-12">
                <p className="text-slate-500 dark:text-slate-400">Faculty profiles will be updated soon.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-700"></div>
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/10 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-400/20 rounded-full blur-[80px]"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 text-center space-y-10">
          <h2 className="text-5xl sm:text-6xl font-black text-white leading-tight">Ready to start <br /> your journey?</h2>
          <p className="text-blue-100 text-xl font-medium max-w-2xl mx-auto">Join thousands of students and transform your future today with our industry-leading courses.</p>
          <Link href="/auth" className="inline-flex items-center gap-2 bg-white text-blue-600 px-10 py-5 rounded-full font-bold text-lg shadow-2xl hover:shadow-white/20 hover:scale-105 transition-all duration-300">
            Create Free Account
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0B1120] border-t border-slate-800 pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 md:col-span-2 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 flex items-center justify-center">
                  <img src="/assets/logo.png" alt="EduSystem" className="w-full h-full object-contain mix-blend-screen" />
                </div>
                <span className="text-white font-black tracking-tight text-2xl">EduSystem</span>
              </div>
              <p className="text-slate-400 max-w-sm leading-relaxed">
                Empowering the world through accessible, high-quality education. Build your skills with top experts from around the globe.
              </p>
            </div>

            <div>
              <h4 className="text-white font-bold text-lg mb-6">Quick Links</h4>
              <ul className="space-y-4">
                <li><a href="#about" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">About Us</a></li>
                <li><a href="#courses" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">Courses</a></li>
                <li><a href="#lecturers" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">Faculty</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold text-lg mb-6">Legal</h4>
              <ul className="space-y-4">
                <li><a href="#" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">Privacy Policy</a></li>
                <li><a href="#" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">Terms of Service</a></li>
                <li><a href="#" className="text-slate-400 hover:text-blue-400 transition-colors font-medium">Contact Support</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm font-medium">© {new Date().getFullYear()} EduSystem. All rights reserved.</p>
            <div className="flex gap-5">
              <a href="#" className="text-slate-500 hover:text-white transition-colors">
                <span className="sr-only">Twitter</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" /></svg>
              </a>
              <a href="#" className="text-slate-500 hover:text-white transition-colors">
                <span className="sr-only">GitHub</span>
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}