// app/(dashboard)/lecturer/course-builder/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { collection, addDoc, query, where, onSnapshot, doc, getDoc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Swal from "sweetalert2";
import Link from "next/link";

export default function CourseBuilder() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [whatYouWillLearn, setWhatYouWillLearn] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [lecturerId, setLecturerId] = useState<string | null>(null);
  
  // Lecturer ge full details save karaganna state eka
  const [lecturerData, setLecturerData] = useState({ name: "", profileImage: "", qualifications: "" });
  
  const [myCourses, setMyCourses] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setLecturerId(user.uid);
        
        // 1. Lecturer ge profile eken Name, Image, Qualifications gannawa
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const uData = userDocSnap.data();
          setLecturerData({
            name: uData.name || "Lecturer",
            profileImage: uData.profileImage || "",
            qualifications: uData.qualifications || "Professional Educator"
          });
        }

        // 2. Lecturer ge courses tika load karanawa
        const q = query(collection(db, "courses"), where("lecturerId", "==", user.uid));
        const unsubCourses = onSnapshot(q, (snapshot) => {
          const coursesArray: any[] = [];
          snapshot.forEach((doc) => {
            coursesArray.push({ id: doc.id, ...doc.data() });
          });
          coursesArray.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
          setMyCourses(coursesArray);
        });
        return () => unsubCourses();
      }
    });
    return () => unsubscribe();
  }, []);

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fileReader = new FileReader();
      fileReader.readAsDataURL(file);
      fileReader.onload = () => resolve(fileReader.result as string);
      fileReader.onerror = (error) => reject(error);
    });
  };

  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lecturerId) return;

    if (!editingCourseId && !imageFile) {
      Swal.fire("Thumbnail Required", "Please upload a course thumbnail image.", "warning");
      return;
    }

    if (imageFile && imageFile.size > 1048576) {
      Swal.fire("Too Large", "Thumbnail image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    setLoading(true);
    try {
      let base64Image = null;
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      if (editingCourseId) {
        const courseToEdit = myCourses.find(c => c.id === editingCourseId);
        if (!courseToEdit) return;

        const updatedFields: any = {
          title,
          category,
          description,
          whatYouWillLearn: whatYouWillLearn.split('\n').map(l => l.trim()).filter(l => l !== ""),
        };
        if (base64Image) {
          updatedFields.thumbnailUrl = base64Image;
        }

        if (courseToEdit.status === "Active") {
          await updateDoc(doc(db, "courses", editingCourseId), {
            hasPendingUpdate: true,
            pendingUpdates: {
               ...(courseToEdit.pendingUpdates || {}), 
               ...updatedFields
            }
          });
          Swal.fire("Updates Submitted!", "Your changes have been saved as a Pending Update. The admin will review them before they go live.", "success");
        } else {
          await updateDoc(doc(db, "courses", editingCourseId), updatedFields);
          Swal.fire("Success!", "Course updated successfully!", "success");
        }
        
        handleCancelEdit();
      } else {
        await addDoc(collection(db, "courses"), {
          title,
          category,
          description,
          whatYouWillLearn: whatYouWillLearn.split('\n').map(l => l.trim()).filter(l => l !== ""),
          thumbnailUrl: base64Image,
          lecturerId,
          lecturerName: lecturerData.name,
          lecturerImage: lecturerData.profileImage,
          lecturerQualifications: lecturerData.qualifications,
          status: "Draft",
          createdAt: new Date(),
        });
        Swal.fire("Success!", "New course created successfully! You can now add syllabus content.", "success");
        setTitle(""); setCategory(""); setDescription(""); setWhatYouWillLearn(""); setImageFile(null);
      }
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", "Could not save the course.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEditCourse = (course: any) => {
    setEditingCourseId(course.id);
    
    // Load pending updates if they exist
    const dataToLoad = course.hasPendingUpdate && course.pendingUpdates ? course.pendingUpdates : course;
    
    setTitle(dataToLoad.title || course.title);
    setCategory(dataToLoad.category || course.category);
    setDescription(dataToLoad.description || course.description || "");
    
    const outcomes = dataToLoad.whatYouWillLearn || course.whatYouWillLearn || [];
    setWhatYouWillLearn(Array.isArray(outcomes) ? outcomes.join('\n') : "");
    
    
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingCourseId(null);
    setTitle("");
    setCategory("");
    setDescription("");
    setWhatYouWillLearn("");
    setImageFile(null);
  };

  return (
    <div className="space-y-8 pb-10">
      
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 border-t-4 border-[#1D4ED8] transition-colors duration-300">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Course Builder 🛠️</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Create a new course or manage your existing educational content.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
        
        {/* Create Course Form */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden h-fit transition-colors duration-300">
          <div className="bg-[#111827] dark:bg-[#0B1120] text-white p-4 px-6 border-b dark:border-slate-800 flex justify-between items-center">
            <h2 className="text-lg font-semibold">{editingCourseId ? "Edit Course Details" : "Start New Course"}</h2>
            {editingCourseId && (
              <button type="button" onClick={handleCancelEdit} className="text-sm text-gray-400 hover:text-white font-medium">Cancel Edit</button>
            )}
          </div>
          <form onSubmit={handleSubmitCourse} className="p-6 space-y-5">
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Course Title</label>
              <input type="text" placeholder="e.g., Complete Python Bootcamp" className="w-full border border-gray-300 dark:border-slate-700 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white transition-colors" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Category</label>
                <select className="w-full border border-gray-300 dark:border-slate-700 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white transition-colors" value={category} onChange={(e) => setCategory(e.target.value)} required>
                  <option value="" disabled>Select Category</option>
                  <option value="IT & Software">IT & Software</option>
                  <option value="Business & Management">Business & Management</option>
                  <option value="Languages">Languages</option>
                  <option value="Design">Design</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Short Description</label>
              <textarea placeholder="Write a short description about this course..." className="w-full border border-gray-300 dark:border-slate-700 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white h-24 resize-none transition-colors" value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">What you'll learn (Enter each point on a new line)</label>
              <textarea placeholder="e.g.&#10;Master React and Next.js&#10;Build real-world apps&#10;Get a job as a developer" className="w-full border border-gray-300 dark:border-slate-700 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white dark:bg-slate-950 text-gray-900 dark:text-white h-32 resize-none transition-colors leading-relaxed" value={whatYouWillLearn} onChange={(e) => setWhatYouWillLearn(e.target.value)} required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">
                {editingCourseId ? "Course Cover / Thumbnail (Leave blank to keep current)" : "Course Cover / Thumbnail"}
              </label>
              <div className="w-full h-40 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 flex flex-col items-center justify-center text-gray-400 hover:border-[#1D4ED8] dark:hover:border-blue-500 hover:text-[#1D4ED8] dark:hover:text-blue-500 transition cursor-pointer relative overflow-hidden">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <span className="text-3xl block mb-2">🖼️</span>
                    <span className="text-sm font-medium text-gray-600 dark:text-slate-300">Click to upload thumbnail</span>
                    <span className="text-xs text-gray-400 block mt-1">(Max size: 1MB, 16:9 ratio recommended)</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-[#111827] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 disabled:bg-gray-400 dark:disabled:bg-slate-700 text-white p-3.5 rounded-xl font-bold transition shadow-md mt-6 flex justify-center items-center gap-2">
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {editingCourseId ? "Updating..." : "Creating Course..."}
                </>
              ) : (
                <>
                  <span>{editingCourseId ? "💾" : "🚀"}</span> {editingCourseId ? "Update Course Details" : "Create Course"}
                </>
              )}
            </button>
          </form>
        </div>

        {/* Course List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">My Courses ({myCourses.length})</h2>
          
          {myCourses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-10 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 flex flex-col items-center justify-center text-center transition-colors duration-300">
              <span className="text-5xl mb-4">📂</span>
              <h3 className="text-lg font-bold text-gray-700 dark:text-slate-200">No Courses Yet</h3>
              <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Start by creating your first course using the form on the left.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myCourses.map((course) => (
                <div key={course.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden hover:shadow-md transition flex flex-col">
                  
                  <div className="h-40 w-full bg-gray-100 dark:bg-slate-800 relative">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-slate-500">No Image</div>
                    )}
                    <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${course.status === 'Draft' ? 'bg-gray-800 dark:bg-slate-700 text-white' : course.status === 'Pending' ? 'bg-yellow-500 text-white' : course.status === 'Deactivated' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                        {course.status}
                      </span>
                      {course.hasPendingUpdate && (
                        <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-sm animate-pulse">
                          Update Pending
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col">
                    <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 uppercase mb-1">{course.category}</span>
                    <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2 line-clamp-1" title={course.title}>{course.title}</h3>
                    <p className="text-gray-500 dark:text-slate-400 text-sm line-clamp-2 mb-4 flex-1">{course.description}</p>
                    
                    {/* Updated Lecturer Details UI */}
                    <div className="flex items-center gap-3 mb-4 bg-gray-50 dark:bg-slate-800 p-2 rounded-lg border border-gray-100 dark:border-slate-700 transition-colors">
                      {course.lecturerImage ? (
                        <img src={course.lecturerImage} alt="" className="w-8 h-8 rounded-full object-cover ring-1 ring-gray-200 dark:ring-slate-700" />
                      ) : (
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-xs">
                          {course.lecturerName?.charAt(0) || "L"}
                        </div>
                      )}
                      <div className="flex flex-col overflow-hidden">
                        <span className="text-xs text-gray-900 dark:text-slate-200 font-bold truncate">By {course.lecturerName}</span>
                        <span className="text-[10px] text-gray-500 dark:text-slate-400 truncate" title={course.lecturerQualifications}>{course.lecturerQualifications || "Lecturer"}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-end border-t border-gray-100 dark:border-slate-800 pt-4 mt-auto">
                      <div className="flex gap-2">
                        <button onClick={() => handleEditCourse(course)} className="text-sm font-bold bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition border border-gray-200 dark:border-gray-700">
                          Edit
                        </button>
                        <Link href={`/lecturer/course-builder/${course.id}`} className="text-sm font-bold bg-[#111827] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition shadow-sm">
                          Add Content →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}