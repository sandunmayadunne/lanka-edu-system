// app/(dashboard)/admin/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db } from "../../../lib/firebaseConfig";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import Link from "next/link";

export default function AdminDashboard() {
  const [lecturerCount, setLecturerCount] = useState(0);

  // Real-time get count of lecturers
  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", "lecturer"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLecturerCount(snapshot.size); // Returns the number of documents
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="space-y-6">
      
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Control Center 🎛️</h1>
          <p className="text-gray-500 mt-1">System overview and quick management actions.</p>
        </div>
      </div>

      {/* Main Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        
        {/* Lecturers Stat Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Registered Lecturers</h3>
            <span className="p-3 bg-blue-50 text-[#1D4ED8] rounded-lg text-xl">👨‍🏫</span>
          </div>
          <p className="text-4xl font-bold text-gray-800 mt-4">{lecturerCount}</p>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <Link href="/admin/manage-lecturers" className="text-[#1D4ED8] text-sm font-semibold hover:underline">
              View Directory →
            </Link>
          </div>
        </div>

        {/* Courses Stat Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Platform Courses</h3>
            <span className="p-3 bg-blue-50 text-[#1D4ED8] rounded-lg text-xl">📚</span>
          </div>
          <p className="text-4xl font-bold text-gray-800 mt-4">0</p>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <span className="text-gray-400 text-sm font-semibold">Course approval pending</span>
          </div>
        </div>

        {/* System Health Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">System Status</h3>
            <span className="p-3 bg-green-50 text-green-600 rounded-lg text-xl">⚡</span>
          </div>
          <p className="text-2xl font-bold text-green-600 mt-4">All Systems Operational</p>
          <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-400 font-medium">
            Last checked: Just now
          </div>
        </div>

      </div>

      {/* Quick Actions / Getting Started */}
      <div className="bg-[#111827] rounded-xl p-8 text-white shadow-lg mt-8 flex flex-col md:flex-row items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Ready to scale your platform?</h2>
          <p className="text-gray-400 mt-2 max-w-xl">
            Start by onboarding expert lecturers. Once registered, they can login to their own portals to build course syllabus and upload content.
          </p>
        </div>
        <Link 
          href="/admin/manage-lecturers" 
          className="mt-6 md:mt-0 bg-[#1D4ED8] hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-bold shadow-md transition"
        >
          + Add New Lecturer
        </Link>
      </div>

    </div>
  );
}