// app/(dashboard)/lecturer/course-builder/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { collection, addDoc, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Swal from "sweetalert2";
import Link from "next/link";

export default function CourseBuilder() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  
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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lecturerId) return;

    if (!imageFile) {
      Swal.fire("Thumbnail Required", "Please upload a course thumbnail image.", "warning");
      return;
    }

    if (imageFile.size > 1048576) {
      Swal.fire("Too Large", "Thumbnail image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    setLoading(true);
    try {
      const base64Image = await convertToBase64(imageFile);

      // Course ekath ekka Lecturer ge full details yawanawa
      await addDoc(collection(db, "courses"), {
        title,
        category,
        description,
        price: price === "" ? "Free" : price,
        thumbnailUrl: base64Image,
        lecturerId,
        lecturerName: lecturerData.name,
        lecturerImage: lecturerData.profileImage,
        lecturerQualifications: lecturerData.qualifications,
        status: "Draft",
        createdAt: new Date(),
      });

      Swal.fire("Success!", "New course created successfully! You can now add syllabus content.", "success");
      
      setTitle(""); setCategory(""); setDescription(""); setPrice(""); setImageFile(null);
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", "Could not create the course.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Course Builder 🛠️</h1>
          <p className="text-gray-500 text-sm mt-1">Create a new course or manage your existing educational content.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
        
        {/* Create Course Form */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden h-fit">
          <div className="bg-[#111827] text-white p-4 px-6">
            <h2 className="text-lg font-semibold">Start New Course</h2>
          </div>
          <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Course Thumbnail</label>
              <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 flex flex-col items-center justify-center text-gray-400 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition cursor-pointer relative overflow-hidden">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <span className="text-3xl block mb-1">🖼️</span>
                    <span className="text-xs font-medium">Upload Thumbnail (Max 1MB)</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Course Title</label>
              <input type="text" placeholder="e.g., Complete Python Bootcamp" className="w-full border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
              <select className="w-full border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white" value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="" disabled>Select Category</option>
                <option value="IT & Software">IT & Software</option>
                <option value="Business & Management">Business & Management</option>
                <option value="Languages">Languages</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Price (Rs.)</label>
              <input type="number" placeholder="Leave blank for Free" className="w-full border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={price} onChange={(e) => setPrice(e.target.value)} min={0} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Short Description</label>
              <textarea placeholder="What will students learn?" className="w-full border border-gray-300 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] h-20 resize-none" value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>

            <button type="submit" disabled={loading} className="w-full bg-[#1D4ED8] hover:bg-blue-800 disabled:bg-gray-400 text-white p-3 rounded-lg font-bold transition shadow-md mt-2">
              {loading ? "Creating..." : "Create Course"}
            </button>
          </form>
        </div>

        {/* Course List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-gray-800 mb-4">My Courses ({myCourses.length})</h2>
          
          {myCourses.length === 0 ? (
            <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
              <span className="text-5xl mb-4">📂</span>
              <h3 className="text-lg font-bold text-gray-700">No Courses Yet</h3>
              <p className="text-gray-500 text-sm mt-1">Start by creating your first course using the form on the left.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myCourses.map((course) => (
                <div key={course.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition flex flex-col">
                  
                  <div className="h-40 w-full bg-gray-100 relative">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                    )}
                    <div className="absolute top-3 right-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${course.status === 'Draft' ? 'bg-gray-800 text-white' : course.status === 'Pending' ? 'bg-yellow-500 text-white' : course.status === 'Deactivated' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                        {course.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col">
                    <span className="text-xs font-bold text-[#1D4ED8] uppercase mb-1">{course.category}</span>
                    <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-1" title={course.title}>{course.title}</h3>
                    <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">{course.description}</p>
                    
                    {/* Updated Lecturer Details UI */}
                    <div className="flex items-center gap-3 mb-4 bg-gray-50 p-2 rounded-lg border border-gray-100">
                      {course.lecturerImage ? (
                        <img src={course.lecturerImage} alt="" className="w-8 h-8 rounded-full object-cover ring-1 ring-gray-200" />
                      ) : (
                        <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-xs">
                          {course.lecturerName?.charAt(0) || "L"}
                        </div>
                      )}
                      <div className="flex flex-col overflow-hidden">
                        <span className="text-xs text-gray-900 font-bold truncate">By {course.lecturerName}</span>
                        <span className="text-[10px] text-gray-500 truncate" title={course.lecturerQualifications}>{course.lecturerQualifications || "Lecturer"}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-auto">
                      <span className="font-bold text-gray-800">
                        {course.price === "Free" ? "Free" : `Rs. ${course.price}`}
                      </span>
                      <Link href={`/lecturer/course-builder/${course.id}`} className="text-sm font-bold bg-[#111827] hover:bg-[#1D4ED8] text-white px-4 py-2 rounded-lg transition">
                        Add Content →
                      </Link>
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