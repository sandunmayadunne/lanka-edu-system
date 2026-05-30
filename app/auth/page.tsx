// app/auth/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../lib/firebaseConfig";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import Image from "next/image";
import Link from "next/link"; // අනිවාර්යයෙන්ම Link import කරන්න
import { useTheme } from "../../components/ThemeProvider";

const slideData = [
  {
    image: "/professional_woman_office.png",
    title: "Empowering Educators",
    desc: "\"EduSystem's new lecturer portal has transformed how I interact with my students and manage coursework.\""
  },
  {
    image: "/professional_admin_office.png",
    title: "Streamlined Administration",
    desc: "\"Managing courses, staff, and system settings has never been easier with the new centralized admin console.\""
  },
  {
    image: "/modern_campus_building.png",
    title: "Modernizing Education",
    desc: "\"Bringing the entire campus ecosystem into one unified, secure, and lightning-fast digital platform.\""
  }
];

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button 
      onClick={toggleTheme}
      className="p-3 rounded-full bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white shadow-sm hover:scale-105 transition-all"
    >
      {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}

export default function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false); 
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideData.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await setPersistence(auth, keepSignedIn ? browserLocalPersistence : browserSessionPersistence);

      if (isSignUp) {
        if (!name) {
          setError("Full name is required for registration.");
          setLoading(false);
          return;
        }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          name: name,
          email: email,
          role: "student",
          status: "Active",
          createdAt: new Date(),
          profileImage: ""
        });

        window.location.href = "/student"; 
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.role === "admin") {
            window.location.href = "/admin";
          } else if (userData.role === "lecturer") {
            window.location.href = "/lecturer";
          } else if (userData.role === "student") {
            window.location.href = "/student";
          } else {
            setError("User role not found!");
          }
        } else {
          setError("User profile details missing in database.");
        }
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError("This email is already registered. Please log in.");
      } else {
        setError("Invalid credentials or error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full flex bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-300 relative">
      
      <div className="absolute top-4 right-4 lg:top-6 lg:right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Left Column - Form */}
      <div className="w-full lg:w-[45%] h-full flex flex-col justify-between p-[clamp(1rem,4vh,2.5rem)] relative z-10 bg-white dark:bg-[#0B1120] shadow-[20px_0_40px_rgba(0,0,0,0.03)] dark:shadow-none transition-colors duration-300 overflow-y-auto custom-scrollbar">
        
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-100/50 dark:bg-blue-600/10 rounded-full blur-[100px] transition-colors duration-300"></div>
        </div>
        
        {/* ============================================================== */}
        {/* අලුතින් හදපු තැන: ලෝගෝ එක Click කරාම Main Page එකට යන්න Link එකක් දැම්මා */}
        {/* ============================================================== */}
        <Link href="/" className="flex items-center gap-3 shrink-0 mb-4 group w-fit cursor-pointer hover:opacity-80 transition-opacity">
          <img src="/assets/logo.png" alt="EduSystem" className="w-[clamp(2.5rem,6vh,3rem)] h-[clamp(2.5rem,6vh,3rem)] object-contain drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] group-hover:scale-105 transition-transform" />
          <h1 className="text-[clamp(1.25rem,3vh,1.5rem)] font-bold tracking-widest text-slate-800 dark:text-white">
            EDU<span className="text-blue-600 dark:text-blue-500">SYSTEM</span>
          </h1>
        </Link>
        {/* ============================================================== */}

        <div className="max-w-md w-full mx-auto flex flex-col my-auto flex-1 justify-center shrink min-h-0 py-4">
          <div className="mb-6 shrink-0">
            <h2 className="text-3xl font-black tracking-tight mb-2 text-slate-900 dark:text-white transition-colors duration-300">
              {isSignUp ? "Create Student Account 🎓" : "Welcome to EduSystem"}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed transition-colors duration-300">
              {isSignUp 
                ? "Register to enroll in world-class courses and start your learning journey." 
                : "Enter your credentials to access your portal securely."}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm font-medium mb-4 animate-fade-in flex items-center gap-3 shadow-sm shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleAuth} className="flex flex-col gap-4 flex-1 shrink-0 justify-center">
            
            {isSignUp && (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1 transition-colors duration-300">Full Name</label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl blur opacity-0 group-hover:opacity-10 dark:group-hover:opacity-20 transition duration-300"></div>
                  <input 
                    type="text" 
                    placeholder="e.g., Your Full Name" 
                    className="relative w-full bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 px-4 py-3 rounded-xl outline-none focus:border-blue-500 focus:ring-4 dark:focus:ring-1 focus:ring-blue-500/10 dark:focus:ring-blue-500 transition-all shadow-sm dark:shadow-inner text-sm"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isSignUp}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1 transition-colors duration-300">Email Address</label>
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl blur opacity-0 group-hover:opacity-10 dark:group-hover:opacity-20 transition duration-300"></div>
                <input 
                  type="email" 
                  placeholder="name@example.com" 
                  className="relative w-full bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 px-4 py-3 rounded-xl outline-none focus:border-blue-500 focus:ring-4 dark:focus:ring-1 focus:ring-blue-500/10 dark:focus:ring-blue-500 transition-all shadow-sm dark:shadow-inner text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300 ml-1 transition-colors duration-300">Password</label>
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl blur opacity-0 group-hover:opacity-10 dark:group-hover:opacity-20 transition duration-300"></div>
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="relative w-full bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 pl-4 pr-12 py-3 rounded-xl outline-none focus:border-blue-500 focus:ring-4 dark:focus:ring-1 focus:ring-blue-500/10 dark:focus:ring-blue-500 transition-all shadow-sm dark:shadow-inner text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors z-10"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  )}
                </button>
              </div>
            </div>

            {!isSignUp && (
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className="relative flex items-center justify-center w-4 h-4 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 group-hover:border-blue-500 transition-colors shadow-sm dark:shadow-none">
                    <input 
                      type="checkbox" 
                      className="opacity-0 absolute w-full h-full cursor-pointer" 
                      checked={keepSignedIn}
                      onChange={(e) => setKeepSignedIn(e.target.checked)}
                    />
                    <svg className={`w-3 h-3 text-blue-600 dark:text-blue-500 ${keepSignedIn ? 'block' : 'hidden'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-300 transition-colors">Keep me signed in</span>
                </label>
                <a href="#" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors">Recover Password</a>
              </div>
            )}

            <div className="pt-2">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-3.5 rounded-xl font-bold tracking-wide transition-all duration-300 shadow-[0_8px_20px_rgba(37,99,235,0.2)] hover:shadow-[0_12px_25px_rgba(37,99,235,0.3)] transform hover:-translate-y-0.5 disabled:opacity-70 disabled:hover:translate-y-0 text-sm uppercase"
              >
                {loading ? "PROCESSING..." : isSignUp ? "REGISTER NOW" : "SIGN IN TO PORTAL"}
              </button>
            </div>

            <div className="text-center mt-4">
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}
                <button 
                  type="button" 
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="ml-2 text-blue-600 dark:text-blue-400 font-bold hover:underline"
                >
                  {isSignUp ? "Log In" : "Sign Up"}
                </button>
              </p>
            </div>

          </form>
        </div>
      </div>

      <div className="hidden lg:block lg:w-[55%] h-full relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/40 via-transparent to-transparent z-10"></div>
        <div className="absolute inset-0 bg-blue-900/10 mix-blend-overlay z-10"></div>
        
        {slideData.map((slide, index) => (
          <div key={index} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? 'opacity-100' : 'opacity-0'}`}>
            <Image src={slide.image} alt={slide.title} fill style={{ objectFit: 'cover', objectPosition: 'center top' }} priority={index === 0} />
          </div>
        ))}
      </div>
    </div>
  );
}