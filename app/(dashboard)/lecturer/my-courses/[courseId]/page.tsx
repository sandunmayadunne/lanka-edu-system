// app/(dashboard)/lecturer/my-courses/[courseId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { db } from "../../../../../lib/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import Swal from "sweetalert2";

export default function CoursePlayer() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<any>(null);
  const [syllabus, setSyllabus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Player state
  const [activeLesson, setActiveLesson] = useState<any | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("Overview");

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qIndex: number]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Reset quiz state when active lesson changes
  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  }, [activeLesson]);

  // Sidebar toggle for mobile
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
          
          // Set initial active lesson
          if (data.syllabus && data.syllabus.length > 0) {
            const firstSection = data.syllabus[0];
            setActiveSectionId(firstSection.id);
            if (firstSection.lessons && firstSection.lessons.length > 0) {
              setActiveLesson(firstSection.lessons[0]);
            }
          }
        } else {
          Swal.fire("Not Found", "Course not found!", "error");
          router.push("/lecturer/my-courses");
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
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-700/50 flex justify-between items-center bg-[#1F2226]">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            Contents
          </h2>
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>✕</button>
        </div>

        {/* Sections & Lessons */}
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
                          <svg className={`w-4 h-4 ${lesson.type === 'Video' ? 'text-gray-500 group-hover:text-gray-300' : lesson.type === 'Quiz' ? 'text-purple-500' : 'text-emerald-500'}`} fill="currentColor" viewBox="0 0 20 20">
                            {lesson.type === 'Video' ? (
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                            ) : lesson.type === 'Quiz' ? (
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                            ) : (
                              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                            )}
                          </svg>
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
        
        {/* Mobile Header */}
        <div className="md:hidden bg-[#111827] text-white p-3 flex items-center justify-between">
          <button onClick={() => setIsSidebarOpen(true)} className="flex items-center gap-2 text-sm font-medium">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            Course Contents
          </button>
          <Link href="/lecturer/my-courses" className="text-gray-400 hover:text-white text-sm">Exit Player</Link>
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
              <div className="w-full h-full absolute inset-0 bg-white dark:bg-[#111827] overflow-y-auto custom-scrollbar-dark p-6 md:p-10">
                <div className="max-w-3xl mx-auto">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 p-2 rounded-lg"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg></span>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{activeLesson.title}</h2>
                  </div>
                  
                  <div className="space-y-8">
                    {activeLesson.questions?.map((q: any, qIndex: number) => (
                      <div key={qIndex} className="bg-gray-50 dark:bg-[#1A1D20] p-6 rounded-xl border border-gray-200 dark:border-gray-800">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                          <span className="text-gray-500 mr-2">{qIndex + 1}.</span> 
                          {q.questionText}
                        </h3>
                        <div className="space-y-3">
                          {q.options.map((opt: string, optIndex: number) => {
                            const isSelected = selectedAnswers[qIndex] === optIndex;
                            const isCorrect = q.correctAnswerIndex === optIndex;
                            const showSuccess = quizSubmitted && isCorrect;
                            const showFailure = quizSubmitted && isSelected && !isCorrect;

                            return (
                              <label key={optIndex} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${quizSubmitted ? (showSuccess ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : showFailure ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800' : 'bg-white border-gray-200 dark:bg-[#111827] dark:border-gray-700 opacity-50') : (isSelected ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' : 'bg-white border-gray-200 hover:border-blue-300 dark:bg-[#111827] dark:border-gray-700')}`}>
                                <input 
                                  type="radio" 
                                  name={`question-${qIndex}`} 
                                  disabled={quizSubmitted}
                                  checked={isSelected}
                                  onChange={() => setSelectedAnswers({...selectedAnswers, [qIndex]: optIndex})}
                                  className="mt-1 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                />
                                <span className={`flex-1 ${showSuccess ? 'text-green-800 dark:text-green-300 font-medium' : showFailure ? 'text-red-800 dark:text-red-300 font-medium' : 'text-gray-700 dark:text-gray-300'}`}>{opt}</span>
                                {quizSubmitted && showSuccess && <span className="text-green-500 text-xl font-bold">✓</span>}
                                {quizSubmitted && showFailure && <span className="text-red-500 text-xl font-bold">✕</span>}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
                    {!quizSubmitted ? (
                      <button 
                        onClick={() => setQuizSubmitted(true)}
                        disabled={Object.keys(selectedAnswers).length < (activeLesson.questions?.length || 0)}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-8 py-3 rounded-lg font-bold transition shadow-md"
                      >
                        Submit Answers
                      </button>
                    ) : (
                      <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                        <p className="font-bold text-blue-800 dark:text-blue-300">
                          You scored {Object.entries(selectedAnswers).filter(([qIndex, aIndex]) => activeLesson.questions[Number(qIndex)].correctAnswerIndex === aIndex).length} out of {activeLesson.questions?.length}
                        </p>
                        <button onClick={() => { setQuizSubmitted(false); setSelectedAnswers({}); }} className="text-blue-600 dark:text-blue-400 font-bold hover:underline">Retake Quiz</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full h-full absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-white p-8 text-center">
                <svg className="w-16 h-16 text-blue-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                <h3 className="text-xl font-bold mb-2">{activeLesson.title}</h3>
                <p className="text-gray-400 mb-6">This is a document or external link lesson.</p>
                <a href={activeLesson.url} target="_blank" rel="noopener noreferrer" className="bg-blue-600 hover:bg-blue-700 px-6 py-2.5 rounded-lg font-medium transition shadow-lg">
                  Open Resource in New Tab
                </a>
              </div>
            )
          ) : (
            <div className="w-full h-full absolute inset-0 flex items-center justify-center bg-gray-900 text-gray-500">
              <p>Select a lesson from the menu to start learning.</p>
            </div>
          )}
        </div>

        {/* Course Info Tabs */}
        <div className="flex-1 bg-white dark:bg-[#0F1523]">
          
          <div className="border-b border-gray-200 dark:border-gray-800 px-6 flex justify-between items-end">
            <div className="flex gap-8">
              {['Overview', 'Notebook', 'Transcript'].map(tab => (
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
            
            {/* Desktop Exit Button */}
            <div className="hidden md:block pb-3">
              <Link href="/lecturer/my-courses" className="text-sm font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition flex items-center gap-1">
                <span>✕</span> Exit Course
              </Link>
            </div>
          </div>

          <div className="p-6 md:p-8 max-w-4xl">
            {activeTab === 'Overview' && (
              <div className="animate-fadeIn">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">{course.title}</h1>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="md:col-span-2 space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-gray-200 uppercase tracking-wider mb-3">About this course</h3>
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{course.description}</p>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                      <span className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded text-sm font-medium">Category: {course.category}</span>
                      <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded text-sm font-medium border border-blue-100 dark:border-blue-800">Status: {course.status}</span>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-gray-200 uppercase tracking-wider mb-3">Instructor</h3>
                      <div className="flex items-start gap-4 bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-700/50">
                        {course.lecturerImage ? (
                          <img src={course.lecturerImage} alt="" className="w-12 h-12 rounded-full object-cover shadow-sm" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xl">
                            {course.lecturerName?.charAt(0) || "L"}
                          </div>
                        )}
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-white">{course.lecturerName || "Instructor"}</h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{course.lecturerQualifications || "Lecturer"}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {activeTab === 'Notebook' && (
              <div className="animate-fadeIn py-10 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300">Take notes while watching</h3>
                <p className="text-gray-500 dark:text-gray-500 mt-2">Notebook feature is coming soon.</p>
              </div>
            )}

            {activeTab === 'Transcript' && (
              <div className="animate-fadeIn py-10 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300">Video Transcript</h3>
                <p className="text-gray-500 dark:text-gray-500 mt-2">Transcripts are auto-generated and will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
