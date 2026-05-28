// app/lecturer/page.tsx
import Link from "next/link";

export default function LecturerDashboard() {
  return (
    <div className="space-y-6">
      
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Lecturer Portal 👨‍🏫</h1>
          <p className="text-gray-500 mt-1">Manage your courses, syllabus, and track student progress.</p>
        </div>
        <button className="bg-[#111827] hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg font-medium shadow-md transition flex items-center gap-2">
          <span>+</span> Create New Course
        </button>
      </div>

      {/* Lecturer Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-[#1D4ED8]">
          <h3 className="text-gray-500 text-sm font-semibold">My Active Courses</h3>
          <p className="text-3xl font-bold text-gray-800 mt-4">2</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-[#1D4ED8]">
          <h3 className="text-gray-500 text-sm font-semibold">Total Students Enrolled</h3>
          <p className="text-3xl font-bold text-gray-800 mt-4">156</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-t-[#1D4ED8]">
          <h3 className="text-gray-500 text-sm font-semibold">Pending Assignments to Grade</h3>
          <p className="text-3xl font-bold text-gray-800 mt-4">12</p>
        </div>
      </div>

      {/* Manage Courses Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mt-8">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Manage My Courses</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm border-b">
                <th className="p-4 font-semibold">Course Name</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Enrolled</th>
                <th className="p-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              <tr className="border-b hover:bg-gray-50 transition">
                <td className="p-4 font-medium text-blue-800">Complete Java Development Masterclass</td>
                <td className="p-4">
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Published</span>
                </td>
                <td className="p-4">120</td>
                <td className="p-4 text-right">
                  <button className="text-[#1D4ED8] hover:underline font-medium bg-blue-50 px-3 py-1 rounded-md">Edit Syllabus</button>
                </td>
              </tr>
              <tr className="border-b hover:bg-gray-50 transition">
                <td className="p-4 font-medium text-blue-800">Flutter Mobile App UI & Navigation</td>
                <td className="p-4">
                  <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold">Draft</span>
                </td>
                <td className="p-4">0</td>
                <td className="p-4 text-right">
                  <button className="text-[#1D4ED8] hover:underline font-medium bg-blue-50 px-3 py-1 rounded-md">Continue Editing</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}