// app/(dashboard)/admin/manage-courses/[courseId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { db } from "../../../../../lib/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import Swal from "sweetalert2";

export default function AdminCourseViewer() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<any>(null);
  const [syllabus, setSyllabus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeLesson, setActiveLesson] = useState<any | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("Overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const docRef = doc(db, "courses", courseId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCourse(data);
          setSyllabus(data.syllabus || []);
          
          if (data.syllabus && data.syllabus.length > 0) {
            const firstSection = data.syllabus[0];
            setActiveSectionId(firstSection.id);
            if (firstSection.lessons && firstSection.lessons.length > 0) {
              setActiveLesson(firstSection.lessons[0]);
            }
          }
        } else {
          Swal.fire("Not Found", "Course not found!", "error");
          router.push("/admin/manage-courses");
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [courseId, router]);

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    if (url.includes("youtube.com/watch")) {
      return url.replace("watch?v=", "embed/").split("&")[0];
    } else if (url.includes("youtu.be/")) {
      return url.replace("youtu.be/", "youtube.com/embed/");
    }
    return url;
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] -m-4 lg:-m-10 bg-gray-50 overflow-hidden">
      
      {/* Sidebar - Contents */}
      <div className={`md:w-80 lg:w-96 bg-[#1A1D20] text-gray-300 flex flex-col transition-all duration-300 absolute md:relative z-40 h-full ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        
        <div className="p-4 border-b border-gray-700/50 flex justify-between items-center bg-[#1F2226]">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            Course Contents
          </h2>
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>✕</button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar-dark">
          {syllabus.map((section, index) => (
            <div key={section.id} className="border-b border-gray-700/50">
              <button 
                className="w-full text-left p-4 bg-[#23262A] hover:bg-[#2A2D31] flex justify-between items-center transition-colors focus:outline-none"
                onClick={() => setActiveSectionId(activeSectionId === section.id ? null : section.id)}
              >
                <div>
                  <span className="text-xs text-gray-400 uppercase tracking-wider font-bold">Section {index + 1}</span>
                  <h3 className="font-semibold text-white mt-1 pr-4 leading-tight">{section.title}</h3>
                </div>
                <svg className={`w-5 h-5 transition-transform ${activeSectionId === section.id ? 'rotate-180 text-blue-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>

              <div className={`overflow-hidden transition-all ${activeSectionId === section.id ? 'max-h-[1000px] bg-[#1A1D20]' : 'max-h-0'}`}>
                {section.lessons.map((lesson: any) => {
                  const isActive = activeLesson?.id === lesson.id;
                  return (
                    <button 
                      key={lesson.id}
                      onClick={() => setActiveLesson(lesson)}
                      className={`w-full text-left px-5 py-3 flex gap-3 group transition-colors focus:outline-none border-l-4 ${isActive ? 'bg-[#293547] border-blue-500' : 'hover:bg-[#23262A] border-transparent'}`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {isActive ? (
                          <div className="w-4 h-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                          </div>
                        ) : (
                          <span className="text-gray-500 group-hover:text-gray-300 text-sm">
                            {lesson.type === 'Video' ? '🎥' : lesson.type === 'Quiz' ? '❓' : '📄'}
                          </span>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm leading-snug ${isActive ? 'text-white font-medium' : 'text-gray-400 group-hover:text-gray-300'}`}>
                          {lesson.title}
                        </p>
                        <p className={`text-xs mt-1 ${isActive ? 'text-blue-300' : 'text-gray-600'}`}>{lesson.type}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-y-auto bg-white dark:bg-[#0B1120]">
        
        <div className="md:hidden bg-[#111827] text-white p-3 flex items-center justify-between">
          <button onClick={() => setIsSidebarOpen(true)} className="flex items-center gap-2 text-sm font-medium">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            Course Contents
          </button>
          <Link href="/admin/manage-courses" className="text-gray-400 hover:text-white text-sm">Exit</Link>
        </div>

        {/* Video Player */}
        <div className="w-full bg-black aspect-video relative">
          {activeLesson ? (
            activeLesson.type === 'Video' ? (
              <iframe 
                src={`${getEmbedUrl(activeLesson.url)}?autoplay=1`}
                className="w-full h-full absolute inset-0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
              ></iframe>
            ) : activeLesson.type === 'Quiz' ? (
              <div className="w-full h-full absolute inset-0 bg-white dark:bg-[#111827] flex items-center justify-center p-6 text-center">
                <div>
                  <span className="text-5xl mb-4 block">❓</span>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{activeLesson.title}</h3>
                  <p className="text-gray-500 mt-2">This is a quiz module. Admin preview only shows content structure.</p>
                </div>
              </div>
            ) : (
              <div className="w-full h-full absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-white p-8 text-center">
                <span className="text-5xl mb-4">📄</span>
                <h3 className="text-xl font-bold mb-2">{activeLesson.title}</h3>
                <a href={activeLesson.url} target="_blank" rel="noopener noreferrer" className="bg-blue-600 hover:bg-blue-700 px-6 py-2.5 rounded-lg font-medium mt-4">
                  View Document
                </a>
              </div>
            )
          ) : (
            <div className="w-full h-full absolute inset-0 flex items-center justify-center bg-gray-900 text-gray-500">
              <p>Select a lesson from the menu.</p>
            </div>
          )}
        </div>

        {/* Course Info Tabs */}
        <div className="flex-1 bg-white dark:bg-[#0F1523]">
          <div className="border-b border-gray-200 dark:border-gray-800 px-6 flex justify-between items-end">
            <div className="flex gap-8">
              {['Overview', 'Lecturer Details'].map(tab => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 font-semibold text-sm transition-colors relative ${activeTab === tab ? 'text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  {tab}
                  {activeTab === tab && (
                    <span className="absolute bottom-0 left-0 w-full h-1 bg-blue-600 rounded-t-md"></span>
                  )}
                </button>
              ))}
            </div>
            
            <div className="hidden md:block pb-3">
              {/* Back to admin courses */}
              <Link href="/admin/manage-courses" className="text-sm font-semibold bg-gray-100 dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 px-4 py-2 rounded-lg transition flex items-center gap-2">
                <span>←</span> Exit Admin Player
              </Link>
            </div>
          </div>

          <div className="p-6 md:p-8 max-w-4xl">
            {activeTab === 'Overview' && (
              <div className="animate-fadeIn">
                <div className="flex justify-between items-start">
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2 leading-tight">{course.title}</h1>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${course.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {course.status}
                  </span>
                </div>
                
                <div className="mt-6 space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-gray-200 uppercase tracking-wider mb-3">About this course</h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{course.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <span className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded text-sm font-medium">Category: {course.category}</span>
                  </div>
                </div>
              </div>
            )}
            
            {activeTab === 'Lecturer Details' && (
              <div className="animate-fadeIn">
                <div className="flex items-start gap-4 bg-gray-50 dark:bg-slate-800/50 p-6 rounded-xl border border-gray-100 dark:border-slate-700/50">
                  {course.lecturerImage ? (
                    <img src={course.lecturerImage} alt="" className="w-16 h-16 rounded-full object-cover shadow-sm" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-2xl">
                      {course.lecturerName?.charAt(0) || "L"}
                    </div>
                  )}
                  <div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white">{course.lecturerName || "Instructor"}</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 italic">"{course.lecturerQualifications || "Professional Educator"}"</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}