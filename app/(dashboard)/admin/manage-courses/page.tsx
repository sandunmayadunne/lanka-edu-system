// app/(dashboard)/admin/manage-courses/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db } from "../../../../lib/firebaseConfig"; 
import { collection, query, onSnapshot, updateDoc, doc } from "firebase/firestore";
import Swal from "sweetalert2";
import Link from "next/link";

export default function ManageCourses() {
  const [courses, setCourses] = useState<any[]>([]);
  
  // Filter States
  const [filterStatus, setFilterStatus] = useState("Pending");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterLecturer, setFilterLecturer] = useState("All");
  const [filterUpdatePending, setFilterUpdatePending] = useState(false);
  const [reviewingCourse, setReviewingCourse] = useState<any>(null);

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
    const matchUpdate = !filterUpdatePending || course.hasPendingUpdate;
    return matchStatus && matchCategory && matchLecturer && matchUpdate;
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

  const handleApproveUpdates = async (course: any) => {
    try {
      const updates = course.pendingUpdates || {};
      await updateDoc(doc(db, "courses", course.id), {
        ...updates,
        hasPendingUpdate: false,
        pendingUpdates: null
      });
      Swal.fire("Approved!", "The updates are now live.", "success");
      setReviewingCourse(null);
    } catch (error) {
      Swal.fire("Error", "Could not approve updates.", "error");
    }
  };

  const handleRejectUpdates = async (courseId: string) => {
    const result = await Swal.fire({
      title: "Reject Updates?",
      text: "This will discard the pending changes.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Yes, Reject"
    });

    if (result.isConfirmed) {
      try {
        await updateDoc(doc(db, "courses", courseId), { 
          hasPendingUpdate: false,
          pendingUpdates: null 
        });
        Swal.fire("Rejected", "Updates discarded.", "success");
        setReviewingCourse(null);
      } catch (error) {
        Swal.fire("Error", "Could not reject updates.", "error");
      }
    }
  };

  return (
    <div className="space-y-8 pb-10">
      
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 border-t-4 border-[#1D4ED8] transition-colors duration-300">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Course Approvals 📚</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Review, approve, or manage courses created by lecturers.</p>
        </div>
      </div>

      {/* Review Updates Modal */}
      {reviewingCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl overflow-hidden w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="bg-[#111827] p-4 flex justify-between items-center text-white">
              <h3 className="font-bold">Review Pending Updates</h3>
              <button onClick={() => setReviewingCourse(null)} className="text-gray-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <h4 className="font-bold text-lg border-b dark:border-slate-800 pb-2 text-gray-900 dark:text-white">Changes Requested</h4>
              
              {reviewingCourse.pendingUpdates?.title && reviewingCourse.pendingUpdates.title !== reviewingCourse.title && (
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase">Title</span>
                  <div className="text-sm text-red-500 line-through">{reviewingCourse.title}</div>
                  <div className="text-sm text-green-600 font-bold">{reviewingCourse.pendingUpdates.title}</div>
                </div>
              )}
              
              {reviewingCourse.pendingUpdates?.description && reviewingCourse.pendingUpdates.description !== reviewingCourse.description && (
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase">Description</span>
                  <div className="text-sm text-red-500 line-through mb-1 line-clamp-2">{reviewingCourse.description}</div>
                  <div className="text-sm text-green-600 font-medium">{reviewingCourse.pendingUpdates.description}</div>
                </div>
              )}

              {reviewingCourse.pendingUpdates?.thumbnailUrl && (
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase">Thumbnail Updated</span>
                  <div className="mt-2 w-32 h-20 bg-gray-100 relative rounded overflow-hidden">
                    <img src={reviewingCourse.pendingUpdates.thumbnailUrl} className="w-full h-full object-cover" />
                  </div>
                </div>
              )}

              {reviewingCourse.pendingUpdates?.syllabus && (
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase">Syllabus Updates</span>
                  <p className="text-sm mt-1 text-gray-800 dark:text-slate-200">
                    The syllabus has been updated. New module count: <b className="text-blue-600">{reviewingCourse.pendingUpdates.syllabus.length}</b> (Old: {reviewingCourse.syllabus?.length || 0})
                  </p>
                </div>
              )}

              {/* Handle case where no specific fields are different (e.g. just a save without changes) */}
              {!reviewingCourse.pendingUpdates?.title && !reviewingCourse.pendingUpdates?.description && !reviewingCourse.pendingUpdates?.thumbnailUrl && !reviewingCourse.pendingUpdates?.syllabus && (
                 <p className="text-sm text-gray-500 italic">No visible changes found in details or syllabus.</p>
              )}
            </div>
            
            <div className="p-4 bg-gray-50 dark:bg-slate-800 border-t dark:border-slate-700 flex justify-end gap-3">
              <button onClick={() => handleRejectUpdates(reviewingCourse.id)} className="px-4 py-2 text-sm font-bold text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition">
                Reject Updates
              </button>
              <button onClick={() => handleApproveUpdates(reviewingCourse)} className="px-4 py-2 text-sm font-bold text-white bg-green-600 rounded-lg hover:bg-green-700 transition">
                Approve & Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Section */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 transition-colors duration-300">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-2">Status</label>
            <select className="w-full border border-gray-200 dark:border-slate-700 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-colors" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Pending">Pending Review</option>
              <option value="Active">Active / Published</option>
              <option value="Deactivated">Deactivated</option>
              <option value="Draft">Drafts</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-2">Category</label>
            <select className="w-full border border-gray-200 dark:border-slate-700 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-colors" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="All">All Categories</option>
              <option value="IT & Software">IT & Software</option>
              <option value="Business & Management">Business & Management</option>
              <option value="Languages">Languages</option>
              <option value="Design">Design</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-slate-400 uppercase mb-2">Search Lecturer</label>
            <input 
              type="text" 
              placeholder="Type lecturer name..." 
              className="w-full border border-gray-200 dark:border-slate-700 p-2.5 rounded-lg bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-colors" 
              value={filterLecturer === "All" ? "" : filterLecturer}
              onChange={e => setFilterLecturer(e.target.value || "All")}
            />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <input 
            type="checkbox" 
            id="updatePending" 
            checked={filterUpdatePending} 
            onChange={(e) => setFilterUpdatePending(e.target.checked)} 
            className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
          <label htmlFor="updatePending" className="text-sm font-bold text-gray-700 dark:text-slate-300">Show only courses with Pending Updates</label>
        </div>
      </div>

      {/* Courses List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 p-10 text-center rounded-xl border border-gray-100 dark:border-slate-800 transition-colors duration-300">
            <span className="text-4xl">📂</span>
            <h3 className="font-bold text-gray-700 dark:text-slate-200 mt-4">No Courses Found</h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Try changing your filter settings.</p>
          </div>
        ) : (
          filteredCourses.map((course) => (
            <div key={course.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden flex flex-col hover:shadow-md transition-all relative">
              
              <div className="absolute top-3 right-3 z-10 flex flex-col gap-2 items-end">
                {course.status === "Pending" && <span className="bg-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm animate-pulse">Pending Review</span>}
                {course.status === "Active" && <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Active</span>}
                {course.status === "Deactivated" && <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Deactivated</span>}
                {course.status === "Draft" && <span className="bg-gray-600 dark:bg-slate-700 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">Draft</span>}
                {course.hasPendingUpdate && <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse">Update Pending</span>}
              </div>

              <div className="h-40 bg-gray-100 dark:bg-slate-800 relative">
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-slate-500">No Image</div>
                )}
              </div>
              
              <div className="p-5 flex-1 flex flex-col">
                <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 uppercase mb-1">{course.category}</span>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-4 line-clamp-1" title={course.title}>{course.title}</h3>
                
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

                {/* ALUTHIN DAPU VIEW COURSE BUTTON EKA */}
                <Link 
                  href={`/admin/manage-courses/${course.id}`} 
                  className="w-full text-center mb-4 bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                >
                  ▶ View & Play Course
                </Link>

                {/* Admin Actions */}
                {course.status === "Pending" ? (
                  <div className="flex gap-2 mt-auto border-t border-gray-100 dark:border-slate-800 pt-4">
                    <button onClick={() => handleApprove(course.id)} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm font-bold shadow-sm transition">
                      Approve
                    </button>
                    <button onClick={() => handleReject(course.id)} className="flex-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-800/50 py-2 rounded-lg text-sm font-bold transition">
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="mt-auto border-t border-gray-100 dark:border-slate-800 pt-4 flex justify-between items-center text-sm">
                    <div className="flex flex-col justify-center">
                      <span className="text-gray-500 dark:text-slate-400 font-medium text-sm">{course.syllabus?.length || 0} Modules</span>
                    </div>
                    <div className="flex gap-2">
                      {course.hasPendingUpdate && (
                        <button 
                          onClick={() => setReviewingCourse(course)}
                          className="text-xs font-bold px-3 py-2 rounded-md bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
                        >
                          Review Updates
                        </button>
                      )}
                      <button 
                        onClick={() => handleToggleStatus(course.id, course.status)}
                        className={`text-xs font-bold px-4 py-2 rounded-md transition ${course.status === 'Active' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50' : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'}`}
                      >
                        {course.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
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