// app/(dashboard)/layout.tsx
"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "../../lib/firebaseConfig";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  
  // User ge okkoma details ganna state eka (Role ekath ekkama)
  const [userData, setUserData] = useState({ name: "Loading...", profileImage: "", role: "" });
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData({
            name: data.name || "System User",
            profileImage: data.profileImage || "",
            role: data.role || "" // Admin da Lecturer da kiyala gannawa
          });
        }
      } else {
        router.push("/auth"); // Log wela naththam auto login page ekata yawanawa
      }
      setIsChecking(false);
    });
    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/auth");
    } catch (error) {
      console.error("Error logging out: ", error);
    }
  };

  const navItemClass = (path: string) => {
    // Exact match ekak hari, sub-page ekak hari nam active karanawa
    const isActive = pathname === path || (pathname.startsWith(path) && path !== "/admin" && path !== "/lecturer");
    
    return isActive 
      ? "flex items-center px-4 py-3 bg-[#1D4ED8] text-white rounded-lg shadow-md transition" 
      : "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition";
  };

  if (isChecking) {
    return <div className="flex h-screen w-full items-center justify-center bg-[#111827] text-white">Loading EduSystem...</div>;
  }

  return (
    <div className="flex h-screen w-full">
      
      {/* Dynamic Sidebar */}
      <aside className="w-64 bg-[#111827] text-white flex flex-col shadow-2xl z-20">
        <div className="h-20 flex items-center justify-center border-b border-gray-800">
          <h1 className="text-2xl font-bold tracking-wider text-white">
            EDU<span className="text-[#1D4ED8]">SYSTEM</span>
          </h1>
        </div>
        
        <nav className="flex-1 px-4 py-8 space-y-3">
          
          {/* ================= ADMIN MENU ================= */}
          {userData.role === "admin" && (
            <>
              <Link href="/admin" className={pathname === "/admin" ? navItemClass("/admin") : navItemClass("/admin_inactive")}>
                <span className="mr-3">📊</span> Dashboard Overview
              </Link>
              <Link href="/admin/manage-lecturers" className={navItemClass("/admin/manage-lecturers")}>
                <span className="mr-3">👨‍🏫</span> Manage Lecturers
              </Link>
              <Link href="/admin/manage-courses" className={navItemClass("/admin/manage-courses")}>
                <span className="mr-3">📚</span> Course Approvals
              </Link>
              <Link href="/admin/settings" className={navItemClass("/admin/settings")}>
                <span className="mr-3">⚙️</span> Settings
              </Link>
            </>
          )}

          {/* ================= LECTURER MENU ================= */}
          {userData.role === "lecturer" && (
            <>
              <Link href="/lecturer" className={pathname === "/lecturer" ? navItemClass("/lecturer") : navItemClass("/lecturer_inactive")}>
                <span className="mr-3">👨‍🏫</span> My Dashboard
              </Link>
              <Link href="/lecturer/course-builder" className={navItemClass("/lecturer/course-builder")}>
                <span className="mr-3">🛠️</span> Course Builder
              </Link>
              <Link href="/lecturer/my-courses" className={navItemClass("/lecturer/my-courses")}>
                <span className="mr-3">📚</span> My Courses
              </Link>
              {/* Aluthin dapu Settings Link eka */}
              <Link href="/lecturer/settings" className={navItemClass("/lecturer/settings")}>
                <span className="mr-3">⚙️</span> Profile Settings
              </Link>
            </>
          )}

        </nav>

        <div className="p-4 border-t border-gray-800">
          <button onClick={handleLogout} className="w-full py-2.5 px-4 bg-gray-800 hover:bg-red-600 text-white rounded-lg transition text-sm font-semibold flex items-center justify-center gap-2">
            <span>🚪</span> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Dynamic Header */}
        <header className="h-20 bg-white shadow-sm border-b flex items-center justify-between px-8 z-10">
          <h2 className="text-xl font-semibold text-gray-700">
            {userData.role === "admin" ? "Administrator Console" : "Lecturer Portal"}
          </h2>
          <div className="flex items-center gap-4">
            
            {userData.profileImage ? (
              <img src={userData.profileImage} alt="Profile" className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-100 shadow-sm" />
            ) : (
              <div className="w-10 h-10 bg-[#1D4ED8] text-white rounded-full flex items-center justify-center font-bold shadow-sm ring-2 ring-blue-100">
                {userData.name.charAt(0)}
              </div>
            )}
            
            <div>
              <p className="text-sm font-bold text-gray-800">{userData.name}</p>
              <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 block"></span> {userData.role === "admin" ? "Super Admin" : "Lecturer"}
              </p>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-8">
          {children}
        </div>
      </main>
    </div>
  );
}