// app/(dashboard)/student/my-learning/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db, auth } from "../../../../lib/firebaseConfig";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";

export default function MyLearning() {
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Fetch enrollments for this student
        const qEnroll = query(collection(db, "enrollments"), where("studentId", "==", user.uid));
        
        onSnapshot(qEnroll, (snapshot) => {
          const enrollments = snapshot.docs.map(d => d.data());
          const courseIds = enrollments.map(e => e.courseId);

          if (courseIds.length > 0) {
            // Fetch associated course details
            const qCourses = query(collection(db, "courses"), where("status", "==", "Active"));
            onSnapshot(qCourses, (cSnapshot) => {
              const allCourses = cSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
              
              const myCourses = enrollments.map(e => {
                  const courseData = allCourses.find(c => c.id === e.courseId);
                  return courseData ? { ...courseData, isCompleted: e.isCompleted || false } : null;
              }).filter(c => c !== null);

              setEnrolledCourses(myCourses);
              setLoading(false);
            });
          } else {
            setEnrolledCourses([]);
            setLoading(false);
          }
        });
      } else {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const inProgressCourses = enrolledCourses.filter(c => !c.isCompleted);
  const finishedCourses = enrolledCourses.filter(c => c.isCompleted);

  return (
    <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Premium Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 shadow-sm border border-slate-200/50 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              My Learning
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">
              You have <span className="font-bold text-blue-600 dark:text-blue-400">{inProgressCourses.length}</span> course{inProgressCourses.length !== 1 ? 's' : ''} in progress.
            </p>
          </div>
          
          <Link href="/student" className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold py-2.5 px-6 rounded-full transition-all border border-slate-200 dark:border-slate-700 shadow-sm text-sm flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            Explore More
          </Link>
        </div>
        
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : enrolledCourses.length === 0 ? (
          /* Empty State */
          <div className="bg-white dark:bg-slate-900 py-24 text-center rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center">
            <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M9 21V9" /></svg>
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">No Courses Yet!</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-2 mb-6 max-w-sm mx-auto font-medium">It looks like you haven't enrolled in any courses. Browse the catalog and start learning today!</p>
            <Link href="/student" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-full shadow-lg shadow-blue-500/30 transition-all hover:-translate-y-1">
              Browse Course Catalog
            </Link>
          </div>
        ) : (
          <div className="space-y-12">
            {/* In Progress Courses */}
            {inProgressCourses.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-600"></span> In Progress
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {inProgressCourses.map((course) => (
                    <div key={course.id} className="group bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:shadow-xl hover:shadow-blue-500/10 border border-slate-200/50 dark:border-slate-800 overflow-hidden transition-all duration-300 transform hover:-translate-y-1 flex flex-col cursor-pointer">
                      
                      <div className="h-44 bg-slate-100 dark:bg-slate-800 relative overflow-hidden group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-colors">
                        {course.thumbnailUrl ? (
                          <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 group-hover:scale-105 transition-transform duration-500">
                            <img src="/assets/logo.png" alt="Logo" className="w-1/2 h-1/2 object-contain mix-blend-multiply invert hue-rotate-180 dark:mix-blend-screen dark:invert-0 dark:hue-rotate-0 opacity-40 grayscale" />
                          </div>
                        )}
                        
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                          <div className="w-14 h-14 bg-white/90 dark:bg-slate-900/90 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xl pl-1">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 flex flex-col flex-1">
                        <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 tracking-wider mb-2">In Progress</span>
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg leading-snug line-clamp-2 mb-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {course.title}
                        </h3>
                        
                        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                          <Link 
                            href={`/student/course/${course.id}`}
                            className="block text-center w-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 text-slate-700 dark:text-slate-300 hover:text-white font-bold py-2.5 rounded-lg transition-colors text-sm"
                          >
                            Continue Learning
                          </Link>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Finished Courses */}
            {finishedCourses.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2 opacity-80">
                  <span className="w-3 h-3 rounded-full bg-green-500"></span> Finished Courses
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 opacity-80 hover:opacity-100 transition-opacity">
                  {finishedCourses.map((course) => (
                    <div key={course.id} className="group bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
                      
                      <div className="h-44 bg-slate-100 dark:bg-slate-800 relative overflow-hidden grayscale group-hover:grayscale-0 transition-all duration-500">
                        {course.thumbnailUrl ? (
                          <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                            <img src="/assets/logo.png" alt="Logo" className="w-1/2 h-1/2 object-contain mix-blend-multiply invert hue-rotate-180 dark:mix-blend-screen dark:invert-0 dark:hue-rotate-0 opacity-40 grayscale" />
                          </div>
                        )}
                        
                        <div className="absolute top-3 right-3 bg-green-500 text-white rounded-full p-1.5 shadow-lg">
                           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </div>
                      </div>

                      <div className="p-5 flex flex-col flex-1">
                        <span className="text-[10px] uppercase font-bold text-green-600 dark:text-green-500 tracking-wider mb-2">Completed</span>
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg leading-snug line-clamp-2 mb-4">
                          {course.title}
                        </h3>
                        
                        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                          <Link 
                            href={`/student/course/${course.id}`}
                            className="flex-1 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold h-10 rounded-lg transition-colors text-sm"
                          >
                            Review Course
                          </Link>
                          <Link 
                            href="/student/settings"
                            className="flex-shrink-0 flex items-center justify-center w-10 h-10 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 rounded-lg transition-colors"
                            title="View Certificate in Profile"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                          </Link>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            )}
            
          </div>
        )}
      </div>
    </div>
  );
}