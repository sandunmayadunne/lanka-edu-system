// app/(dashboard)/lecturer/settings/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth, db } from "../../../../lib/firebaseConfig";
import { doc, getDoc, updateDoc, deleteField } from "firebase/firestore";
import { updatePassword, onAuthStateChanged, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import Swal from "sweetalert2"; // Beautiful alerts library eka damma

export default function LecturerSettings() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  
  // Bio States
  const [currentBio, setCurrentBio] = useState(""); 
  const [newBio, setNewBio] = useState(""); 
  const [isBioPending, setIsBioPending] = useState(false);
  const [bioStatus, setBioStatus] = useState(""); 
  const [bioRejectionReason, setBioRejectionReason] = useState(""); 
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImage, setCurrentImage] = useState("");
  
  const [basicLoading, setBasicLoading] = useState(false);
  const [bioLoading, setBioLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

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
          setEmail(data.email || "");
          setCurrentImage(data.profileImage || "");
          
          setCurrentBio(data.qualifications || "");
          setNewBio(data.qualifications || ""); 
          
          setBioStatus(data.bioStatus || "");
          setBioRejectionReason(data.bioRejectionReason || "");
          setIsBioPending(data.isBioPending || false);

          if (data.isBioPending) {
            setNewBio(data.pendingBio || ""); 
          }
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

  const handleBasicUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    if (imageFile && imageFile.size > 1048576) {
      Swal.fire("Too Large", "Image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    setBasicLoading(true);
    try {
      let base64Image = currentImage;
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      if (newPassword && newPassword.length >= 6) {
        if (!currentPassword) {
          Swal.fire("Required", "Please enter your Current Password to set a new password.", "info");
          setBasicLoading(false);
          return;
        }
        const user = auth.currentUser;
        if (user && user.email) {
          const credential = EmailAuthProvider.credential(user.email, currentPassword);
          await reauthenticateWithCredential(user, credential);
          await updatePassword(user, newPassword);
          setCurrentPassword("");
          setNewPassword("");
        }
      }

      await updateDoc(doc(db, "users", userId), {
        name,
        phone,
        profileImage: base64Image,
      });

      Swal.fire("Success", "Basic Profile updated successfully!", "success");
      window.location.reload(); 
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", error.message || "Could not update profile.", "error");
    } finally {
      setBasicLoading(false);
    }
  };

  const handleBioUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setBioLoading(true);
    try {
      if (newBio !== currentBio) {
        await updateDoc(doc(db, "users", userId), {
          pendingBio: newBio,
          isBioPending: true,
          bioStatus: "Pending", 
          bioRejectionReason: "" 
        });
        Swal.fire("Sent!", "Bio update sent for Admin approval!", "success");
        window.location.reload();
      } else {
        Swal.fire("No Changes", "No changes made to the bio.", "info");
      }
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", "Could not request bio update.", "error");
    } finally {
      setBioLoading(false);
    }
  };

  // 3. OK Button eka obuwama run wena function eka (Delete fields from database)
  const handleClearRejection = async () => {
    if (!userId) return;
    try {
      // Empty string yawanne nathuwa database ekenma fields tika makala danawa
      await updateDoc(doc(db, "users", userId), {
        bioStatus: deleteField(),
        bioRejectionReason: deleteField(),
        isBioPending: false, // Meka false wenna oni ayeth form eka normal wenna
        pendingBio: deleteField() 
      });
      
      // UI eke states reset karanawa
      setBioStatus("");
      setBioRejectionReason("");
      setNewBio(currentBio); 
      setIsBioPending(false);
      
      Swal.fire("Cleared", "Feedback acknowledged. Database optimized!", "success");
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Could not clear rejection data.", "error");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <h1 className="text-2xl font-bold text-gray-900">My Profile 👨‍🏫</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your account details and professional portfolio.</p>
      </div>

      {/* Personal Details Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-[#111827] text-white p-4 px-6">
          <h2 className="text-lg font-semibold">Personal Details & Security</h2>
        </div>
        <form onSubmit={handleBasicUpdate} className="p-8">
          <div className="flex flex-col md:flex-row gap-8 items-start mb-6">
            <div className="flex-shrink-0">
              <label className="block text-sm font-semibold text-gray-700 mb-3 text-center">Profile Photo</label>
              <div className="w-32 h-32 rounded-full border-4 border-gray-100 bg-gray-50 flex flex-col items-center justify-center text-gray-400 hover:border-[#1D4ED8] transition cursor-pointer relative overflow-hidden mx-auto shadow-sm">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-contain" />
                ) : currentImage ? (
                  <img src={currentImage} alt="Current" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-3xl">📸</span>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                <input type="text" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                <input type="email" value={email} disabled className="w-full border border-gray-200 p-3 rounded-lg outline-none bg-gray-100 text-gray-500 cursor-not-allowed" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number</label>
                <input type="tel" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100">
            <h3 className="text-sm font-bold text-gray-800 mb-4">Change Password (Optional)</h3>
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

          <div className="flex justify-end pt-6 mt-6 border-t border-gray-100">
            <button type="submit" disabled={basicLoading} className="bg-[#111827] hover:bg-[#1D4ED8] text-white px-8 py-3 rounded-lg font-bold transition shadow-md">
              {basicLoading ? "Saving..." : "Update Basic Info"}
            </button>
          </div>
        </form>
      </div>

      {/* Professional Bio Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-blue-50 text-[#1D4ED8] p-4 px-6 border-b border-blue-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Professional Qualifications & Bio</h2>
          <span className="text-2xl">🎓</span>
        </div>
        
        <form onSubmit={handleBioUpdate} className="p-8">
          
          {/* Review Pending Status */}
          {isBioPending && bioStatus === "Pending" && (
            <div className="mb-5 p-4 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg text-sm flex items-start gap-3 shadow-sm">
              <span className="text-xl">⏳</span>
              <div>
                <strong className="block mb-1">Review Pending</strong>
                <p>Your recent bio update is waiting for admin approval. It will become public once approved.</p>
              </div>
            </div>
          )}

          {/* Success/Approved Status */}
          {!isBioPending && bioStatus === "Approved" && (
            <div className="mb-5 p-4 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm flex items-start gap-3 shadow-sm">
              <span className="text-xl">✅</span>
              <div>
                <strong className="block mb-1">Profile Bio Approved</strong>
                <p>Your professional biography has been successfully verified and is now live on your profile.</p>
              </div>
            </div>
          )}

          {/* Rejected Status with OK button */}
          {!isBioPending && bioStatus === "Rejected" && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="text-xl">❌</span>
                <div>
                  <strong className="block mb-1">Update Rejected by Admin</strong>
                  <p className="font-semibold text-red-700">Reason: <span className="font-normal text-gray-800">"{bioRejectionReason}"</span></p>
                  <p className="mt-2 text-xs text-gray-500">Please make the necessary changes according to the feedback and submit again.</p>
                </div>
              </div>
              {/* Oya illapu OK Button eka */}
              <button 
                type="button"
                onClick={handleClearRejection}
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-md transition shadow-sm self-end md:self-center"
              >
                OK
              </button>
            </div>
          )}
          
          <label className="block text-sm font-semibold text-gray-700 mb-2">Detailed Biography</label>
          <textarea 
            className="w-full border border-gray-300 p-4 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] h-48 resize-none text-gray-700 leading-relaxed" 
            value={newBio} 
            onChange={(e) => setNewBio(e.target.value)} 
            required 
            placeholder="Share your experience, degrees, and professional journey..."
          />

          <div className="flex justify-end pt-6 mt-6 border-t border-gray-100">
            <button type="submit" disabled={bioLoading || (newBio === currentBio)} className="bg-[#111827] hover:bg-[#1D4ED8] disabled:bg-gray-300 disabled:text-gray-500 text-white px-8 py-3 rounded-lg font-bold transition shadow-md">
              {bioLoading ? "Sending..." : "Request Bio Update"}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}