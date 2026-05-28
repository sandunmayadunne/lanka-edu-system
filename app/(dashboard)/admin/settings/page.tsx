// app/(dashboard)/admin/settings/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { updatePassword, onAuthStateChanged, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";

export default function AdminSettings() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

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
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <h1 className="text-2xl font-bold text-gray-900">Account Settings ⚙️</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your administrative profile and security preferences.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <form onSubmit={handleUpdateProfile} className="p-8">
          
          <div className="flex flex-col md:flex-row gap-8 items-start mb-10">
            {/* Profile Image View */}
            <div className="flex-shrink-0">
              <label className="block text-sm font-semibold text-gray-700 mb-3 text-center">Profile Avatar</label>
              <div className="w-32 h-32 rounded-full border-4 border-gray-100 bg-gray-50 flex flex-col items-center justify-center text-gray-400 hover:border-[#1D4ED8] transition cursor-pointer relative overflow-hidden mx-auto shadow-sm">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-cover" />
                ) : currentImage ? (
                  <img src={currentImage} alt="Current" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl">📸</span>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
              <p className="text-xs text-center text-gray-500 mt-2">Click to change (Max 1MB)</p>
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                <input type="text" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number</label>
                <input type="tel" placeholder="+94 XX XXX XXXX" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>

              {/* Password Section */}
              <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-100">
                <h3 className="text-sm font-bold text-gray-800 mb-3">Change Password (Optional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Current Password</label>
                    <input type="password" placeholder="Required if changing password" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">New Password</label>
                    <input type="password" placeholder="Minimum 6 characters" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} />
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-6">
            <button type="submit" disabled={loading} className="bg-[#111827] hover:bg-[#1D4ED8] disabled:bg-gray-400 text-white px-8 py-3 rounded-lg font-bold transition shadow-md">
              {loading ? "Updating Profile..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}