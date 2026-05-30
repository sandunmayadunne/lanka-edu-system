// app/(dashboard)/admin/manage-students/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db } from "../../../../lib/firebaseConfig";
import { collection, query, where, getDocs, onSnapshot, updateDoc, doc } from "firebase/firestore";
import Swal from "sweetalert2";

export default function ManageStudents() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Progress Modal States
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentEnrollments, setStudentEnrollments] = useState<any[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", "student"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studs: any[] = [];
      snapshot.forEach((doc) => studs.push({ id: doc.id, ...doc.data() }));
      setStudents(studs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "Deactivated" ? "Active" : "Deactivated";
    try {
      await updateDoc(doc(db, "users", id), { status: newStatus });
      Swal.fire("Updated", `Student has been ${newStatus}.`, "success");
    } catch (error) {
      Swal.fire("Error", "Could not update status.", "error");
    }
  };

  const handleViewProgress = async (student: any) => {
    setSelectedStudent(student);
    setLoadingEnrollments(true);
    try {
      const q = query(collection(db, "enrollments"), where("studentId", "==", student.id));
      const querySnapshot = await getDocs(q);
      const enrolls: any[] = [];
      
      for (const d of querySnapshot.docs) {
        const enrollData = d.data();
        
        // Try fetching the actual course to know the syllabus length
        let totalModules = 0;
        try {
          const courseDoc = await getDocs(query(collection(db, "courses"), where("__name__", "==", enrollData.courseId)));
          if (!courseDoc.empty) {
            totalModules = courseDoc.docs[0].data().syllabus?.length || 0;
          }
        } catch (e) {
          console.error("Failed to fetch course details", e);
        }
        
        enrolls.push({
          id: d.id,
          ...enrollData,
          totalModules
        });
      }
      
      setStudentEnrollments(enrolls);
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Could not fetch enrollments.", "error");
    } finally {
      setLoadingEnrollments(false);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 border-t-4 border-[#1D4ED8] transition-colors">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Manage Students 🎓</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">View registered students, control access, and track course progress.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 transition-colors">
        <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <input 
            type="text" 
            placeholder="Search by name or email..." 
            className="w-full md:w-96 border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-colors"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-500 dark:text-slate-400">Loading students...</div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-10 text-gray-500 dark:text-slate-400">No students found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                  <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-700">Student Info</th>
                  <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-700">Contact</th>
                  <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-700">Joined</th>
                  <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-700">Status</th>
                  <th className="p-4 font-bold border-b border-gray-200 dark:border-slate-700 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id} className="border-b border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {student.profileImage ? (
                          <img src={student.profileImage} alt="" className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg">
                            {student.name?.charAt(0) || "S"}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white">{student.name}</p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">{student.id.substring(0, 8)}...</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-800 dark:text-slate-300">{student.email}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">{student.phone || "No Phone"}</p>
                    </td>
                    <td className="p-4 text-sm text-gray-600 dark:text-slate-400">
                      {student.createdAt?.toDate().toLocaleDateString() || "Unknown"}
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${student.status === 'Deactivated' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                        {student.status || 'Active'}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button 
                        onClick={() => handleViewProgress(student)}
                        className="text-xs font-bold px-3 py-2 rounded-md bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
                      >
                        View Details
                      </button>
                      <button 
                        onClick={() => handleToggleStatus(student.id, student.status || 'Active')}
                        className={`text-xs font-bold px-3 py-2 rounded-md transition ${student.status === 'Deactivated' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'}`}
                      >
                        {student.status === 'Deactivated' ? 'Activate' : 'Deactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Progress Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-950">
              <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                🎓 Student Profile & Progress
              </h3>
              <button onClick={() => setSelectedStudent(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white font-bold text-xl">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              
              {/* Student Details Header */}
              <div className="flex flex-col md:flex-row gap-6 items-start md:items-center p-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30">
                {selectedStudent.profileImage ? (
                  <img src={selectedStudent.profileImage} alt="" className="w-20 h-20 rounded-full object-cover shadow-sm ring-4 ring-white dark:ring-slate-800" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-3xl shadow-sm ring-4 ring-white dark:ring-slate-800">
                    {selectedStudent.name?.charAt(0) || "S"}
                  </div>
                )}
                
                <div className="flex-1">
                  <h2 className="text-2xl font-black text-gray-900 dark:text-white">{selectedStudent.name}</h2>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">✉️ {selectedStudent.email}</span>
                    <span className="flex items-center gap-1">📞 {selectedStudent.phone || "No phone provided"}</span>
                    <span className="flex items-center gap-1">📅 Joined: {selectedStudent.createdAt?.toDate().toLocaleDateString() || "Unknown"}</span>
                  </div>
                </div>
                
                <div>
                  <span className={`px-4 py-2 rounded-full text-sm font-bold shadow-sm ${selectedStudent.status === 'Deactivated' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400'}`}>
                    {selectedStudent.status || 'Active'}
                  </span>
                </div>
              </div>

              {/* Progress Section */}
              <div>
                <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  📊 Course Enrollments
                </h3>
                {loadingEnrollments ? (
                <div className="text-center py-10 text-gray-500 dark:text-slate-400">Loading progress...</div>
              ) : studentEnrollments.length === 0 ? (
                <div className="text-center py-10 text-gray-500 dark:text-slate-400">This student is not enrolled in any courses.</div>
              ) : (
                <div className="space-y-4">
                  {studentEnrollments.map(enrollment => {
                    const completedCount = enrollment.completedLessons?.length || 0;
                    const total = enrollment.totalModules || 0;
                    let percentage = 0;
                    if (total > 0) {
                      percentage = Math.round((completedCount / total) * 100);
                    }
                    if (percentage > 100) percentage = 100;
                    
                    return (
                      <div key={enrollment.id} className="border border-gray-200 dark:border-slate-700 rounded-lg p-5 bg-white dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-white text-lg">{enrollment.courseTitle || "Unknown Course"}</h4>
                          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                            Enrolled: {enrollment.enrolledAt?.toDate().toLocaleDateString() || "Unknown date"}
                          </p>
                        </div>
                        
                        <div className="w-full md:w-64 flex flex-col gap-2">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="text-gray-600 dark:text-slate-300">Progress</span>
                            <span className={percentage === 100 ? "text-green-600" : "text-blue-600"}>{percentage}%</span>
                          </div>
                          <div className="h-2.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${percentage === 100 ? 'bg-green-500' : 'bg-blue-600'}`} 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <div className="text-[10px] text-gray-500 dark:text-slate-400 text-right">
                            {completedCount} / {total > 0 ? total : '?'} Modules Completed
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 flex justify-end">
              <button onClick={() => setSelectedStudent(null)} className="px-5 py-2 bg-gray-200 dark:bg-slate-800 hover:bg-gray-300 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 rounded-lg text-sm font-bold transition">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
