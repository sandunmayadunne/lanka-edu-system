// app/(dashboard)/student/settings/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Swal from "sweetalert2";
import jsPDF from "jspdf";

export default function StudentSettings() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Profile Form State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [profileImage, setProfileImage] = useState("");
  
  // Image Uploading State (Base64)
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  // Completed Courses
  const [completedCourses, setCompletedCourses] = useState<any[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // Fetch User Profile
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setName(data.name || "");
          setPhone(data.phone || "");
          setAddress(data.address || "");
          setProfileImage(data.profileImage || "");
        }

        // Fetch Completed Courses
        const qEnroll = query(
          collection(db, "enrollments"), 
          where("studentId", "==", user.uid),
          where("isCompleted", "==", true)
        );
        const enrollSnap = await getDocs(qEnroll);
        
        const completed: any[] = [];
        enrollSnap.forEach((d) => {
           completed.push({ id: d.id, ...d.data() });
        });
        setCompletedCourses(completed);

      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Image eka Base64 walata convert karana function eka
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fileReader = new FileReader();
      fileReader.readAsDataURL(file);
      fileReader.onload = () => resolve(fileReader.result as string);
      fileReader.onerror = (error) => reject(error);
    });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    // File Size Validation (Max 1MB)
    if (imageFile && imageFile.size > 1048576) {
      Swal.fire("Too Large", "Image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    try {
      let base64Image = profileImage; // Kalin image eka thiyagannawa
      
      // Aluth file ekak select karala nam, eka Base64 karanawa
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      const docRef = doc(db, "users", currentUser.uid);
      await updateDoc(docRef, {
        name,
        phone,
        address,
        profileImage: base64Image // Base64 image eka DB ekata yawanawa
      });
      
      Swal.fire("Success", "Profile updated successfully!", "success").then(() => {
        window.location.reload(); // Update unama pennanna reload karanawa
      });
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Failed to update profile", "error");
    }
  };

  const generateCertificate = (courseTitle: string, enrollmentId: string) => {
    const docPdf = new jsPDF({
      orientation: "landscape",
      unit: "in",
      format: "letter" 
    });

    // Right Side Banner (Solid Blue to mimic gradient)
    docPdf.setFillColor(14, 165, 233); 
    docPdf.rect(7.5, 0, 3.5, 8.5, "F");

    // Left Side Content
    docPdf.setTextColor(51, 65, 85); 
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(16);
    docPdf.text("EDU SYSTEM", 1, 1);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(14);
    docPdf.text("This Certificate Is Proudly Presented To", 1, 2.5);

    docPdf.setTextColor(15, 23, 42); 
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(32);
    const studentName = name || currentUser?.displayName || "Student";
    docPdf.text(studentName, 1, 3.2);

    docPdf.setTextColor(51, 65, 85);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(14);
    docPdf.text("For Successfully Completing Our", 1, 4.2);

    docPdf.setTextColor(15, 23, 42);
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(20);
    const splitTitle = docPdf.splitTextToSize(courseTitle, 5.5);
    docPdf.text(splitTitle, 1, 4.8);

    docPdf.setTextColor(100, 116, 139);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(12);
    docPdf.text(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), 1, 5.8);
    
    docPdf.setFontSize(10);
    docPdf.text(`ID: ${enrollmentId}`, 1, 6.2);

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

    docPdf.save(`${courseTitle.replace(/\s+/g, "_")}_Certificate.pdf`);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-screen bg-[#F3F2EF] dark:bg-[#0B1120]">
      <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F2EF] dark:bg-[#0B1120] py-8 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/50 dark:border-slate-800 p-8">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Student Profile</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-8">Manage your personal information and view your learning achievements.</p>
          
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-8 items-start">
              
              {/* Profile Image View (Base64 Upload) */}
              <div className="flex flex-col items-center gap-2 shrink-0 mx-auto sm:mx-0">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 text-center">Profile Avatar</label>
                <div className="w-32 h-32 rounded-full border-4 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400 hover:border-blue-600 transition cursor-pointer relative overflow-hidden mx-auto shadow-sm">
                  {imageFile ? (
                    <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                  ) : profileImage ? (
                    <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl">📸</span>
                  )}
                  <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                </div>
                <p className="text-xs text-center text-slate-500 dark:text-slate-400 mt-1">Click to change (Max 1MB)</p>
              </div>
              
              {/* Profile Details */}
              <div className="flex-1 w-full space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={currentUser?.email || ""}
                    disabled
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                  />
                  <p className="text-xs text-slate-400 mt-1">Email cannot be changed.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Mobile Number</label>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 7X XXX XXXX"
                      className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Address</label>
                    <input 
                      type="text" 
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Your City, Country"
                      className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>
                
                <div className="pt-4">
                  <button 
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-blue-600/30 transition-all hover:-translate-y-0.5"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

            </div>
          </form>
        </div>

        {/* Certificates & Completed Courses */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200/50 dark:border-slate-800 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">My Certificates</h2>
              <p className="text-slate-500 text-sm">Courses you have completed.</p>
            </div>
          </div>

          {completedCourses.length === 0 ? (
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-10 text-center border border-slate-200 dark:border-slate-700 border-dashed">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mx-auto text-slate-400 mb-4"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <h3 className="font-bold text-slate-700 dark:text-slate-300 text-lg">No certificates yet</h3>
              <p className="text-slate-500 text-sm mt-1">Complete all lessons in a course to earn your first certificate!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedCourses.map((enrollment) => (
                <div key={enrollment.id} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4 group hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
                  <div className="flex-1">
                    <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider bg-green-100 dark:bg-green-900/30 px-2 py-0.5 rounded mb-2 inline-block">Completed</span>
                    <h3 className="font-bold text-slate-900 dark:text-white line-clamp-1">{enrollment.courseTitle}</h3>
                    {enrollment.completedAt && (
                      <p className="text-xs text-slate-500 mt-1">
                        Finished on: {new Date(enrollment.completedAt.seconds * 1000).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <button 
                    onClick={() => generateCertificate(enrollment.courseTitle, enrollment.id)}
                    className="shrink-0 w-12 h-12 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all shadow-sm"
                    title="Download Certificate"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}