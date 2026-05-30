// app/(dashboard)/admin/manage-lecturers/page.tsx
"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { db, firebaseConfig } from "../../../../lib/firebaseConfig"; 
import { doc, setDoc, collection, query, where, onSnapshot, updateDoc, deleteDoc } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import Swal from "sweetalert2"; 
import { jsPDF } from "jspdf"; // PDF generate karana library eka

export default function ManageLecturers() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const [lecturers, setLecturers] = useState<any[]>([]);
  const [pendingBioLecturers, setPendingBioLecturers] = useState<any[]>([]);
  
  // Aluthin add karapu states
  const [allCourses, setAllCourses] = useState<any[]>([]); 
  const [selectedLecturer, setSelectedLecturer] = useState<any | null>(null);

  useEffect(() => {
    // Courses tika load karanawa (Count eka ganna)
    const courseQuery = query(collection(db, "courses"));
    const unsubCourses = onSnapshot(courseQuery, (courseSnapshot) => {
      const coursesList: any[] = [];
      courseSnapshot.forEach((cDoc) => {
        coursesList.push({ id: cDoc.id, ...cDoc.data() });
      });
      setAllCourses(coursesList);
    });

    const q = query(collection(db, "users"), where("role", "==", "lecturer"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const lectsArray: any[] = [];
      const pendingBios: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data: any = { id: doc.id, ...doc.data() };
        lectsArray.push(data);
        if (data.isBioPending === true) {
          pendingBios.push(data);
        }
      });
      
      lectsArray.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setLecturers(lectsArray);
      setPendingBioLecturers(pendingBios);
    });

    return () => {
      unsubscribe();
      unsubCourses();
    };
  }, []);

  // Lecturer ge course count eka ganna
  const getLecturerCourseCount = (lecturerId: string) => {
    return allCourses.filter(course => course.lecturerId === lecturerId).length;
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fileReader = new FileReader();
      fileReader.readAsDataURL(file);
      fileReader.onload = () => resolve(fileReader.result as string);
      fileReader.onerror = (error) => reject(error);
    });
  };

  const handleAddLecturer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageFile && imageFile.size > 1048576) {
      Swal.fire("Too Large", "Image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    setLoading(true);
    try {
      let base64Image = "";
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      const secondaryApp = initializeApp(firebaseConfig, "Secondary");
      const secondaryAuth = getAuth(secondaryApp);
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const lecturerUid = userCredential.user.uid;
      await secondaryAuth.signOut();

      await setDoc(doc(db, "users", lecturerUid), {
        name,
        email,
        phone,
        qualifications,
        profileImage: base64Image,
        role: "lecturer",
        status: "Active",
        isBioPending: false,
        bioStatus: "",
        bioRejectionReason: "",
        createdAt: new Date(),
      });

      Swal.fire("Success!", "Lecturer profile registered successfully!", "success");
      setName(""); setEmail(""); setPhone(""); setPassword(""); setQualifications(""); setImageFile(null);
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", error.message || "Something went wrong.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveBio = async (id: string, pendingBio: string) => {
    try {
      await updateDoc(doc(db, "users", id), {
        qualifications: pendingBio,
        pendingBio: "",
        isBioPending: false,
        bioStatus: "Approved",
        bioRejectionReason: "" 
      });
      Swal.fire("Approved!", "Lecturer Bio has been successfully updated.", "success");
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Could not approve bio.", "error");
    }
  };

  const handleRejectBio = async (id: string) => {
    const { value: reason } = await Swal.fire({
      title: "Reject Bio Update",
      input: "textarea",
      inputLabel: "Provide a reason for rejection",
      inputPlaceholder: "Type your feedback here...",
      inputAttributes: {
        "aria-label": "Type your feedback here"
      },
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Reject Update",
      inputValidator: (value) => {
        if (!value) {
          return "You need to write a reason!";
        }
      }
    });

    if (reason) {
      try {
        await updateDoc(doc(db, "users", id), {
          isBioPending: false,
          bioStatus: "Rejected",
          bioRejectionReason: reason
        });
        Swal.fire("Rejected!", "Bio update rejected and feedback sent.", "success");
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Could not reject bio.", "error");
      }
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "Active" ? "Deactivated" : "Active";
      await updateDoc(doc(db, "users", id), { status: newStatus });
      Swal.fire("Updated", `Account status changed to ${newStatus}.`, "success");
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!"
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, "users", id));
        Swal.fire("Deleted!", "The lecturer profile has been deleted.", "success");
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Could not delete the profile.", "error");
      }
    }
  };

  // PDF Download Function Eka
  const downloadLecturerPDFReport = (lecturer: any) => {
    const docPdf = new jsPDF();
    const courseCount = getLecturerCourseCount(lecturer.id);
    const regDate = lecturer.createdAt ? new Date(lecturer.createdAt.seconds * 1000).toLocaleDateString() : "N/A";

    docPdf.setFillColor(17, 24, 39); 
    docPdf.rect(0, 0, 210, 40, "F");

    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(22);
    docPdf.setTextColor(255, 255, 255);
    docPdf.text("EDUSYSTEM PROFILE REPORT", 14, 26);

    docPdf.setFontSize(12);
    docPdf.setTextColor(50, 50, 50);
    
    docPdf.setFont("helvetica", "bold");
    docPdf.text("Lecturer Full Name:", 14, 60);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`${lecturer.name}`, 65, 60);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Email Address:", 14, 70);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`${lecturer.email}`, 65, 70);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Mobile Number:", 14, 80);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`${lecturer.phone || "N/A"}`, 65, 80);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Registration Date:", 14, 90);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`${regDate}`, 65, 90);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Account Status:", 14, 100);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`${lecturer.status}`, 65, 100);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Total Courses Published:", 14, 110);
    docPdf.setFont("helvetica", "bold");
    docPdf.setTextColor(29, 78, 216); 
    docPdf.text(`${courseCount} Active/Draft Courses`, 65, 110);

    docPdf.setDrawColor(200, 200, 200);
    docPdf.setFillColor(249, 250, 251);
    docPdf.rect(14, 125, 182, 50, "FD");

    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(11);
    docPdf.setTextColor(17, 24, 39);
    docPdf.text("Professional Qualifications & Biography:", 18, 133);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(10);
    docPdf.setTextColor(75, 85, 99);
    
    const splitBio = docPdf.splitTextToSize(lecturer.qualifications || "No biography provided.", 174);
    docPdf.text(splitBio, 18, 142);

    docPdf.setFontSize(9);
    docPdf.setTextColor(156, 163, 175);
    docPdf.text(`Report generated automatically on: ${new Date().toLocaleString()}`, 14, 285);

    docPdf.save(`Report_Lecturer_${lecturer.name.replace(/\s+/g, '_')}.pdf`);
    Swal.fire("Downloaded", "PDF profile report downloaded successfully!", "success");
  };

  return (
    <div className="space-y-8 pb-10 relative">
      
      {/* ================= MODAL DIALOG (Premium Design) ================= */}
      {selectedLecturer && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn transition-all duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden w-full max-w-2xl shadow-2xl border border-gray-100 dark:border-slate-800 flex flex-col transform transition-all duration-300 scale-100 relative">
            
            {/* Header Banner */}
            <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
              <button 
                onClick={() => setSelectedLecturer(null)} 
                className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors backdrop-blur-sm z-10"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              
              <div className="absolute -bottom-12 left-8 flex items-end space-x-5">
                <div className="relative">
                  {selectedLecturer.profileImage ? (
                    <img src={selectedLecturer.profileImage} alt="" className="w-28 h-28 rounded-2xl object-cover border-4 border-white dark:border-slate-900 shadow-lg" />
                  ) : (
                    <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-4xl border-4 border-white dark:border-slate-900 shadow-lg">
                      {selectedLecturer.name.charAt(0)}
                    </div>
                  )}
                  <div className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border-2 border-white dark:border-slate-900 ${selectedLecturer.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`} title={selectedLecturer.status}></div>
                </div>
              </div>
            </div>

            <div className="pt-16 pb-6 px-8 space-y-8 overflow-y-auto max-h-[75vh] custom-scrollbar">
              
              {/* Basic Info */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">{selectedLecturer.name}</h2>
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mt-1">{selectedLecturer.email}</p>
                </div>
                <div className="flex gap-2">
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold shadow-sm ${selectedLecturer.status === 'Active' ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/20' : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20'}`}>
                    {selectedLecturer.status}
                  </span>
                  <span className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 px-4 py-1.5 rounded-full text-xs font-bold border border-indigo-200 dark:border-indigo-500/20 shadow-sm flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                    {getLecturerCourseCount(selectedLecturer.id)} Courses
                  </span>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700/50">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                    <span className="text-gray-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Phone</span>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-slate-200">{selectedLecturer.phone || "N/A"}</span>
                </div>
                
                <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700/50">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    <span className="text-gray-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Joined Date</span>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-slate-200">
                    {selectedLecturer.createdAt ? new Date(selectedLecturer.createdAt.seconds * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : "N/A"}
                  </span>
                </div>

                <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700/50 col-span-2 md:col-span-1">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    <span className="text-gray-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">Role Type</span>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-slate-200 capitalize">{selectedLecturer.role}</span>
                </div>
              </div>

              {/* Bio Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <h4 className="text-sm font-bold text-gray-900 dark:text-slate-200 uppercase tracking-wider">Qualifications & Biography</h4>
                </div>
                <div className="bg-gradient-to-br from-gray-50 to-white dark:from-slate-800/80 dark:to-slate-800/40 border border-gray-100 dark:border-slate-700/50 p-5 rounded-2xl text-gray-700 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-line shadow-sm relative overflow-hidden">
                  <div className="absolute top-2 right-4 opacity-[0.03] dark:opacity-5">
                    <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" /></svg>
                  </div>
                  <span className="relative z-10 block">{selectedLecturer.qualifications || "No biography info filled yet."}</span>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-5 bg-gray-50/80 dark:bg-slate-800/80 backdrop-blur-md border-t border-gray-100 dark:border-slate-700/50 flex flex-col-reverse sm:flex-row justify-end gap-3 rounded-b-3xl">
              <button 
                onClick={() => setSelectedLecturer(null)} 
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-600 hover:text-gray-900 dark:hover:text-white transition-all shadow-sm w-full sm:w-auto"
              >
                Close View
              </button>
              <button 
                onClick={() => downloadLecturerPDFReport(selectedLecturer)} 
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Download PDF Report
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}
      {/* ================= END MODAL ================= */}

      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 border-t-4 border-[#1D4ED8] transition-colors duration-300">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Lecturer Onboarding 👨‍🏫</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Register new lecturers and approve profile modifications.</p>
        </div>
      </div>

      {pendingBioLecturers.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-yellow-200 dark:border-yellow-900 overflow-hidden ring-2 ring-yellow-100 dark:ring-yellow-900 ring-opacity-50 transition-colors duration-300">
          <div className="bg-yellow-500 dark:bg-yellow-600 text-white p-4 px-6 flex items-center gap-2">
            <span className="text-xl">⏳</span>
            <h2 className="text-lg font-bold tracking-wide">Pending Biography Approvals ({pendingBioLecturers.length})</h2>
          </div>
          <div className="p-6 space-y-4 bg-amber-50 dark:bg-yellow-900/10 bg-opacity-20">
            {pendingBioLecturers.map((lect) => (
              <div key={lect.id} className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row gap-5 justify-between items-start md:items-center transition-colors duration-300">
                <div className="flex items-center gap-4">
                  {lect.profileImage ? (
                    <img src={lect.profileImage} alt="" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">{lect.name.charAt(0)}</div>
                  )}
                  <div>
                    <h4 className="font-bold text-gray-800 dark:text-white text-base">{lect.name}</h4>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{lect.email}</p>
                  </div>
                </div>

                <div className="flex-1 bg-gray-50 dark:bg-slate-900 p-4 rounded-lg text-sm text-gray-700 dark:text-slate-300 border border-transparent dark:border-slate-700 max-w-xl transition-colors duration-300">
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-500 uppercase block mb-1">Requested Bio Update:</span>
                  <p className="italic font-medium leading-relaxed">"{lect.pendingBio}"</p>
                  <span className="text-xs font-medium text-gray-400 dark:text-slate-500 block mt-2 border-t dark:border-slate-700 pt-1">Current Bio: {lect.qualifications || "None"}</span>
                </div>

                <div className="flex gap-2 self-end md:self-center">
                  <button onClick={() => handleApproveBio(lect.id, lect.pendingBio)} className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-4 py-2 rounded-md transition shadow-sm">
                    Approve
                  </button>
                  <button onClick={() => handleRejectBio(lect.id)} className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 font-bold text-xs px-4 py-2 rounded-md transition border border-red-200 dark:border-red-800">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors duration-300">
        <div className="bg-[#111827] dark:bg-[#0B1120] text-white p-4 px-6 border-b dark:border-slate-800">
          <h2 className="text-lg font-semibold tracking-wide">Add New Lecturer Profile</h2>
        </div>
        <form onSubmit={handleAddLecturer} className="p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="col-span-1 flex flex-col items-center justify-start">
              <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3 w-full">Profile Photo (Max 1MB)</label>
              <div className="w-full h-64 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-800 flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:border-[#1D4ED8] dark:hover:border-blue-500 hover:text-[#1D4ED8] dark:hover:text-blue-500 transition cursor-pointer relative overflow-hidden">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-contain" />
                ) : (
                  <div className="text-center p-4">
                    <span className="text-4xl block mb-2">📸</span>
                    <span className="text-sm font-medium">Click to upload photo</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Full Name</label>
                <input type="text" placeholder="e.g., Dr. Kamal Perera" className="w-full border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Email Address</label>
                <input type="email" placeholder="lecturer@edusystem.com" className="w-full border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Phone Number</label>
                <input type="tel" placeholder="e.g., +94 77 123 4567" className="w-full border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Qualifications & Bio</label>
                <textarea placeholder="BSc in Software Engineering..." className="w-full border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-gray-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] h-24 resize-none" value={qualifications} onChange={(e) => setQualifications(e.target.value)} required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1">Temporary System Password</label>
                <input type="password" placeholder="Assign a secure password" className="w-full border border-gray-300 dark:border-slate-700 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
              </div>
            </div>
          </div>
          <div className="mt-8 flex justify-end border-t border-gray-100 dark:border-slate-800 pt-6">
            <button type="submit" disabled={loading} className="bg-[#111827] dark:bg-blue-600 hover:bg-[#1D4ED8] dark:hover:bg-blue-500 disabled:bg-gray-400 dark:disabled:bg-slate-700 text-white px-8 py-3 rounded-lg font-bold transition shadow-md">
              {loading ? "Saving to Database..." : "Register Lecturer"}
            </button>
          </div>
        </form>
      </div>
      
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 transition-colors duration-300">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Active Lecturers Directory</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/50 text-gray-600 dark:text-slate-400 text-sm border-b dark:border-slate-800">
                <th className="p-4 font-semibold">Profile</th>
                <th className="p-4 font-semibold">Contact Info</th>
                {/* Courses Count col add kala */}
                <th className="p-4 font-semibold">Courses</th> 
                <th className="p-4 font-semibold">Qualifications</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {lecturers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-gray-500 dark:text-slate-500">No lecturers registered yet.</td>
                </tr>
              ) : (
                lecturers.map((lecturer) => (
                  <tr key={lecturer.id} className="border-b dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group">
                    <td className="p-4" onClick={() => setSelectedLecturer(lecturer)}>
                      <div className="flex items-center gap-3">
                        {lecturer.profileImage ? (
                          <img src={lecturer.profileImage} alt="" className="w-12 h-12 rounded-full object-cover border dark:border-slate-700" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-bold text-lg">
                            {lecturer.name.charAt(0)}
                          </div>
                        )}
                        <span className="font-medium text-gray-800 dark:text-slate-200 text-base group-hover:text-[#1D4ED8] transition">{lecturer.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600 dark:text-slate-400" onClick={() => setSelectedLecturer(lecturer)}>{lecturer.email}<br/><span className="text-xs text-gray-400 dark:text-slate-500">{lecturer.phone}</span></td>
                    
                    {/* Data column add kala course count eka danna */}
                    <td className="p-4" onClick={() => setSelectedLecturer(lecturer)}>
                      <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-md text-xs font-bold border border-blue-100 dark:border-blue-800">
                        📚 {getLecturerCourseCount(lecturer.id)}
                      </span>
                    </td>

                    <td className="p-4 text-gray-500 dark:text-slate-400 text-xs max-w-xs truncate" title={lecturer.qualifications} onClick={() => setSelectedLecturer(lecturer)}>{lecturer.qualifications}</td>
                    <td className="p-4" onClick={() => setSelectedLecturer(lecturer)}>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${lecturer.status === 'Active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>{lecturer.status}</span>
                    </td>
                    <td className="p-4 text-right space-x-3">
                      <button onClick={(e) => { e.stopPropagation(); handleToggleStatus(lecturer.id, lecturer.status); }} className={`text-xs font-bold px-3 py-1.5 rounded-md transition ${lecturer.status === 'Active' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50' : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'}`}>{lecturer.status === "Active" ? "Deactivate" : "Activate"}</button>
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(lecturer.id); }} className="text-xs font-bold bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 px-3 py-1.5 rounded-md transition">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}