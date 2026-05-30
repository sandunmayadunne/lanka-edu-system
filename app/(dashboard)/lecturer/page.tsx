// app/(dashboard)/lecturer/page.tsx
"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { auth, db } from "../../../lib/firebaseConfig";
import { collection, query, where, getDocs, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function LecturerDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // Stats
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalStudents: 0, // මේක දැන් මුළු සිස්ටම් එකේම students ලා ගාණ
    completedStudents: 0,
    zeroEnrollmentCount: 0
  });

  // Course Lists
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [zeroEnrollmentCourses, setZeroEnrollmentCourses] = useState<any[]>([]);

  useEffect(() => {
    let unsubCourses: any;
    let unsubStudents: any;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // 1. Fetch Total Registered Students in the System (අලුත් අප්ඩේට් එක)
        const qStudents = query(collection(db, "users"), where("role", "==", "student"));
        unsubStudents = onSnapshot(qStudents, (snapshot) => {
          setStats(prev => ({ ...prev, totalStudents: snapshot.size }));
        });

        // 2. Fetch courses owned by this lecturer
        const qCourses = query(collection(db, "courses"), where("lecturerId", "==", user.uid));
        unsubCourses = onSnapshot(qCourses, async (snapshot) => {
          const coursesList: any[] = [];
          snapshot.forEach(doc => {
            coursesList.push({ id: doc.id, ...doc.data(), enrolledCount: 0 });
          });
          
          let completedStudents = 0;
          let zeroEnrollmentCount = 0;
          const zeroCourses: any[] = [];
          
          // For each course, fetch its enrollments
          for (let i = 0; i < coursesList.length; i++) {
            const course = coursesList[i];
            const qEnrollments = query(collection(db, "enrollments"), where("courseId", "==", course.id));
            const enrollSnapshot = await getDocs(qEnrollments);
            
            const count = enrollSnapshot.size;
            course.enrolledCount = count;
            
            if (count === 0) {
              zeroEnrollmentCount++;
              zeroCourses.push(course);
            }
            
            enrollSnapshot.forEach(edoc => {
              const data = edoc.data();
              // Check if completed
              if (data.isCompleted || (data.completedLessons && data.totalModules && data.completedLessons.length >= data.totalModules)) {
                completedStudents++;
              }
            });
          }
          
          setMyCourses(coursesList);
          setZeroEnrollmentCourses(zeroCourses);
          setStats(prev => ({
            ...prev,
            totalCourses: coursesList.length,
            completedStudents,
            zeroEnrollmentCount
          }));
          setLoading(false);
        });
        
      } else {
        router.push("/auth");
      }
    });

    return () => {
      unsubAuth();
      if (unsubCourses) unsubCourses();
      if (unsubStudents) unsubStudents();
    };
  }, [router]);

  if (loading) {
    return <div className="flex justify-center py-20 text-gray-500 dark:text-slate-400">Loading Dashboard...</div>;
  }

  return (
    <div className="space-y-8 pb-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 transition-colors duration-300">
        <div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white flex items-center gap-3">
            Lecturer Portal <span className="text-2xl animate-bounce">👨‍🏫</span>
          </h1>
          <p className="text-gray-500 dark:text-slate-400 mt-2 font-medium">Manage your courses, view live student statistics, and optimize your teaching.</p>
        </div>
        <div className="mt-6 md:mt-0">
          <Link href="/lecturer/course-builder" className="bg-[#1D4ED8] hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-blue-500/30 transition-all duration-300 transform hover:-translate-y-1 flex items-center gap-2">
            <span className="text-xl">+</span> Create New Course
          </Link>
        </div>
      </div>

      {/* Lecturer Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">My Courses</h3>
            <span className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">📚</span>
          </div>
          <p className="text-4xl font-black text-gray-800 dark:text-white mt-4">{stats.totalCourses}</p>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Total Students</h3>
            <span className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">👥</span>
          </div>
          {/* මෙතන දැන් එන්නේ සිස්ටම් එකේ ඉන්න ඔක්කොම ළමයි ගාණ */}
          <p className="text-4xl font-black text-gray-800 dark:text-white mt-4">{stats.totalStudents}</p>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Completed Students</h3>
            <span className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg">🏆</span>
          </div>
          <p className="text-4xl font-black text-gray-800 dark:text-white mt-4">{stats.completedStudents}</p>
        </div>
        
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
          {stats.zeroEnrollmentCount > 0 && <div className="absolute top-0 right-0 w-2 h-full bg-amber-400 animate-pulse"></div>}
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">0 Enrollment Courses</h3>
            <span className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">⚠️</span>
          </div>
          <p className="text-4xl font-black text-gray-800 dark:text-white mt-4">{stats.zeroEnrollmentCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Manage All Courses */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 transition-colors duration-300">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <span className="text-blue-600">📊</span> Live Course Engagement
            </h2>
            <Link href="/lecturer/my-courses" className="text-sm font-bold text-[#1D4ED8] dark:text-blue-400 hover:underline">View All →</Link>
          </div>
          
          {myCourses.length === 0 ? (
            <div className="text-center py-10 text-gray-500 dark:text-slate-400">You haven't created any courses yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                    <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-800">Course Name</th>
                    <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-800">Status</th>
                    <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-800 text-center">Enrolled</th>
                    <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-800 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myCourses.slice(0, 5).map(course => (
                    <tr key={course.id} className="border-b border-gray-100 dark:border-slate-800/50 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-bold text-gray-800 dark:text-white line-clamp-2">{course.title}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          course.status === 'Active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          course.status === 'Pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                          course.status === 'Deactivated' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          'bg-gray-200 text-gray-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {course.status || "Draft"}
                        </span>
                      </td>
                      <td className="p-4 text-center font-bold text-gray-700 dark:text-slate-300">
                        {course.enrolledCount}
                      </td>
                      <td className="p-4 text-right">
                        <Link href={`/lecturer/course-builder?edit=${course.id}`} className="text-xs font-bold px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-[#1D4ED8] dark:text-blue-400 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/40 transition">
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 0 Enrollment Alerts */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 flex flex-col transition-colors duration-300">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
            <span className="text-amber-500">⚠️</span> Needs Attention
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400 mb-6">Courses with exactly 0 enrollments.</p>
          
          <div className="flex-1 overflow-y-auto">
            {zeroEnrollmentCourses.length === 0 ? (
              <div className="text-center py-10 flex flex-col items-center">
                <span className="text-4xl mb-3">🎉</span>
                <p className="text-gray-500 dark:text-slate-400 text-sm font-medium">Great job! All your courses have active students.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {zeroEnrollmentCourses.map(course => (
                  <div key={course.id} className="p-4 border border-amber-200 dark:border-amber-900/30 bg-amber-50 dark:bg-amber-900/10 rounded-xl">
                    <h4 className="font-bold text-gray-800 dark:text-white text-sm mb-1">{course.title}</h4>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 uppercase tracking-wider">{course.status || "Draft"}</span>
                      <Link href={`/lecturer/course-builder?edit=${course.id}`} className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 hover:underline">
                        Review Course →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}