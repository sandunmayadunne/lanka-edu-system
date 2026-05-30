// app/(dashboard)/student/my-learning/[courseId]/page.tsx
"use client";
import { useState, useEffect, useRef } from "react";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

const YouTubeVideoPlayer = ({ url, onEnded }: { url: string, onEnded: () => void }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const isEndedRef = useRef(false);

  useEffect(() => {
    let videoId = "";
    if (url.includes("youtube.com/watch")) {
      videoId = new URL(url).searchParams.get("v") || "";
    } else if (url.includes("youtu.be/")) {
      videoId = url.split("youtu.be/")[1]?.split("?")[0];
    } else if (url.includes("youtube.com/embed/")) {
      videoId = url.split("youtube.com/embed/")[1]?.split("?")[0];
    }

    if (!videoId || !containerRef.current) return;

    const initPlayer = () => {
      if (window.YT && window.YT.Player && containerRef.current) {
        if (playerRef.current) {
          playerRef.current.destroy();
        }
        containerRef.current.innerHTML = '<div id="yt-player-child" class="w-full h-full"></div>';
        playerRef.current = new window.YT.Player(containerRef.current.firstChild, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            modestbranding: 1,
            rel: 0
          },
          events: {
            onStateChange: (event: any) => {
              if (event.data === window.YT.PlayerState.ENDED) {
                if (!isEndedRef.current) {
                   isEndedRef.current = true;
                   onEnded();
                }
              }
            }
          }
        });
      }
    };

    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      window.onYouTubeIframeAPIReady = initPlayer;
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    } else if (!window.YT.Player) {
      const interval = setInterval(() => {
        if (window.YT.Player) {
          clearInterval(interval);
          initPlayer();
        }
      }, 100);
    } else {
      initPlayer();
    }

    return () => {
      if (playerRef.current && playerRef.current.destroy) {
        playerRef.current.destroy();
      }
    };
  }, [url, onEnded]);

  return <div ref={containerRef} className="w-full h-full" />;
};
import { useParams, useRouter } from "next/navigation";
import { auth, db } from "../../../../../lib/firebaseConfig";
import { doc, getDoc, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Swal from "sweetalert2";
import jsPDF from "jspdf";

export default function CoursePlayer() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<any>(null);
  const [syllabus, setSyllabus] = useState<any[]>([]);
  const [activeLesson, setActiveLesson] = useState<any | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [enrollmentDocId, setEnrollmentDocId] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [totalLessonsCount, setTotalLessonsCount] = useState(0);

  // Quiz State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setWrongAttempts(0);
    setQuizScore(0);
    setIsQuizCompleted(false);
    setShowAnswer(false);
  }, [activeLesson?.id]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/auth");
        return;
      }
      setCurrentUser(user);

      try {
        const qEnroll = query(
          collection(db, "enrollments"), 
          where("studentId", "==", user.uid), 
          where("courseId", "==", courseId)
        );
        const enrollSnap = await getDocs(qEnroll);
        
        if (enrollSnap.empty) {
          Swal.fire("Access Denied", "Please enroll in this course first.", "error");
          router.push(`/student/course/${courseId}`);
          return;
        }

        const enrollDoc = enrollSnap.docs[0];
        setEnrollmentDocId(enrollDoc.id);
        const enrollData = enrollDoc.data();
        setCompletedLessons(enrollData.completedLessons || []);

        const docRef = doc(db, "courses", courseId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCourse(data);
          setSyllabus(data.syllabus || []);
          
          let total = 0;
          data.syllabus?.forEach((sec: any) => {
             total += (sec.lessons?.length || 0);
          });
          setTotalLessonsCount(total);

          if (data.syllabus?.length > 0) {
            setActiveSectionId(data.syllabus[0].id);
            if (data.syllabus[0].lessons?.length > 0) {
              setActiveLesson(data.syllabus[0].lessons[0]);
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubAuth();
  }, [courseId, router]);

  const toggleComplete = async (forceComplete?: boolean) => {
    if (!activeLesson || !enrollmentDocId) return;

    let newCompleted = [...completedLessons];
    const isAlreadyCompleted = newCompleted.includes(activeLesson.id);

    if (forceComplete && isAlreadyCompleted) return;

    if (isAlreadyCompleted && !forceComplete) {
        newCompleted = newCompleted.filter(id => id !== activeLesson.id);
    } else if (!isAlreadyCompleted) {
        newCompleted.push(activeLesson.id);
    }
    
    setCompletedLessons(newCompleted);

    const isCourseCompleted = newCompleted.length === totalLessonsCount && totalLessonsCount > 0;

    await updateDoc(doc(db, "enrollments", enrollmentDocId), {
        completedLessons: newCompleted,
        isCompleted: isCourseCompleted,
        completedAt: isCourseCompleted ? new Date() : null
    });

    if (isCourseCompleted) {
        Swal.fire("Congratulations! 🎉", "You have completed this course! You can now download your certificate.", "success");
    } else if (!isAlreadyCompleted) {
        setTimeout(() => {
            moveToNextLesson();
        }, 1500);
    }
  };

  const moveToNextLesson = () => {
    if (!syllabus || !activeLesson) return;
    
    let foundCurrent = false;
    let nextLesson = null;
    let nextSectionId = null;

    for (let sIdx = 0; sIdx < syllabus.length; sIdx++) {
      const section = syllabus[sIdx];
      for (let lIdx = 0; lIdx < section.lessons.length; lIdx++) {
        const lesson = section.lessons[lIdx];
        if (foundCurrent) {
          nextLesson = lesson;
          nextSectionId = section.id;
          break;
        }
        if (lesson.id === activeLesson.id) {
          foundCurrent = true;
        }
      }
      if (nextLesson) break;
    }

    if (nextLesson) {
      setActiveSectionId(nextSectionId);
      setActiveLesson(nextLesson);
    }
  };

  const handleQuizSubmit = () => {
    if (selectedOption === null || !activeLesson || !activeLesson.questions) return;
    
    const currentQuestion = activeLesson.questions[currentQuestionIndex];
    const isCorrect = selectedOption === currentQuestion.correctAnswerIndex;

    if (isCorrect) {
      Swal.fire({
        title: "Correct!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      setQuizScore(prev => prev + 1);
      moveToNextQuestion();
    } else {
      const newAttempts = wrongAttempts + 1;
      setWrongAttempts(newAttempts);
      
      if (newAttempts >= 2) {
        setShowAnswer(true);
        Swal.fire({
          title: "Incorrect twice",
          text: `The correct answer was: ${currentQuestion.options[currentQuestion.correctAnswerIndex]}`,
          icon: "info",
          confirmButtonText: "Next Question"
        }).then(() => {
          moveToNextQuestion();
        });
      } else {
        Swal.fire({
          title: "Wrong answer",
          text: "Please think carefully and try again.",
          icon: "warning",
          confirmButtonText: "Try Again"
        });
      }
    }
  };

  const moveToNextQuestion = () => {
    if (!activeLesson || !activeLesson.questions) return;
    
    setShowAnswer(false);
    setSelectedOption(null);
    setWrongAttempts(0);
    
    if (currentQuestionIndex + 1 < activeLesson.questions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setIsQuizCompleted(true);
      if (!completedLessons.includes(activeLesson.id)) {
        toggleComplete(true);
      }
    }
  };

  const generateCertificate = () => {
    if (!course || !currentUser) return;

    const docPdf = new jsPDF({
      orientation: "landscape",
      unit: "in",
      format: "letter" // 11 x 8.5 inches
    });

    // Right Side Banner (Solid Blue to mimic gradient)
    docPdf.setFillColor(14, 165, 233); // sky-500
    docPdf.rect(7.5, 0, 3.5, 8.5, "F");

    // Left Side Content
    docPdf.setTextColor(51, 65, 85); // slate-700
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(16);
    docPdf.text("EDU SYSTEM", 1, 1);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(14);
    docPdf.text("This Certificate Is Proudly Presented To", 1, 2.5);

    docPdf.setTextColor(15, 23, 42); // slate-900
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(32);
    // If student has set a name in DB, ideal to use that, fallback to email prefix
    const studentName = currentUser.displayName || currentUser.email?.split("@")[0] || "Student";
    docPdf.text(studentName, 1, 3.2);

    docPdf.setTextColor(51, 65, 85);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(14);
    docPdf.text("For Successfully Completing Our", 1, 4.2);

    docPdf.setTextColor(15, 23, 42);
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(20);
    // Split text if it's too long
    const splitTitle = docPdf.splitTextToSize(course.title, 5.5);
    docPdf.text(splitTitle, 1, 4.8);

    docPdf.setTextColor(100, 116, 139);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(12);
    docPdf.text(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), 1, 5.8);
    
    docPdf.setFontSize(10);
    docPdf.text(`ID: ${enrollmentDocId}`, 1, 6.2);

    // Signature
    docPdf.setTextColor(15, 23, 42);
    docPdf.setFont("times", "italic");
    docPdf.setFontSize(28);
    docPdf.text("EduSystem Instructor", 1, 7.3);
    
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(10);
    docPdf.text("Course Instructor", 1, 7.7);
    docPdf.setFont("helvetica", "normal");
    docPdf.text("EduSystem Platform", 1, 7.9);

    // Right Side Content (White text)
    docPdf.setTextColor(255, 255, 255);
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(24);
    docPdf.text("EduSystem", 9.25, 3.5, { align: "center" });
    
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(16);
    docPdf.text("Course Completion", 9.25, 4.1, { align: "center" });
    docPdf.text("Certificate", 9.25, 4.4, { align: "center" });

    // Draw a simple badge on the right
    docPdf.setDrawColor(255, 255, 255);
    docPdf.setLineWidth(0.05);
    docPdf.circle(9.25, 5.8, 0.6);
    docPdf.setFontSize(20);
    docPdf.text("★", 9.25, 5.95, { align: "center" });

    docPdf.save(`${course.title.replace(/\s+/g, "_")}_Certificate.pdf`);
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    if (url.includes("youtube.com/watch")) return url.replace("watch?v=", "embed/").split("&")[0];
    if (url.includes("youtu.be/")) return url.replace("youtu.be/", "youtube.com/embed/");
    return url;
  };

  const progressPercentage = totalLessonsCount === 0 ? 0 : Math.round((completedLessons.length / totalLessonsCount) * 100);

  if (loading) return (
    <div className="h-screen bg-[#0B1120] flex items-center justify-center text-blue-500">
        <div className="w-12 h-12 border-4 border-slate-700 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-200 overflow-hidden font-sans relative">
      
      {/* Mobile Portrait Overlay (Force Landscape Request) */}
      <div className="flex sm:hidden landscape:hidden fixed inset-0 z-[100] bg-slate-950 flex-col items-center justify-center text-white p-8 text-center">
        <div className="w-24 h-24 bg-blue-600/10 rounded-full flex items-center justify-center mb-8 border border-blue-500/20 shadow-2xl shadow-blue-600/20">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500 animate-[spin_3s_linear_infinite]"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
        </div>
        <h2 className="text-3xl font-black mb-4 text-white">Rotate Your Phone</h2>
        <p className="text-slate-400 text-lg leading-relaxed mb-10 max-w-xs mx-auto">Please turn your device horizontally (landscape mode) to get the best learning experience.</p>
        <button onClick={() => router.push('/student/my-learning')} className="px-8 py-3.5 border-2 border-slate-700/50 rounded-full text-slate-300 font-bold hover:bg-slate-800 hover:text-white transition-all">Back to Courses</button>
      </div>

      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 dark:bg-black/60 backdrop-blur-sm z-20 lg:hidden transition-opacity" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        absolute lg:relative z-30
        w-80 lg:w-96 
        h-full
        bg-white dark:bg-[#131B2B] 
        transition-transform duration-300 ease-in-out
        flex flex-col border-r border-slate-200 dark:border-slate-800/50 
        shadow-2xl lg:shadow-none shrink-0
      `}>
        <div className="p-5 bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 flex justify-between items-start gap-4 shrink-0">
          <div className="flex-1">
            <h2 className="font-bold text-slate-900 dark:text-white text-base leading-snug line-clamp-2">{course?.title}</h2>
            <div className="mt-3">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Course Progress</span>
                <span className="text-blue-600 dark:text-blue-400 font-bold">{progressPercentage}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${progressPercentage}%` }}></div>
              </div>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-white transition-colors mt-1 p-1 bg-slate-200/50 hover:bg-slate-200 dark:bg-slate-800/50 dark:hover:bg-slate-800 rounded-md lg:hidden">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar pb-10">
          {syllabus.map((section, index) => (
            <div key={section.id} className="border-b border-slate-100 dark:border-slate-800/50">
              <button 
                className="w-full text-left p-4 bg-slate-50/80 dark:bg-[#1A2333] hover:bg-slate-100 dark:hover:bg-[#202B3D] transition-colors flex justify-between items-center group"
                onClick={() => setActiveSectionId(activeSectionId === section.id ? null : section.id)}
              >
                <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors leading-tight pr-4">
                  Section {index + 1}: {section.title}
                </h3>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`text-slate-400 dark:text-slate-500 transition-transform ${activeSectionId === section.id ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>
              
              {activeSectionId === section.id && (
                <div className="bg-white dark:bg-[#131B2B] divide-y divide-slate-50 dark:divide-slate-800/30">
                  {section.lessons.map((lesson: any, lIdx: number) => {
                    const isCompleted = completedLessons.includes(lesson.id);
                    const isActive = activeLesson?.id === lesson.id;
                    
                    return (
                      <button 
                        key={lesson.id}
                        onClick={() => setActiveLesson(lesson)}
                        className={`w-full text-left px-5 py-3.5 text-sm flex gap-3 transition-colors ${isActive ? 'bg-blue-50/80 dark:bg-[#1E293B] border-l-4 border-blue-600 dark:border-blue-500' : 'hover:bg-slate-50 dark:hover:bg-[#1A2333] border-l-4 border-transparent'}`}
                      >
                        <div className={`mt-0.5 shrink-0 w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${isCompleted ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                          {isCompleted && <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                        </div>
                        <div>
                          <p className={`font-medium leading-snug transition-colors ${isActive ? 'text-blue-900 dark:text-white' : isCompleted ? 'text-slate-500 dark:text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                            {lIdx + 1}. {lesson.title}
                          </p>
                          <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 block ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>{lesson.type}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative flex flex-col bg-slate-100 dark:bg-black min-w-0">
        {/* Top bar */}
        <div className="h-14 bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 flex items-center px-4 justify-between shrink-0 shadow-sm z-10">
           <div className="flex items-center gap-3">
             {!isSidebarOpen && (
               <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 text-sm font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/50 dark:hover:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors">
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
                 <span className="hidden lg:inline">Course Content</span>
               </button>
             )}
           </div>
           
           <div className="flex gap-3">
             <button onClick={() => router.push(`/student/course/${courseId}`)} className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
               Exit Course
             </button>
           </div>
        </div>

        {/* Player Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          {activeLesson ? (
            <div className="max-w-5xl mx-auto w-full p-3 lg:p-8 space-y-4 lg:space-y-6">
              
              <div className={`rounded-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 ring-1 ring-black/5 dark:ring-white/5 ${activeLesson.type === 'Video' ? 'aspect-video bg-slate-900' : 'bg-white dark:bg-slate-900'}`}>
                {activeLesson.type === 'Video' ? (
                  <YouTubeVideoPlayer 
                    url={activeLesson.url} 
                    onEnded={() => {
                      if (!completedLessons.includes(activeLesson.id)) {
                        toggleComplete(true);
                      }
                    }} 
                  />
                ) : activeLesson.type === 'Quiz' ? (
                  <div className="flex flex-col bg-white dark:bg-slate-900 p-6 sm:p-10 relative">
                    {/* Quiz Decorative Elements */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 dark:bg-blue-500/10 rounded-bl-full pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-tr-full pointer-events-none"></div>

                    {isQuizCompleted ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center animate-in fade-in zoom-in duration-500 relative z-10">
                        <div className="w-24 h-24 bg-green-50 text-green-600 dark:bg-green-500/20 dark:text-green-500 rounded-full flex items-center justify-center mb-6 border-4 border-green-100 dark:border-green-500/30 mx-auto shadow-inner">
                           <span className="text-4xl font-black">{quizScore}/{activeLesson.questions?.length}</span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Quiz Completed!</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-lg">You have successfully finished this quiz.</p>
                      </div>
                    ) : activeLesson.questions && activeLesson.questions.length > 0 ? (
                      <div className="flex flex-col relative z-10">
                         <div className="flex justify-between items-center mb-8">
                            <span className="bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-600/20 dark:text-blue-400 dark:border-blue-600/30 px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase shadow-sm">
                               Question {currentQuestionIndex + 1} of {activeLesson.questions.length}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-sm font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                               Attempts: {wrongAttempts}/2
                            </span>
                         </div>
                         <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-8 leading-snug">{activeLesson.questions[currentQuestionIndex]?.questionText}</h3>
                         
                         <div className="space-y-4">
                            {activeLesson.questions[currentQuestionIndex]?.options.map((opt: string, idx: number) => (
                               <button
                                 key={idx}
                                 onClick={() => !showAnswer && setSelectedOption(idx)}
                                 disabled={showAnswer}
                                 className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center justify-between group shadow-sm hover:shadow-md 
                                    ${selectedOption === idx 
                                      ? 'border-blue-600 bg-blue-50 dark:border-blue-500 dark:bg-blue-500/10' 
                                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500 dark:hover:bg-slate-800/80'} 
                                    ${showAnswer && idx === activeLesson.questions[currentQuestionIndex].correctAnswerIndex 
                                      ? 'border-green-500 bg-green-50 dark:bg-green-500/20 shadow-green-500/20' : ''}`}
                               >
                                 <span className={`font-medium ${selectedOption === idx || (showAnswer && idx === activeLesson.questions[currentQuestionIndex].correctAnswerIndex) ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-700 dark:text-slate-300'}`}>{opt}</span>
                                 <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${selectedOption === idx ? 'border-blue-600 bg-blue-600 dark:border-blue-500 dark:bg-blue-500' : 'border-slate-300 group-hover:border-slate-400 dark:border-slate-500 dark:group-hover:border-slate-400'}`}>
                                    {selectedOption === idx && <div className="w-2 h-2 bg-white rounded-full"></div>}
                                 </div>
                               </button>
                            ))}
                         </div>
                         
                         <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                            <button
                               onClick={handleQuizSubmit}
                               disabled={selectedOption === null || showAnswer}
                               className={`px-8 py-3.5 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2 ${selectedOption === null || showAnswer ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed shadow-none' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30 transform hover:-translate-y-1'}`}
                            >
                               <span>Submit Answer</span>
                               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            </button>
                         </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full text-slate-500 font-medium">No questions available in this quiz.</div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400 p-8 text-center bg-white dark:bg-gradient-to-b dark:from-slate-800 dark:to-slate-900 relative">
                    <div className="absolute inset-0 bg-slate-50 dark:bg-transparent pointer-events-none"></div>
                    <div className="relative z-10 flex flex-col items-center">
                      <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                      </div>
                      <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3">{activeLesson.title}</h3>
                      <p className="max-w-md text-slate-600 dark:text-slate-400 leading-relaxed">This is a document or reading lesson. Please review the materials provided by your instructor below.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Lesson Controls */}
              <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-5 lg:p-8 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-4 lg:gap-6 transition-colors">
                <div className="text-center sm:text-left">
                  <h1 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">{activeLesson.title}</h1>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Mark this lesson as complete when you are finished.</p>
                </div>
                
                <div className="flex items-center gap-3 w-full lg:w-auto">
                  <button 
                    onClick={() => toggleComplete()}
                    className={`w-full lg:w-auto flex items-center justify-center gap-3 px-8 py-3.5 rounded-xl font-bold transition-all shadow-md transform hover:-translate-y-0.5 
                      ${completedLessons.includes(activeLesson.id) 
                        ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/30' 
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700'}`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${completedLessons.includes(activeLesson.id) ? 'border-white' : 'border-slate-400 dark:border-slate-500'}`}>
                      {completedLessons.includes(activeLesson.id) && <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                    </div>
                    {completedLessons.includes(activeLesson.id) ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
              </div>

              {/* Certificate Banner (Shows when 100%) */}
              {progressPercentage === 100 && (
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-900/80 dark:to-indigo-900/80 rounded-2xl p-8 border border-blue-500/30 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-xl">
                  <div className="absolute -right-10 -top-10 text-white/10 rotate-12">
                    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                  </div>
                  <div className="relative z-10 text-center sm:text-left">
                    <h3 className="text-3xl font-black text-white mb-2">Course Completed! 🎉</h3>
                    <p className="text-blue-100 text-lg">You have successfully mastered all lessons. Claim your reward below.</p>
                  </div>
                  <button 
                    onClick={generateCertificate}
                    className="relative z-10 bg-white text-blue-700 hover:bg-slate-50 font-black px-8 py-4 rounded-xl shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-3 whitespace-nowrap"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Download Certificate
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 pt-32 p-8">
               <div className="w-24 h-24 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                 <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
               </div>
               <h3 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-2">Ready to Learn?</h3>
               <p className="text-lg text-center max-w-md">Select a lesson from the syllabus on the left to begin your journey.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}