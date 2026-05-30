// app/(dashboard)/student/course/[courseId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { db, auth } from "../../../../../lib/firebaseConfig";
import { doc, getDoc, collection, addDoc, query, where, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Swal from "sweetalert2";
import Link from "next/link";

export default function StudentCourseView() {
  const params = useParams();
  const courseId = params.courseId as string;
  const router = useRouter();
  
  const [course, setCourse] = useState<any>(null);
  const [lecturerData, setLecturerData] = useState<any>(null);
  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // Check Enrollment
        const qEnroll = query(collection(db, "enrollments"), where("studentId", "==", user.uid), where("courseId", "==", courseId));
        const enrollSnap = await getDocs(qEnroll);
        if (!enrollSnap.empty) {
          setIsEnrolled(true);
        }
      } else {
        router.push("/auth");
      }
      
      // Fetch Course Details
      const docRef = doc(db, "courses", courseId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const courseData = snap.data();
        setCourse(courseData);
        
        // Fetch Lecturer Details if lecturerId exists (or just use what's in courseData)
        if (courseData.lecturerId) {
          const lecRef = doc(db, "users", courseData.lecturerId);
          const lecSnap = await getDoc(lecRef);
          if (lecSnap.exists()) {
            setLecturerData(lecSnap.data());
          }
        }
      }
      setLoading(false);
    });
    
    return () => unsubAuth();
  }, [courseId, router]);

  const handleEnroll = async () => {
    if (!currentUser) return;
    
    try {
        await addDoc(collection(db, "enrollments"), {
            studentId: currentUser.uid,
            courseId: courseId,
            courseTitle: course.title,
            enrolledAt: new Date(),
        });

        setIsEnrolled(true);
        Swal.fire({
          title: "Successfully Enrolled!",
          text: "You can now access the full course materials.",
          icon: "success",
          confirmButtonColor: "#2563EB",
          confirmButtonText: "Start Learning Now"
        }).then(() => {
            router.push(`/student/my-learning/${courseId}`);
        });
    } catch (error) {
        Swal.fire("Error", "Something went wrong during enrollment!", "error");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120] flex items-center justify-center">
        <div className="text-center text-slate-500">Course not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120] pb-20">
      {/* Hero Banner Area */}
      <div className="bg-slate-900 text-white border-b border-slate-800 relative overflow-hidden">
        {/* Background Blur Image */}
        {course.thumbnailUrl && (
          <div className="absolute inset-0 z-0">
            <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover opacity-20 blur-2xl" />
            <div className="absolute inset-0 bg-slate-900/80"></div>
          </div>
        )}
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10 flex flex-col md:flex-row gap-10 items-center">
          <div className="w-full md:w-1/3 flex-shrink-0">
            <div className="bg-slate-800 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 aspect-video relative">
              {course.thumbnailUrl ? (
                <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                  <img src="/assets/logo.png" alt="Logo" className="w-1/2 h-1/2 object-contain mix-blend-screen opacity-50 grayscale" />
                </div>
              )}
            </div>
          </div>
          
          <div className="w-full md:w-2/3 space-y-4">
            <div className="inline-block px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full text-xs font-bold uppercase tracking-wider">
              {course.category || "Course"}
            </div>
            <h1 className="text-3xl md:text-5xl font-black leading-tight">{course.title}</h1>
            <p className="text-slate-300 text-lg max-w-2xl leading-relaxed">{course.description}</p>
            
            <div className="flex items-center gap-4 pt-4">
              {course.lecturerImage ? (
                <img src={course.lecturerImage} alt={course.lecturerName} className="w-12 h-12 rounded-full border-2 border-slate-700 object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center font-bold">
                  {course.lecturerName?.charAt(0) || "I"}
                </div>
              )}
              <div>
                <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Instructor</p>
                <p className="font-medium text-white">{course.lecturerName || "Expert Instructor"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col lg:flex-row gap-8">
        
        {/* Main Content Column */}
        <div className="flex-1 space-y-8">
          
          {/* Tabs */}
          <div className="flex border-b border-slate-300 dark:border-slate-800">
            <button 
              onClick={() => setActiveTab("overview")} 
              className={`pb-4 px-4 font-bold text-lg transition-colors ${activeTab === "overview" ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setActiveTab("content")} 
              className={`pb-4 px-4 font-bold text-lg transition-colors ${activeTab === "content" ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
            >
              Course Content
            </button>
            <button 
              onClick={() => setActiveTab("instructor")} 
              className={`pb-4 px-4 font-bold text-lg transition-colors ${activeTab === "instructor" ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
            >
              Instructor
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 shadow-sm border border-slate-200 dark:border-slate-800 min-h-[400px]">
            
            {activeTab === "overview" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">About this course</h3>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">{course.description}</p>
                </div>
                
                <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">What you'll learn</h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {course.whatYouWillLearn && course.whatYouWillLearn.length > 0 ? (
                      course.whatYouWillLearn.map((item: string, index: number) => (
                        <li key={index} className="flex items-start gap-3 text-slate-600 dark:text-slate-400">
                          <svg className="w-5 h-5 text-green-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                          {item}
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-500 italic">No learning outcomes specified yet.</li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "content" && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-between items-end mb-6">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">Syllabus Overview</h3>
                  <span className="text-sm font-medium text-slate-500">{course.syllabus?.length || 0} Sections</span>
                </div>
                
                {course.syllabus && course.syllabus.length > 0 ? (
                  <div className="space-y-4">
                    {course.syllabus.map((section: any, index: number) => (
                      <div key={section.id} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                        <div className="bg-slate-50 dark:bg-slate-800 p-4 font-bold text-slate-900 dark:text-white flex justify-between items-center">
                          <span>Section {index + 1}: {section.title}</span>
                          <span className="text-xs font-normal text-slate-500">{section.lessons?.length || 0} lessons</span>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                          {section.lessons && section.lessons.length > 0 ? (
                            section.lessons.map((lesson: any, lIdx: number) => (
                              <div key={lesson.id} className="p-4 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4V8z"/></svg>
                                <span className="font-medium">{lIdx + 1}. {lesson.title}</span>
                              </div>
                            ))
                          ) : (
                            <div className="p-4 text-sm text-slate-400 italic">No lessons in this section yet.</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 text-slate-500">
                    Syllabus content is currently being prepared.
                  </div>
                )}
              </div>
            )}

            {activeTab === "instructor" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex flex-col sm:flex-row gap-6 items-start">
                  {course.lecturerImage ? (
                    <img src={course.lecturerImage} alt={course.lecturerName} className="w-32 h-32 rounded-full object-cover shadow-md border-4 border-white dark:border-slate-800" />
                  ) : (
                    <div className="w-32 h-32 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-4xl font-black text-slate-400 shadow-md border-4 border-white dark:border-slate-800">
                      {course.lecturerName?.charAt(0) || "I"}
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white">{course.lecturerName}</h3>
                    <p className="text-blue-600 dark:text-blue-400 font-bold tracking-wider text-sm uppercase">Course Instructor</p>
                    
                    <p className="text-slate-600 dark:text-slate-400 pt-3 leading-relaxed max-w-2xl">
                      {lecturerData?.qualifications || lecturerData?.bio || "A passionate educator dedicated to helping students achieve their career goals. Follow along in this course to gain deep insights and practical skills from an industry professional."}
                    </p>
                  </div>
                </div>
              </div>
            )}
            
          </div>
        </div>
        
        {/* Right Action Column */}
        <div className="w-full lg:w-96 flex-shrink-0">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 sticky top-24">
            
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Start Learning Today</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Join this course and master the skills.</p>
            </div>
            
            {isEnrolled ? (
              <div className="space-y-4">
                <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 p-4 rounded-xl text-center border border-green-200 dark:border-green-800/30">
                  <span className="font-bold flex items-center justify-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                    You are enrolled
                  </span>
                </div>
                <button 
                  onClick={() => router.push(`/student/my-learning/${courseId}`)}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 font-black py-4 rounded-xl shadow-lg transition-all flex justify-center items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Continue Learning
                </button>
              </div>
            ) : (
              <button 
                onClick={handleEnroll}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all transform hover:-translate-y-1"
              >
                Enroll Now
              </button>
            )}
            
            <div className="mt-8 space-y-4 text-sm text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>Full lifetime access</span>
              </div>
              <div className="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                <span>Access on mobile and TV</span>
              </div>
              <div className="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>Certificate of completion</span>
              </div>
            </div>

          </div>
        </div>
      </div>
      
    </div>
  );
}