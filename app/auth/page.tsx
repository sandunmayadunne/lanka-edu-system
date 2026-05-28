// app/auth/page.tsx
"use client";
import { useState } from "react";
import { auth, db } from "../../lib/firebaseConfig";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // 1. Firebase walin user wa login karanawa
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Database eken check karanawa meya kowda kiyala (Role eka)
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Role ekata anuwa hari page ekata yawanawa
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
    } catch (err: any) {
      console.error(err);
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border-t-4 border-[#1D4ED8]">
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-wider text-[#111827] mb-2">
            EDU<span className="text-[#1D4ED8]">SYSTEM</span>
          </h1>
          <p className="text-gray-500 text-sm">Sign in to your account to continue</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium mb-5 text-center border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
            <input 
              type="email" 
              placeholder="e.g., admin@edusystem.com" 
              className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end">
            <a href="#" className="text-sm text-[#1D4ED8] font-medium hover:underline">Forgot password?</a>
          </div>
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#111827] hover:bg-[#1D4ED8] text-white p-3 rounded-lg font-bold transition duration-300 shadow-md flex justify-center items-center"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

      </div>
    </div>
  );
}