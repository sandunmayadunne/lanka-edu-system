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
          setSyllabus(data.syllabus || []);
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
      await updateDoc(doc(db, "courses", courseId), { syllabus: newSyllabus });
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

  const handleSaveLesson = async (sectionId: number) => {
    if (!lessonTitle || !lessonUrl) {
      Swal.fire("Missing Fields", "Please enter both Title and URL.", "warning");
      return;
    }

    const newSyllabus = syllabus.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          lessons: [...sec.lessons, { id: Date.now(), title: lessonTitle, url: lessonUrl, type: lessonType }]
        };
      }
      return sec;
    });

    await updateDatabaseSyllabus(newSyllabus);
    setLessonTitle(""); setLessonUrl(""); setActiveSectionId(null);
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
            <p className="text-gray-400 text-sm mt-1">
              Status: <span className={`font-bold ${course.status === "Active" ? "text-green-400" : course.status === "Pending" ? "text-yellow-400" : "text-gray-400"}`}>{course.status}</span>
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
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Course Syllabus & Curriculum</h2>
          </div>
          <button onClick={handleAddSection} className="bg-[#111827] hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2">
            <span>+</span> Add Section
          </button>
        </div>

        <div className="space-y-6">
          {syllabus.length === 0 ? (
            <div className="text-center p-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <span className="text-4xl">📂</span>
              <h3 className="font-bold text-gray-700 mt-3">No content added yet</h3>
            </div>
          ) : (
            syllabus.map((section, index) => (
              <div key={section.id} className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center group">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <span className="bg-[#1D4ED8] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">{index + 1}</span>
                    {section.title}
                  </h3>
                  <button onClick={() => handleDeleteSection(section.id)} className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition text-sm font-bold">
                    Delete Section
                  </button>
                </div>

                <div className="p-4 space-y-3 bg-white">
                  {section.lessons.map((lesson: any, lIndex: number) => (
                    <div key={lesson.id} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg hover:border-blue-200 transition">
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{lesson.type === "Video" ? "🎥" : "📄"}</span>
                        <span className="font-medium text-gray-700 text-sm">{lIndex + 1}. {lesson.title}</span>
                      </div>
                      
                      {/* 3. In-page Preview Button */}
                      <button 
                        onClick={() => setPreviewLink(lesson.url)} 
                        className="text-xs text-[#1D4ED8] font-bold hover:bg-blue-100 bg-blue-50 px-4 py-2 rounded-md transition flex items-center gap-2"
                      >
                        ▶ Preview
                      </button>
                    </div>
                  ))}

                  {activeSectionId === section.id ? (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-gray-700 mb-1">Lesson Title</label>
                          <input type="text" placeholder="e.g., What is Python?" className="w-full border p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Type</label>
                          <select className="w-full border p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white" value={lessonType} onChange={(e) => setLessonType(e.target.value)}>
                            <option value="Video">Video Link (YouTube)</option>
                            <option value="Document">Doc Link (G-Drive)</option>
                          </select>
                        </div>
                        <div className="md:col-span-1">
                          <label className="block text-xs font-bold text-gray-700 mb-1">URL Link</label>
                          <input type="url" placeholder="https://youtube.com/..." className="w-full border p-2 rounded outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={lessonUrl} onChange={(e) => setLessonUrl(e.target.value)} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleSaveLesson(section.id)} className="bg-[#1D4ED8] text-white text-xs font-bold px-4 py-2 rounded-md hover:bg-blue-800 transition">Save Lesson</button>
                        <button onClick={() => setActiveSectionId(null)} className="bg-gray-200 text-gray-700 text-xs font-bold px-4 py-2 rounded-md hover:bg-gray-300 transition">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => { setActiveSectionId(section.id); setLessonTitle(""); setLessonUrl(""); setLessonType("Video"); }} className="text-[#1D4ED8] text-sm font-bold mt-2 hover:underline flex items-center gap-1 p-2">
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