// app/(dashboard)/lecturer/course-builder/[courseId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { db } from "../../../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import Swal from "sweetalert2";
import Link from "next/link";

export default function SyllabusBuilder() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<any>(null);
  const [syllabus, setSyllabus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonUrl, setLessonUrl] = useState("");
  const [lessonType, setLessonType] = useState("Video");

  // Quiz Builder State
  const [quizQuestions, setQuizQuestions] = useState([{ questionText: "", options: ["", ""], correctAnswerIndex: 0 }]);

  // Video Preview Modal State
  const [previewLink, setPreviewLink] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const docRef = doc(db, "courses", courseId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCourse(data);
          
          const syllabusData = data.hasPendingUpdate && data.pendingUpdates?.syllabus 
            ? data.pendingUpdates.syllabus 
            : data.syllabus || [];
          setSyllabus(syllabusData);
        } else {
          Swal.fire("Not Found", "Course not found!", "error");
          router.push("/lecturer/course-builder");
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [courseId, router]);

  const updateDatabaseSyllabus = async (newSyllabus: any[]) => {
    try {
      if (course.status === "Active") {
        const newPendingUpdates = {
          ...(course.pendingUpdates || {}),
          syllabus: newSyllabus
        };
        await updateDoc(doc(db, "courses", courseId), {
          hasPendingUpdate: true,
          pendingUpdates: newPendingUpdates
        });
        setCourse({
          ...course,
          hasPendingUpdate: true,
          pendingUpdates: newPendingUpdates
        });
        Swal.fire({
          title: "Update Pending",
          text: "Syllabus changes saved as a pending update for admin review.",
          icon: "info",
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 3000
        });
      } else {
        await updateDoc(doc(db, "courses", courseId), { syllabus: newSyllabus });
      }
      setSyllabus(newSyllabus);
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Could not save changes.", "error");
    }
  };

  const handleAddSection = async () => {
    const { value: sectionTitle } = await Swal.fire({
      title: "Add New Section",
      input: "text",
      inputLabel: "Section Title (e.g., Week 1: Introduction)",
      inputPlaceholder: "Enter title...",
      showCancelButton: true,
      confirmButtonColor: "#1D4ED8",
      inputValidator: (value) => {
        if (!value) return "You need to write something!";
      }
    });

    if (sectionTitle) {
      const newSection = { id: Date.now(), title: sectionTitle, lessons: [] };
      const newSyllabus = [...syllabus, newSection];
      await updateDatabaseSyllabus(newSyllabus);
      Swal.fire("Added!", "New section has been added.", "success");
    }
  };

  const handleAddQuestion = () => {
    setQuizQuestions([...quizQuestions, { questionText: "", options: ["", ""], correctAnswerIndex: 0 }]);
  };

  const handleUpdateQuestion = (qIndex: number, field: string, value: any) => {
    const updated = [...quizQuestions];
    (updated[qIndex] as any)[field] = value;
    setQuizQuestions(updated);
  };

  const handleAddOption = (qIndex: number) => {
    const updated = [...quizQuestions];
    if (updated[qIndex].options.length < 4) {
      updated[qIndex].options.push("");
      setQuizQuestions(updated);
    }
  };

  const handleUpdateOption = (qIndex: number, optIndex: number, value: string) => {
    const updated = [...quizQuestions];
    updated[qIndex].options[optIndex] = value;
    setQuizQuestions(updated);
  };

  const handleSaveLesson = async (sectionId: number) => {
    if (!lessonTitle) {
      Swal.fire("Missing Fields", "Please enter a Lesson Title.", "warning");
      return;
    }

    if (lessonType !== "Quiz" && !lessonUrl) {
      Swal.fire("Missing Fields", "Please enter a URL for the content.", "warning");
      return;
    }

    if (lessonType === "Quiz") {
      const isValid = quizQuestions.every(q => q.questionText.trim() !== "" && q.options.every(o => o.trim() !== ""));
      if (!isValid) {
         Swal.fire("Incomplete Quiz", "Please fill out all question texts and options.", "warning");
         return;
      }
    }

    const newSyllabus = syllabus.map(sec => {
      if (sec.id === sectionId) {
        const newLesson: any = { id: Date.now(), title: lessonTitle, type: lessonType };
        if (lessonType === "Quiz") {
           newLesson.questions = quizQuestions;
        } else {
           newLesson.url = lessonUrl;
        }
        return {
          ...sec,
          lessons: [...sec.lessons, newLesson]
        };
      }
      return sec;
    });

    await updateDatabaseSyllabus(newSyllabus);
    setLessonTitle(""); setLessonUrl(""); setActiveSectionId(null); setLessonType("Video");
    setQuizQuestions([{ questionText: "", options: ["", ""], correctAnswerIndex: 0 }]);
  };

  const handleDeleteSection = async (sectionId: number) => {
    const result = await Swal.fire({
      title: "Delete Section?",
      text: "All lessons inside this section will be removed!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33"
    });

    if (result.isConfirmed) {
      const newSyllabus = syllabus.filter(sec => sec.id !== sectionId);
      await updateDatabaseSyllabus(newSyllabus);
    }
  };

  // 1. Publish Course -> Pending Approval wiyuthu wima
  const handlePublishCourse = async () => {
    if (syllabus.length === 0) {
      Swal.fire("Empty Course", "Please add at least one section and lesson before publishing.", "warning");
      return;
    }

    try {
      await updateDoc(doc(db, "courses", courseId), {
        status: "Pending" // Draft -> Pending walata maru wenawa
      });
      setCourse({ ...course, status: "Pending" });
      Swal.fire("Sent for Review!", "Your course has been sent to the Admin for approval.", "success");
    } catch (error) {
      Swal.fire("Error", "Could not submit course.", "error");
    }
  };

  // 2. YouTube Link eka Embed link ekata harawana function eka
  const getEmbedUrl = (url: string) => {
    if (url.includes("youtube.com/watch")) {
      return url.replace("watch?v=", "embed/").split("&")[0]; // parameters ain karanawa
    } else if (url.includes("youtu.be/")) {
      return url.replace("youtu.be/", "youtube.com/embed/");
    }
    return url;
  };

  if (loading) return <div className="p-10 text-center font-bold text-gray-500">Loading Course Engine...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 relative">
      
      {/* Video Preview Modal (Link eka click kalama page ekema load wenna) */}
      {previewLink && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl overflow-hidden w-full max-w-4xl shadow-2xl flex flex-col">
            <div className="bg-[#111827] p-4 flex justify-between items-center text-white">
              <h3 className="font-bold">Content Preview</h3>
              <button onClick={() => setPreviewLink(null)} className="text-gray-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            <div className="w-full aspect-video bg-gray-900">
              <iframe 
                src={getEmbedUrl(previewLink)} 
                className="w-full h-full" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-4 mb-4">
        <Link href="/lecturer/course-builder" className="text-gray-500 hover:text-[#1D4ED8] font-bold transition flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-100">
          <span>←</span> Back to Courses
        </Link>
      </div>

      {/* Course Header */}
      <div className="bg-[#111827] rounded-xl p-6 md:p-8 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6 border-b-4 border-[#1D4ED8]">
        <div className="flex items-center gap-6">
          {course.thumbnailUrl ? (
            <img src={course.thumbnailUrl} alt="Thumbnail" className="w-24 h-24 rounded-lg object-cover border-2 border-gray-600 shadow-md" />
          ) : (
            <div className="w-24 h-24 bg-gray-700 rounded-lg flex items-center justify-center text-3xl">📘</div>
          )}
          <div>
            <span className="bg-[#1D4ED8] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">{course.category}</span>
            <h1 className="text-2xl md:text-3xl font-bold mt-2">{course.title}</h1>
            <p className="text-gray-400 text-sm mt-1 flex items-center gap-2">
              Status: <span className={`font-bold ${course.status === "Active" ? "text-green-400" : course.status === "Pending" ? "text-yellow-400" : "text-gray-400"}`}>{course.status}</span>
              {course.hasPendingUpdate && (
                <span className="bg-blue-500 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm animate-pulse ml-2">
                  Update Pending
                </span>
              )}
            </p>
          </div>
        </div>

        {course.status === "Draft" && (
          <button onClick={handlePublishCourse} className="bg-[#1D4ED8] hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-bold shadow-md transition whitespace-nowrap">
            🚀 Submit for Approval
          </button>
        )}
        {course.status === "Pending" && (
          <span className="bg-yellow-500 text-yellow-900 px-6 py-3 rounded-lg font-bold shadow-md flex items-center gap-2">
            ⏳ Waiting Admin Approval
          </span>
        )}
      </div>

      {/* Syllabus Builder Area */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 md:p-8 transition-colors duration-300">
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Course Syllabus & Curriculum</h2>
          </div>
          <button onClick={handleAddSection} className="bg-[#111827] dark:bg-blue-600 hover:bg-gray-800 dark:hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2">
            <span>+</span> Add Section
          </button>
        </div>

        <div className="space-y-6">
          {syllabus.length === 0 ? (
            <div className="text-center p-12 bg-gray-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-700">
              <span className="text-4xl">📂</span>
              <h3 className="font-bold text-gray-700 dark:text-slate-300 mt-3">No content added yet</h3>
            </div>
          ) : (
            syllabus.map((section, index) => (
              <div key={section.id} className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm transition-colors duration-300">
                <div className="bg-gray-50 dark:bg-slate-800/50 p-4 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center group">
                  <h3 className="font-bold text-gray-800 dark:text-slate-200 flex items-center gap-2">
                    <span className="bg-[#1D4ED8] dark:bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">{index + 1}</span>
                    {section.title}
                  </h3>
                  <button onClick={() => handleDeleteSection(section.id)} className="text-red-500 hover:text-red-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition text-sm font-bold">
                    Delete Section
                  </button>
                </div>

                <div className="p-4 space-y-3 bg-white dark:bg-slate-900">
                  {section.lessons.map((lesson: any, lIndex: number) => (
                    <div key={lesson.id} className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-lg hover:border-blue-200 dark:hover:border-blue-800 transition">
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{lesson.type === "Video" ? "🎥" : lesson.type === "Quiz" ? "❓" : "📄"}</span>
                        <span className="font-medium text-gray-700 dark:text-slate-200 text-sm">{lIndex + 1}. {lesson.title}</span>
                      </div>
                      
                      {/* 3. In-page Preview Button */}
                      {lesson.type !== "Quiz" && (
                        <button 
                          onClick={() => setPreviewLink(lesson.url)} 
                          className="text-xs text-[#1D4ED8] dark:text-blue-400 font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 bg-blue-50 dark:bg-blue-900/30 px-4 py-2 rounded-md transition flex items-center gap-2"
                        >
                          ▶ Preview
                        </button>
                      )}
                    </div>
                  ))}

                  {activeSectionId === section.id ? (
                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-lg">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1">Lesson Title</label>
                          <input type="text" placeholder="e.g., What is Python?" className="w-full border border-gray-300 dark:border-slate-700 p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white" value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1">Type</label>
                          <select className="w-full border border-gray-300 dark:border-slate-700 p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white" value={lessonType} onChange={(e) => setLessonType(e.target.value)}>
                            <option value="Video">Video Link (YouTube)</option>
                            <option value="Document">Doc Link (G-Drive)</option>
                            <option value="Quiz">Interactive Quiz</option>
                          </select>
                        </div>
                        {lessonType !== "Quiz" && (
                          <div className="md:col-span-1">
                            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1">URL Link</label>
                            <input type="url" placeholder="https://youtube.com/..." className="w-full border border-gray-300 dark:border-slate-700 p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white" value={lessonUrl} onChange={(e) => setLessonUrl(e.target.value)} />
                          </div>
                        )}
                      </div>

                      {lessonType === "Quiz" && (
                        <div className="mb-4 space-y-4 border-t border-blue-200 dark:border-blue-900/50 pt-4 mt-4">
                          <h4 className="font-bold text-sm text-gray-800 dark:text-slate-200">Quiz Questions</h4>
                          {quizQuestions.map((q, qIndex) => (
                            <div key={qIndex} className="p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md shadow-sm">
                              <div className="flex justify-between items-center mb-2">
                                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">Question {qIndex + 1}</label>
                              </div>
                              <input type="text" placeholder="Enter question..." className="w-full border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 p-2 mb-3 rounded outline-none focus:ring-1 focus:ring-[#1D4ED8] text-sm text-gray-900 dark:text-white" value={q.questionText} onChange={(e) => handleUpdateQuestion(qIndex, 'questionText', e.target.value)} />
                              
                              <div className="space-y-2 pl-2">
                                {q.options.map((opt, optIndex) => (
                                  <div key={optIndex} className="flex items-center gap-2">
                                    <input type="radio" name={`correct-${qIndex}`} checked={q.correctAnswerIndex === optIndex} onChange={() => handleUpdateQuestion(qIndex, 'correctAnswerIndex', optIndex)} className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-slate-600 dark:bg-slate-800" title="Mark as correct answer" />
                                    <input type="text" placeholder={`Option ${optIndex + 1}`} className={`flex-1 border p-1.5 rounded outline-none text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-white ${q.correctAnswerIndex === optIndex ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-slate-700 focus:ring-1 focus:ring-[#1D4ED8]'}`} value={opt} onChange={(e) => handleUpdateOption(qIndex, optIndex, e.target.value)} />
                                  </div>
                                ))}
                                {q.options.length < 4 && (
                                  <button onClick={() => handleAddOption(qIndex)} className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 font-semibold ml-6">+ Add Option</button>
                                )}
                              </div>
                            </div>
                          ))}
                          <button onClick={handleAddQuestion} className="w-full py-2 border-2 border-dashed border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400 rounded-md font-bold text-sm hover:bg-blue-50 dark:hover:bg-blue-900/20 transition">+ Add Another Question</button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button onClick={() => handleSaveLesson(section.id)} className="bg-[#1D4ED8] dark:bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 transition">Save Lesson</button>
                        <button onClick={() => setActiveSectionId(null)} className="bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-300 text-xs font-bold px-4 py-2 rounded-md hover:bg-gray-300 dark:hover:bg-slate-600 transition">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => { setActiveSectionId(section.id); setLessonTitle(""); setLessonUrl(""); setLessonType("Video"); }} className="text-[#1D4ED8] dark:text-blue-400 text-sm font-bold mt-2 hover:underline flex items-center gap-1 p-2">
                      <span>+</span> Add Content Link
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}