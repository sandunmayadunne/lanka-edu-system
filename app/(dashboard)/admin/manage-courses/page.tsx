// app/(dashboard)/admin/manage-courses/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db } from "../../../../lib/firebaseConfig"; 
import { collection, query, onSnapshot, updateDoc, doc } from "firebase/firestore";
import Swal from "sweetalert2";

export default function ManageCourses() {
  const [courses, setCourses] = useState<any[]>([]);
  
  // Filter States
  const [filterStatus, setFilterStatus] = useState("Pending"); 
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterLecturer, setFilterLecturer] = useState("All");

  useEffect(() => {
    const q = query(collection(db, "courses"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const coursesArray: any[] = [];
      snapshot.forEach((doc) => {
        coursesArray.push({ id: doc.id, ...doc.data() });
      });
      coursesArray.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setCourses(coursesArray);
    });
    return () => unsubscribe();
  }, []);

  const filteredCourses = courses.filter(course => {
    const matchStatus = filterStatus === "All" || course.status === filterStatus;
    const matchCategory = filterCategory === "All" || course.category === filterCategory;
    const matchLecturer = filterLecturer === "All" || course.lecturerName?.toLowerCase().includes(filterLecturer.toLowerCase());
    return matchStatus && matchCategory && matchLecturer;
  });

  const handleApprove = async (id: string) => {
    try {
      await updateDoc(doc(db, "courses", id), { status: "Active" });
      Swal.fire("Approved!", "The course is now Active and visible to students.", "success");
    } catch (error) {
      Swal.fire("Error", "Could not approve the course.", "error");
    }
  };

  const handleReject = async (id: string) => {
    const result = await Swal.fire({
      title: "Reject Course?",
      text: "This will send the course back to the Lecturer as Draft.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Yes, Reject"
    });

    if (result.isConfirmed) {
      try {
        await updateDoc(doc(db, "courses", id), { status: "Draft" });
        Swal.fire("Rejected", "Course sent back to the lecturer.", "success");
      } catch (error) {
        Swal.fire("Error", "Could not reject the course.", "error");
      }
    }
  };

  // Aluth Function eka - Course Active/Deactive kirimata
  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "Active" ? "Deactivated" : "Active";
    try {
      await updateDoc(doc(db, "courses", id), { status: newStatus });
      Swal.fire("Updated", `Course has been ${newStatus}.`, "success");
    } catch (error) {
      Swal.fire("Error", "Could not update course status.", "error");
    }
  };

  return (
    <div className="space-y-8 pb-10">
      
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Course Approvals 📚</h1>
          <p className="text-gray-500 text-sm mt-1">Review, approve, or manage courses created by lecturers.</p>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Status</label>
            <select className="w-full border border-gray-200 p-2.5 rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Pending">Pending Review</option>
              <option value="Active">Active / Published</option>
              <option value="Deactivated">Deactivated</option>
              <option value="Draft">Drafts</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Category</label>
            <select className="w-full border border-gray-200 p-2.5 rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="All">All Categories</option>
              <option value="IT & Software">IT & Software</option>
              <option value="Business & Management">Business & Management</option>
              <option value="Languages">Languages</option>
              <option value="Design">Design</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Search Lecturer</label>
            <input 
              type="text" 
              placeholder="Type lecturer name..." 
              className="w-full border border-gray-200 p-2.5 rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-[#1D4ED8]" 
              value={filterLecturer === "All" ? "" : filterLecturer}
              onChange={e => setFilterLecturer(e.target.value || "All")}
            />
          </div>
        </div>
      </div>

      {/* Courses List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full bg-white p-10 text-center rounded-xl border border-gray-100">
            <span className="text-4xl">📂</span>
            <h3 className="font-bold text-gray-700 mt-4">No Courses Found</h3>
            <p className="text-sm text-gray-500 mt-1">Try changing your filter settings.</p>
          </div>
        ) : (
          filteredCourses.map((course) => (
            <div key={course.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col hover:shadow-md transition relative">
              
              <div className="absolute top-3 right-3 z-10">
                {course.status === "Pending" && <span className="bg-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm animate-pulse">Pending Review</span>}
                {course.status === "Active" && <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Active</span>}
                {course.status === "Deactivated" && <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Deactivated</span>}
                {course.status === "Draft" && <span className="bg-gray-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Draft</span>}
              </div>

              <div className="h-40 bg-gray-100 relative">
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                )}
              </div>
              
              <div className="p-5 flex-1 flex flex-col">
                <span className="text-xs font-bold text-[#1D4ED8] uppercase mb-1">{course.category}</span>
                <h3 className="font-bold text-gray-900 text-lg mb-4 line-clamp-1" title={course.title}>{course.title}</h3>
                
                {/* Updated Lecturer Details UI inside Admin page too */}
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

                {/* Admin Actions (Pending -> Approve/Reject) else (Active/Deactivated -> Toggle) */}
                {course.status === "Pending" ? (
                  <div className="flex gap-2 mt-auto border-t border-gray-100 pt-4">
                    <button onClick={() => handleApprove(course.id)} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm font-bold shadow-sm transition">
                      Approve
                    </button>
                    <button onClick={() => handleReject(course.id)} className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 py-2 rounded-lg text-sm font-bold transition">
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="mt-auto border-t border-gray-100 pt-4 flex justify-between items-center text-sm">
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-800">{course.price === "Free" ? "Free" : `Rs. ${course.price}`}</span>
                      <span className="text-gray-400 font-medium text-xs">{course.syllabus?.length || 0} Modules</span>
                    </div>
                    {/* Toggle Activate/Deactivate Button */}
                    <button 
                      onClick={() => handleToggleStatus(course.id, course.status)}
                      className={`text-xs font-bold px-4 py-2 rounded-md transition ${course.status === 'Active' ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 'bg-green-100 text-green-800 hover:bg-green-200'}`}
                    >
                      {course.status === "Active" ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}