// app/(dashboard)/admin/settings/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { updatePassword, onAuthStateChanged, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { useTheme } from "../../../../components/ThemeProvider";

export default function AdminSettings() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  
  const { theme, toggleTheme } = useTheme();

  // Load current admin data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setName(data.name || "");
          setPhone(data.phone || "");
          setCurrentImage(data.profileImage || "");
        }
      }
    });
    return () => unsubscribe();
  }, []);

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
    if (!userId) return;

    if (imageFile && imageFile.size > 1048576) {
      alert("Image is too large! Please select an image smaller than 1MB.");
      return;
    }

    setLoading(true);
    try {
      let base64Image = currentImage;
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      // 1. Update Password Logic with Re-authentication
      if (newPassword && newPassword.length >= 6) {
        if (!currentPassword) {
          alert("Please enter your Current Password to set a new password.");
          setLoading(false);
          return;
        }

        const user = auth.currentUser;
        if (user && user.email) {
          // Re-authenticate user
          const credential = EmailAuthProvider.credential(user.email, currentPassword);
          await reauthenticateWithCredential(user, credential);
          
          // Update to new password
          await updatePassword(user, newPassword);
          setCurrentPassword("");
          setNewPassword("");
        }
      }

      // 2. Update Firestore Database
      await updateDoc(doc(db, "users", userId), {
        name,
        phone,
        profileImage: base64Image,
      });

      alert("Admin profile updated successfully!");
      window.location.reload(); 
    } catch (error: any) {
      console.error("Update error:", error);
      // Firebase errors custom alert eken pennanawa
      if (error.code === 'auth/invalid-credential') {
        alert("Incorrect current password. Please try again.");
      } else {
        alert(error.message || "Could not update profile.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 border-t-4 border-t-blue-600 transition-colors duration-300">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Account Settings ⚙️</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage your administrative profile and security preferences.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors duration-300">
        <form onSubmit={handleUpdateProfile} className="p-4 sm:p-8">
          
          <div className="flex flex-col md:flex-row gap-8 items-start mb-10">
            {/* Profile Image View */}
            <div className="flex-shrink-0 mx-auto md:mx-0">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 text-center">Profile Avatar</label>
              <div className="w-32 h-32 rounded-full border-4 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400 hover:border-blue-600 transition cursor-pointer relative overflow-hidden mx-auto shadow-sm">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                ) : currentImage ? (
                  <img src={currentImage} alt="Current" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl">📸</span>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
              <p className="text-xs text-center text-slate-500 dark:text-slate-400 mt-2">Click to change (Max 1MB)</p>
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input type="text" className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600 transition-colors" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
                <input type="tel" placeholder="+94 XX XXX XXXX" className="w-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600 transition-colors" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>

              {/* Password Section */}
              <div className="md:col-span-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Change Password (Optional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Current Password</label>
                    <input type="password" placeholder="Required if changing password" className="w-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600 transition-colors" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">New Password</label>
                    <input type="password" placeholder="Minimum 6 characters" className="w-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-600 transition-colors" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} />
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-6">
            <button type="submit" disabled={loading} className="w-full sm:w-auto bg-slate-900 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:bg-slate-400 text-white px-8 py-3 rounded-lg font-bold transition-colors shadow-md">
              {loading ? "Updating Profile..." : "Save Changes"}
            </button>
          </div>
        </form>

        {/* Application Preferences Section (Theme) - Moved below Save Button */}
        <div className="p-4 sm:p-8 pt-0">
          <div className="mt-2 pt-6 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4">Application Preferences</h3>
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">Dark Mode</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Switch between light and dark themes for the portal.</p>
              </div>
              <button 
                type="button"
                onClick={toggleTheme}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${theme === 'dark' ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <span className="sr-only">Toggle Dark Mode</span>
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}