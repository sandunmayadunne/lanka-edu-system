// app/(dashboard)/layout.tsx
"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "../../lib/firebaseConfig";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot } from "firebase/firestore";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  
  const [userData, setUserData] = useState({ name: "Loading...", profileImage: "", role: "" });
  const [isChecking, setIsChecking] = useState(true);

  // Notifications States
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [readNotifs, setReadNotifs] = useState<string[]>([]); // Kiyawapu notifications save karaganna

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
            role: data.role || "" 
          });
        }
        
        // Kalin kiyawapu (view karapu) notifications id tika local storage eken gannawa
        const storedReadNotifs = localStorage.getItem(`readNotifs_${user.uid}`);
        if (storedReadNotifs) {
          setReadNotifs(JSON.parse(storedReadNotifs));
        }

      } else {
        router.push("/auth"); 
      }
      setIsChecking(false);
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (userData.role === "admin") {
      const qCourses = query(collection(db, "courses"), where("status", "==", "Pending"));
      const unsubCourses = onSnapshot(qCourses, (snapshot) => {
        let notifs: any[] = [];
        snapshot.forEach(doc => {
          notifs.push({
            id: doc.id,
            title: doc.data().title || "Untitled Course",
            message: "New course pending approval",
            time: doc.data().createdAt?.toDate()?.toLocaleDateString() || "Recently",
            link: "/admin/manage-courses"
          });
        });
        
        const qBios = query(collection(db, "users"), where("isBioPending", "==", true));
        const unsubBios = onSnapshot(qBios, (bioSnap) => {
          let bioNotifs: any[] = [];
          bioSnap.forEach(bDoc => {
            bioNotifs.push({
              id: `bio-${bDoc.id}`,
              title: bDoc.data().name || "Lecturer",
              message: "Pending biography update",
              time: "Action Required",
              link: "/admin/manage-lecturers"
            });
          });
          setNotifications([...notifs, ...bioNotifs]);
        });
        return () => unsubBios();
      });
      return () => unsubCourses();
      
    } else if (userData.role === "lecturer" && auth.currentUser) {
      const q = query(collection(db, "courses"), where("lecturerId", "==", auth.currentUser.uid));
      const unsub = onSnapshot(q, (snapshot) => {
        const notifs: any[] = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.status === "Active") {
            notifs.push({
              id: `act-${doc.id}`,
              title: data.title || "Course",
              message: "Your course is now Active!",
              time: "Live",
              link: `/lecturer/my-courses/${doc.id}`
            });
          } else if (data.status === "Draft" && data.hasPendingUpdate === false) {
             notifs.push({
              id: `rej-${doc.id}`,
              title: data.title || "Course",
              message: "Course requires modifications (Draft)",
              time: "Action Required",
              link: `/lecturer/course-builder?edit=${doc.id}`
            });
          }
        });
        setNotifications(notifs);
      });
      return () => unsub();
    }
  }, [userData.role]);

  // Read karapu nathi ewa witharak count karanna
  const unreadCount = notifications.filter(n => !readNotifs.includes(n.id)).length;

  const handleNotificationClick = () => {
    setIsNotificationOpen(!isNotificationOpen);
    
    // Dropdown eka open karapu gaman okkoma "Read" (clear) wenawa
    if (!isNotificationOpen && notifications.length > 0) {
      const allIds = notifications.map(n => n.id);
      setReadNotifs(allIds);
      if (auth.currentUser) {
        localStorage.setItem(`readNotifs_${auth.currentUser.uid}`, JSON.stringify(allIds));
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/auth");
    } catch (error) {
      console.error("Error logging out: ", error);
    }
  };

  const navItemClass = (path: string) => {
    const isActive = pathname === path || (pathname.startsWith(path) && path !== "/admin" && path !== "/lecturer");
    return isActive 
      ? "flex items-center px-4 py-3 bg-[#1D4ED8] text-white rounded-lg shadow-md transition" 
      : "flex items-center px-4 py-3 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white rounded-lg transition";
  };

  if (pathname.startsWith("/student")) {
    return <>{children}</>;
  }

  if (isChecking) {
    return <div className="flex h-screen w-full items-center justify-center bg-[#111827] text-white">Loading EduSystem...</div>;
  }

  return (
    <div className="flex h-screen w-full">
      
      {/* Dynamic Sidebar */}
      <aside className="w-64 bg-white dark:bg-[#0B1120] text-gray-800 dark:text-white flex flex-col shadow-2xl z-20 transition-colors border-r border-gray-200 dark:border-slate-800">
        <div className="h-20 flex items-center justify-center border-b border-gray-200 dark:border-slate-800 transition-colors">
          <h1 className="text-2xl font-black tracking-wider text-gray-900 dark:text-white">
            EDU<span className="text-[#1D4ED8]">SYSTEM</span>
          </h1>
        </div>
        
        <nav className="flex-1 px-4 py-8 flex flex-col gap-2">
          
          {/* ================= ADMIN MENU ================= */}
          {userData.role === "admin" && (
            <>
              <Link href="/admin" className={pathname === "/admin" ? navItemClass("/admin") : navItemClass("/admin_inactive")}>
                <span className="mr-3 text-xl">📊</span> Dashboard Overview
              </Link>
              <Link href="/admin/manage-lecturers" className={navItemClass("/admin/manage-lecturers")}>
                <span className="mr-3 text-xl">👨‍🏫</span> Manage Lecturers
              </Link>
              <Link href="/admin/manage-courses" className={navItemClass("/admin/manage-courses")}>
                <span className="mr-3 text-xl">📚</span> Manage Courses
              </Link>
              <Link href="/admin/manage-students" className={navItemClass("/admin/manage-students")}>
                <span className="mr-3 text-xl">🎓</span> Manage Students
              </Link>
              
              <div className="flex-1"></div>
              
              <Link href="/admin/settings" className={navItemClass("/admin/settings")}>
                <span className="mr-3 text-xl">⚙️</span> Settings
              </Link>
            </>
          )}

          {/* ================= LECTURER MENU ================= */}
          {userData.role === "lecturer" && (
            <>
              <Link href="/lecturer" className={pathname === "/lecturer" ? navItemClass("/lecturer") : navItemClass("/lecturer_inactive")}>
                <span className="mr-3 text-xl">👨‍🏫</span> My Dashboard
              </Link>
              <Link href="/lecturer/course-builder" className={navItemClass("/lecturer/course-builder")}>
                <span className="mr-3 text-xl">🛠️</span> Course Builder
              </Link>
              <Link href="/lecturer/my-courses" className={navItemClass("/lecturer/my-courses")}>
                <span className="mr-3 text-xl">📚</span> My Courses
              </Link>
              
              <div className="flex-1"></div>
              
              <Link href="/lecturer/settings" className={navItemClass("/lecturer/settings")}>
                <span className="mr-3 text-xl">⚙️</span> Profile Settings
              </Link>
            </>
          )}

        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-slate-800 transition-colors">
          <button onClick={handleLogout} className="w-full py-2.5 px-4 bg-gray-100 dark:bg-gray-800 hover:bg-red-500 hover:text-white text-gray-700 dark:text-white rounded-lg transition text-sm font-semibold flex items-center justify-center gap-2">
            <span>🚪</span> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-slate-950 transition-colors">
        {/* Dynamic Header */}
        <header className="h-20 bg-white dark:bg-slate-900 shadow-sm border-b border-gray-200 dark:border-slate-800 flex items-center justify-between px-8 z-10 transition-colors">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">
            {userData.role === "admin" ? "Administrator Console" : "Lecturer Portal"}
          </h2>
          <div className="flex items-center gap-6">
            
            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={handleNotificationClick}
                className="relative p-2 text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white transition rounded-full hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                
                {/* Meke unreadCount > 0 thiyenakan wthryi rathu pata badge eka pennanne */}
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-slate-900">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Dropdown */}
              {isNotificationOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-100 dark:border-slate-700 z-50 overflow-hidden transform origin-top-right transition-all">
                  <div className="p-4 bg-gray-50 dark:bg-slate-900 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900 dark:text-white">Notifications</h3>
                    <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400 px-2 py-1 rounded-full font-bold">{unreadCount} New</span>
                  </div>
                  
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-gray-500 dark:text-slate-400">
                        You're all caught up!
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                        {notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            onClick={() => {
                              setIsNotificationOpen(false);
                              router.push(notif.link);
                            }}
                            className="p-4 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition cursor-pointer block"
                          >
                            <p className="text-sm font-bold text-gray-900 dark:text-white flex justify-between items-start">
                              {notif.title}
                              <span className="text-blue-500 text-xs mt-0.5">↗</span>
                            </p>
                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{notif.message}</p>
                            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-2 font-bold">{notif.time}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <div className="h-8 w-px bg-gray-300 dark:bg-slate-700"></div>

            <div className="flex items-center gap-3">
            
            {userData.profileImage ? (
              <img src={userData.profileImage} alt="Profile" className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-100 shadow-sm" />
            ) : (
              <div className="w-10 h-10 bg-[#1D4ED8] text-white rounded-full flex items-center justify-center font-bold shadow-sm ring-2 ring-blue-100">
                {userData.name.charAt(0)}
              </div>
            )}
            
            <div className="flex flex-col text-right">
              <p className="text-sm font-bold text-gray-900 dark:text-white">{userData.name}</p>
              <p className="text-xs text-green-600 dark:text-green-400 font-bold flex items-center justify-end gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse block"></span> {userData.role === "admin" ? "Super Admin" : "Lecturer"}
              </p>
            </div>
          </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}