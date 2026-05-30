// app/(dashboard)/admin/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db } from "../../../lib/firebaseConfig";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from "recharts";
import Swal from "sweetalert2";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    lecturers: 0,
    students: 0,
    totalCourses: 0,
    pendingCourses: 0,
    activeCourses: 0,
    topCourse: "N/A",
    topLecturer: "N/A",
    certificates: 0
  });

  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);

  // Chart Colors
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  const STATUS_COLORS = ['#10b981', '#f59e0b', '#64748b', '#ef4444'];

  useEffect(() => {
    // 1. Fetch Lecturers Count
    const qLecturers = query(collection(db, "users"), where("role", "==", "lecturer"));
    const unsubLecturers = onSnapshot(qLecturers, (snapshot) => {
      setStats(prev => ({ ...prev, lecturers: snapshot.size }));
    });

    // 1.5 Fetch Students Count
    const qStudents = query(collection(db, "users"), where("role", "==", "student"));
    const unsubStudents = onSnapshot(qStudents, (snapshot) => {
      setStats(prev => ({ ...prev, students: snapshot.size }));
    });

    // 2. Fetch Courses & Process Chart Data
    const qCourses = query(collection(db, "courses"));
    const unsubCourses = onSnapshot(qCourses, (snapshot) => {
      let total = 0;
      let pending = 0;
      let active = 0;
      let draft = 0;
      let deactivated = 0;
      
      const categories: Record<string, number> = {};

      snapshot.forEach((doc) => {
        const data = doc.data();
        total++;
        
        if (data.status === "Pending") pending++;
        else if (data.status === "Active") active++;
        else if (data.status === "Draft") draft++;
        else if (data.status === "Deactivated") deactivated++;

        const cat = data.category || "Uncategorized";
        categories[cat] = (categories[cat] || 0) + 1;
      });

      setStats(prev => ({ ...prev, totalCourses: total, pendingCourses: pending, activeCourses: active }));

      const formattedCategoryData = Object.keys(categories).map(key => ({
        name: key,
        count: categories[key]
      }));
      setCategoryData(formattedCategoryData);

      setStatusData([
        { name: 'Active', value: active },
        { name: 'Pending', value: pending },
        { name: 'Draft', value: draft },
        { name: 'Deactivated', value: deactivated },
      ].filter(item => item.value > 0)); 
    });

    // 3. Fetch Enrollments for Advanced Stats
    const qEnrollments = query(collection(db, "enrollments"));
    const unsubEnrollments = onSnapshot(qEnrollments, async (snapshot) => {
      let completed = 0;
      const courseCounts: Record<string, number> = {};
      
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.isCompleted || (data.completedLessons && data.totalModules && data.completedLessons.length >= data.totalModules)) {
          completed++;
        }
        const cId = data.courseId;
        if (cId) {
          courseCounts[cId] = (courseCounts[cId] || 0) + 1;
        }
      });

      // Find top course ID
      let topCId = "";
      let maxEnrolls = 0;
      Object.entries(courseCounts).forEach(([cId, count]) => {
        if (count > maxEnrolls) {
          maxEnrolls = count;
          topCId = cId;
        }
      });

      let topCourseName = "N/A";
      let topLecturerName = "N/A";

      // If we have a top course, fetch its details
      if (topCId) {
        try {
          const { getDoc, doc } = await import("firebase/firestore");
          const cDoc = await getDoc(doc(db, "courses", topCId));
          if (cDoc.exists()) {
            topCourseName = cDoc.data().title || "N/A";
            const lecId = cDoc.data().lecturerId;
            if (lecId) {
              const lecDoc = await getDoc(doc(db, "users", lecId));
              if (lecDoc.exists()) {
                topLecturerName = lecDoc.data().name || "N/A";
              }
            }
          }
        } catch (error) {
          console.error("Error fetching top course info:", error);
        }
      }

      setStats(prev => ({ 
        ...prev, 
        certificates: completed,
        topCourse: topCourseName,
        topLecturer: topLecturerName
      }));
    });

    return () => {
      unsubLecturers();
      unsubStudents();
      unsubCourses();
      unsubEnrollments();
    };
  }, []);

  // ================= SUPIRI PDF REPORT GENERATOR =================
  const handleDownloadReport = () => {
    const doc = new jsPDF();
    const date = new Date().toLocaleString();

    // 1. Premium Header Design (Navy Blue Banner)
    doc.setFillColor(17, 24, 39); // #111827
    doc.rect(0, 0, 210, 45, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(255, 255, 255);
    // Center aligned title
    doc.text("EDUSYSTEM MASTER REPORT", 105, 24, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(200, 200, 200);
    doc.text(`System Analytics & Overview  |  Generated on: ${date}`, 105, 34, { align: "center" });

    // 2. Executive Summary Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59); 
    doc.text("1. Executive Summary", 14, 60);

    // 3. Stats Grid Boxes
    // Box 1: Lecturers
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 68, 85, 28, 3, 3, "FD");
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text("Total Lecturers", 20, 78);
    doc.setFontSize(22);
    doc.setTextColor(29, 78, 216); // Blue
    doc.text(`${stats.lecturers}`, 20, 90);

    // Box 2: Total Courses
    doc.roundedRect(110, 68, 85, 28, 3, 3, "FD");
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text("Platform Courses", 116, 78);
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // Indigo
    doc.text(`${stats.totalCourses}`, 116, 90);

    // Box 3: Active Courses
    doc.roundedRect(14, 102, 85, 28, 3, 3, "FD");
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text("Active / Live Courses", 20, 112);
    doc.setFontSize(22);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text(`${stats.activeCourses}`, 20, 124);

    // Box 4: Pending Courses
    doc.roundedRect(110, 102, 85, 28, 3, 3, "FD");
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text("Pending Review", 116, 112);
    doc.setFontSize(22);
    doc.setTextColor(245, 158, 11); // Amber
    doc.text(`${stats.pendingCourses}`, 116, 124);

    // 4. Category Breakdown Table
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(30, 41, 59);
    doc.text("2. Course Categories Breakdown", 14, 150);

    // Table Header
    doc.setFillColor(241, 245, 249); 
    doc.rect(14, 158, 181, 12, "F");
    doc.setFontSize(11);
    doc.text("Category Name", 20, 166);
    doc.text("No. of Courses", 150, 166);

    // Table Body
    doc.setFont("helvetica", "normal");
    let yPos = 178;
    
    if(categoryData.length === 0) {
      doc.text("No courses available in the system yet.", 20, yPos);
    } else {
      categoryData.forEach((cat, index) => {
        doc.text(cat.name, 20, yPos);
        doc.text(`${cat.count}`, 150, yPos);
        
        // Underline separator for rows
        if (index < categoryData.length - 1) {
          doc.setDrawColor(226, 232, 240);
          doc.line(14, yPos + 4, 195, yPos + 4);
        }
        yPos += 12;
      });
    }

    // 5. Professional Footer
    doc.setDrawColor(203, 213, 225);
    doc.line(14, 280, 196, 280);
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text("Confidential & Proprietary - EduSystem Control Center", 14, 287);
    doc.text(`Page 1 of 1`, 185, 287);

    // Download the PDF
    doc.save(`EduSystem_Master_Report_${new Date().toLocaleDateString().replace(/\//g, '-')}.pdf`);
    Swal.fire("Downloaded!", "Your premium system report is ready.", "success");
  };
  // =============================================================

  return (
    <div className="space-y-8 pb-10">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden group transition-colors duration-300">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 dark:bg-blue-500/10 rounded-full blur-3xl -z-10 group-hover:bg-blue-500/10 dark:group-hover:bg-blue-500/20 transition duration-500"></div>
        <div className="relative z-10">
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight flex items-center gap-3">
            Admin Control Center <span className="inline-block animate-bounce text-2xl">🎛️</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">System overview and real-time analytical metrics.</p>
        </div>
        <div className="mt-6 md:mt-0 flex gap-3 relative z-10">
          <button 
            onClick={handleDownloadReport}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 transition-all duration-300 transform hover:-translate-y-1"
          >
            <span>📥</span> Download System Report
          </button>
        </div>
      </div>

      {/* Main Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Total Students</h3>
            <span className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg">🎓</span>
          </div>
          <p className="text-4xl font-black text-slate-800 dark:text-white mt-4">{stats.students}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Lecturers</h3>
            <span className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">👨‍🏫</span>
          </div>
          <p className="text-4xl font-black text-slate-800 dark:text-white mt-4">{stats.lecturers}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Total Courses</h3>
            <span className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">📚</span>
          </div>
          <p className="text-4xl font-black text-slate-800 dark:text-white mt-4">{stats.totalCourses}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all relative overflow-hidden hover:-translate-y-1">
          {stats.pendingCourses > 0 && <div className="absolute top-0 right-0 w-2 h-full bg-amber-400 animate-pulse"></div>}
          <div className="flex items-center justify-between">
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Pending Review</h3>
            <span className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">⏳</span>
          </div>
          <p className="text-4xl font-black text-slate-800 dark:text-white mt-4">{stats.pendingCourses}</p>
        </div>
      </div>

      {/* Advanced Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl shadow-lg border border-blue-500 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-blue-100 text-sm font-bold uppercase tracking-wider">Top Course</h3>
            <span className="text-2xl">🔥</span>
          </div>
          <div>
            <p className="text-2xl font-black leading-tight line-clamp-2">{stats.topCourse}</p>
            <p className="text-blue-200 text-xs mt-2 font-medium">Most Enrolled Course</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-6 rounded-2xl shadow-lg border border-emerald-500 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-emerald-100 text-sm font-bold uppercase tracking-wider">Top Lecturer</h3>
            <span className="text-2xl">⭐</span>
          </div>
          <div>
            <p className="text-2xl font-black leading-tight line-clamp-2">{stats.topLecturer}</p>
            <p className="text-emerald-200 text-xs mt-2 font-medium">Highest Student Followings</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-6 rounded-2xl shadow-lg border border-amber-400 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-amber-100 text-sm font-bold uppercase tracking-wider">Certificates</h3>
            <span className="text-2xl">🏆</span>
          </div>
          <div>
            <p className="text-4xl font-black">{stats.certificates}</p>
            <p className="text-amber-100 text-xs mt-2 font-medium">Total Certificates Released</p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Category Bar Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Courses by Category</h3>
          <div className="h-80 w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} vertical={false} />
                  <XAxis dataKey="name" tick={{fill: '#64748b', fontSize: 12}} axisLine={false} tickLine={false} />
                  <YAxis tick={{fill: '#64748b', fontSize: 12}} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    cursor={{fill: 'rgba(59, 130, 246, 0.1)'}} 
                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}} 
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]}>
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">No course data available yet.</div>
            )}
          </div>
        </div>

        {/* Status Pie Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Course Status Distribution</h3>
          <div className="h-80 w-full">
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={
                        entry.name === 'Active' ? STATUS_COLORS[0] : 
                        entry.name === 'Pending' ? STATUS_COLORS[1] : 
                        entry.name === 'Draft' ? STATUS_COLORS[2] : STATUS_COLORS[3]
                      } />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">No course statuses available yet.</div>
            )}
          </div>
        </div>

      </div>

      {/* Quick Access Footer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/admin/manage-lecturers" className="group bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg border border-slate-700 flex justify-between items-center transition-all hover:scale-[1.02]">
          <div>
            <h3 className="text-white font-bold text-lg">Lecturers Manager</h3>
            <p className="text-slate-400 text-sm mt-1">Review pending bio updates and manage accounts</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white group-hover:bg-white/20 transition-colors">
            →
          </div>
        </Link>
        <Link href="/admin/manage-courses" className="group bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl shadow-lg border border-blue-500 flex justify-between items-center transition-all hover:scale-[1.02]">
          <div>
            <h3 className="text-white font-bold text-lg">Courses Manager</h3>
            <p className="text-blue-100 text-sm mt-1">Approve published courses and review syllabus updates</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white group-hover:bg-white/30 transition-colors">
            →
          </div>
        </Link>
      </div>

    </div>
  );
}