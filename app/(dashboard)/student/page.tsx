// app/(dashboard)/student/page.tsx
"use client";
import { useState, useEffect, useRef } from "react";
import { db, auth } from "../../../lib/firebaseConfig";
import { collection, query, where, onSnapshot, doc, getDoc, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Horizontal Scroll component for the carousels
const CourseCarousel = ({ title, courses, onSearch }: { title: string, courses: any[], onSearch?: (title: string) => void }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { current } = scrollRef;
      const scrollAmount = direction === 'left' ? -400 : 400;
      current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (!courses || courses.length === 0) return null;

  return (
    <div className="mb-10 relative group">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
        <div className="hidden sm:flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => scroll('left')} className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900 shadow-sm z-10">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button onClick={() => scroll('right')} className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900 shadow-sm z-10">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 snap-x hide-scrollbar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {courses.map((course, idx) => (
          // මෙතන div එක වෙනුවට Link එකක් දැම්මා
          <Link 
            key={`${course.id}-${idx}`} 
            href={`/student/course/${course.id}`}
            className="block snap-start flex-shrink-0 w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-md transition-shadow group flex flex-col cursor-pointer"
          >
            <div className="h-40 relative bg-slate-100 dark:bg-slate-800 overflow-hidden">
              {course.thumbnailUrl ? (
                <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <img src="/assets/logo.png" alt="Logo" className="w-1/2 h-1/2 object-contain mix-blend-multiply invert hue-rotate-180 dark:mix-blend-screen dark:invert-0 dark:hue-rotate-0 opacity-40 grayscale" />
                </div>
              )}
              {course.category && (
                <span className="absolute top-2 left-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2 py-0.5 text-slate-800 dark:text-slate-200 text-[10px] font-bold rounded shadow-sm">
                  {course.category}
                </span>
              )}
            </div>

            <div className="p-4 flex flex-col flex-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider mb-1">Course</span>
              <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight line-clamp-2 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {course.title}
              </h3>
              
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mb-3">
                By: {course.lecturerName || "Expert Instructor"}
              </p>
              
              <div className="mt-auto flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
                {/* මෙතන Link එක වෙනුවට span එකක් දැම්මා (මොකද එළියේ Link එකක් තියෙන නිසා) */}
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
                  View Details
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default function StudentDashboard() {
  const router = useRouter();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let unsubCourses: any = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }

        // Fetch completed courses so we don't show them
        const qEnroll = query(collection(db, "enrollments"), where("studentId", "==", user.uid), where("isCompleted", "==", true));
        const enrollSnap = await getDocs(qEnroll);
        const completedCourseIds = enrollSnap.docs.map(d => d.data().courseId);

        // Fetch All Active Courses (filtered)
        const qCourses = query(collection(db, "courses"), where("status", "==", "Active"));
        unsubCourses = onSnapshot(qCourses, (snapshot) => {
          const coursesArray: any[] = [];
          snapshot.forEach((doc) => {
            if (!completedCourseIds.includes(doc.id)) {
              coursesArray.push({ id: doc.id, ...doc.data() });
            }
          });
          setCourses(coursesArray);
          setLoading(false);
        });
      } else {
        router.push("/auth");
      }
    });

    return () => { 
      unsubAuth(); 
      if (unsubCourses) unsubCourses(); 
    };
  }, [router]);

  // Derived filtered/categorized lists
  const searchedCourses = courses.filter((course) => {
    if (!searchQuery) return false; // Only show if searching
    return course.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
           course.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           course.category?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const getShuffledSlice = (array: any[], start: number, end: number) => {
    // Basic way to create different rows from the same dataset for UI demonstration
    return [...array].sort((a, b) => a.id.localeCompare(b.id)).slice(start, end);
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120]">
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}} />
      
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Top Greeting & Search Section - White Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 mb-8 shadow-sm border border-slate-200/50 dark:border-slate-800">
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl leading-tight mb-6 text-slate-900 dark:text-white">
              <span className="text-blue-600 font-medium tracking-tight">Hello {userData?.name?.split(' ')[0] || "Student"},</span>
              <br/>
              <span className="font-light">start learning to achieve your career goals.</span>
            </h1>

            {/* Suggested Search Pills (Optional, like LinkedIn) */}
            <div className="flex flex-wrap gap-2 mb-6">
              <button className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-9.21l-5.41 5.41a2 2 0 1 0 2.83 2.83l5.41-5.41a10 10 0 0 1-2.24 6.38z"/></svg>
              </button>
              {["Information Tech", "Business Mgt", "Design"].map((tag) => (
                <button 
                  key={tag}
                  onClick={() => setSearchQuery(tag)}
                  className="px-4 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                  {tag}
                </button>
              ))}
            </div>

            {/* Big Search Bar */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <span className="font-bold text-slate-400">Search</span>
                </div>
                <input 
                  type="text" 
                  placeholder="Search for courses, skills, or anything..." 
                  className="w-full pl-20 pr-4 py-4 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm md:text-base shadow-inner"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button className="w-14 h-14 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex flex-shrink-0 items-center justify-center transition border border-slate-300 dark:border-slate-700">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Content Area */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : searchQuery ? (
          /* Search Results View */
          <div className="mb-10">
            <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white">Search Results for "{searchQuery}"</h2>
            {searchedCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {searchedCourses.map((course) => (
                  // මෙතනත් div එක වෙනුවට Link එකක් දැම්මා
                  <Link 
                    key={course.id} 
                    href={`/student/course/${course.id}`}
                    className="block bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col group hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="h-40 bg-slate-100 dark:bg-slate-800 relative">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">📘</div>
                      )}
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <h3 className="font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{course.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">{course.lecturerName}</p>
                      <div className="mt-auto pt-4 flex justify-end items-center border-t border-slate-100 dark:border-slate-800 mt-3">
                        <span className="text-blue-600 text-xs font-bold group-hover:underline">View Details</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-12 text-center rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <p className="text-slate-500 dark:text-slate-400">No courses match your search.</p>
              </div>
            )}
          </div>
        ) : (
          /* Default LinkedIn-style Carousels */
          <div className="space-y-2">
            <CourseCarousel 
              title={`Top picks for ${userData?.name?.split(' ')[0] || "You"}`} 
              courses={courses.slice(0, 8)} 
              onSearch={setSearchQuery} 
            />
            
            <CourseCarousel 
              title="Learn skills related to your interests" 
              courses={getShuffledSlice(courses, 2, 10)} 
              onSearch={setSearchQuery} 
            />
            
            <CourseCarousel 
              title="New Releases" 
              courses={getShuffledSlice(courses, 4, 12)} 
              onSearch={setSearchQuery} 
            />
          </div>
        )}

      </div>
    </div>
  );
}