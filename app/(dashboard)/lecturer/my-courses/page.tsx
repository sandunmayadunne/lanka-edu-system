// app/(dashboard)/lecturer/my-courses/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function MyCoursesPlayer() {
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const q = query(collection(db, "courses"), where("lecturerId", "==", user.uid));
        const unsubCourses = onSnapshot(q, (snapshot) => {
          const coursesArray: any[] = [];
          snapshot.forEach((doc) => {
            coursesArray.push({ id: doc.id, ...doc.data() });
          });
          // Sort by creation date
          coursesArray.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
          setMyCourses(coursesArray);
          setLoading(false);
        });
        return () => unsubCourses();
      } else {
        router.push("/auth");
      }
    });
    return () => unsubscribe();
  }, [router]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 border-t-4 border-[#1D4ED8] transition-colors duration-300">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Courses 🎓</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Select a course to view its content as a student would.</p>
        </div>
      </div>

      {myCourses.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col items-center justify-center text-center">
          <span className="text-6xl mb-4">📂</span>
          <h3 className="text-xl font-bold text-gray-700 dark:text-slate-200">No Courses Available</h3>
          <p className="text-gray-500 dark:text-slate-400 mt-2 max-w-md">You haven't created any courses yet. Go to the Course Builder to get started.</p>
          <Link href="/lecturer/course-builder" className="mt-6 bg-[#1D4ED8] hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-bold transition">
            Go to Course Builder
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myCourses.map((course) => (
            <div key={course.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden hover:shadow-lg transition-all group flex flex-col h-full">
              <div className="h-48 w-full bg-gray-100 dark:bg-slate-800 relative overflow-hidden">
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700">
                    <span className="text-4xl">📘</span>
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${course.status === 'Draft' ? 'bg-gray-800/90 text-white' : course.status === 'Pending' ? 'bg-yellow-500/90 text-white' : course.status === 'Deactivated' ? 'bg-red-500/90 text-white' : 'bg-green-500/90 text-white'}`}>
                    {course.status}
                  </span>
                </div>
              </div>
              
              <div className="p-5 flex flex-col flex-1">
                <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 uppercase tracking-wider mb-2">{course.category}</span>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2 line-clamp-2" title={course.title}>{course.title}</h3>
                <p className="text-gray-500 dark:text-slate-400 text-sm line-clamp-2 flex-1">{course.description}</p>
                
                <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800">
                  <Link 
                    href={`/lecturer/my-courses/${course.id}`} 
                    className="w-full bg-[#111827] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2"
                  >
                    <span>▶</span> Enter Course Player
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
