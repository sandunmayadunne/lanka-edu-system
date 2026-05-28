// app/(dashboard)/admin/manage-lecturers/page.tsx
"use client";
import { useState, useEffect } from "react";
import { db, firebaseConfig } from "../../../../lib/firebaseConfig"; 
import { doc, setDoc, collection, query, where, onSnapshot, updateDoc, deleteDoc } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import Swal from "sweetalert2"; // Aluth alert library eka

export default function ManageLecturers() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const [lecturers, setLecturers] = useState<any[]>([]);
  const [pendingBioLecturers, setPendingBioLecturers] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", "lecturer"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const lectsArray: any[] = [];
      const pendingBios: any[] = [];
      
      querySnapshot.forEach((doc) => {
        // TypeScript Error Eka Fix Kala (as any damma)
        const data: any = { id: doc.id, ...doc.data() };
        lectsArray.push(data);
        if (data.isBioPending === true) {
          pendingBios.push(data);
        }
      });
      
      lectsArray.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setLecturers(lectsArray);
      setPendingBioLecturers(pendingBios);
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

  const handleAddLecturer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageFile && imageFile.size > 1048576) {
      Swal.fire("Too Large", "Image is too large! Please select an image smaller than 1MB.", "warning");
      return;
    }

    setLoading(true);
    try {
      let base64Image = "";
      if (imageFile) {
        base64Image = await convertToBase64(imageFile);
      }

      const secondaryApp = initializeApp(firebaseConfig, "Secondary");
      const secondaryAuth = getAuth(secondaryApp);
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const lecturerUid = userCredential.user.uid;
      await secondaryAuth.signOut();

      await setDoc(doc(db, "users", lecturerUid), {
        name,
        email,
        phone,
        qualifications,
        profileImage: base64Image,
        role: "lecturer",
        status: "Active",
        isBioPending: false,
        bioStatus: "",
        bioRejectionReason: "",
        createdAt: new Date(),
      });

      Swal.fire("Success!", "Lecturer profile registered successfully!", "success");
      setName(""); setEmail(""); setPhone(""); setPassword(""); setQualifications(""); setImageFile(null);
    } catch (error: any) {
      console.error(error);
      Swal.fire("Error", error.message || "Something went wrong.", "error");
    } finally {
      setLoading(false);
    }
  };

  // 1. Approve Bio
  const handleApproveBio = async (id: string, pendingBio: string) => {
    try {
      await updateDoc(doc(db, "users", id), {
        qualifications: pendingBio,
        pendingBio: "",
        isBioPending: false,
        bioStatus: "Approved",
        bioRejectionReason: "" 
      });
      Swal.fire("Approved!", "Lecturer Bio has been successfully updated.", "success");
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Could not approve bio.", "error");
    }
  };

  // 2. Reject Bio with SweetAlert2 Prompt
  const handleRejectBio = async (id: string) => {
    const { value: reason } = await Swal.fire({
      title: "Reject Bio Update",
      input: "textarea",
      inputLabel: "Provide a reason for rejection",
      inputPlaceholder: "Type your feedback here...",
      inputAttributes: {
        "aria-label": "Type your feedback here"
      },
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Reject Update",
      inputValidator: (value) => {
        if (!value) {
          return "You need to write a reason!";
        }
      }
    });

    if (reason) {
      try {
        await updateDoc(doc(db, "users", id), {
          isBioPending: false,
          bioStatus: "Rejected",
          bioRejectionReason: reason
        });
        Swal.fire("Rejected!", "Bio update rejected and feedback sent.", "success");
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Could not reject bio.", "error");
      }
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "Active" ? "Deactivated" : "Active";
      await updateDoc(doc(db, "users", id), { status: newStatus });
      Swal.fire("Updated", `Account status changed to ${newStatus}.`, "success");
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!"
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, "users", id));
        Swal.fire("Deleted!", "The lecturer profile has been deleted.", "success");
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Could not delete the profile.", "error");
      }
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-t-4 border-[#1D4ED8]">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lecturer Onboarding 👨‍🏫</h1>
          <p className="text-gray-500 text-sm mt-1">Register new lecturers and approve profile modifications.</p>
        </div>
      </div>

      {pendingBioLecturers.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-yellow-200 overflow-hidden ring-2 ring-yellow-100 ring-opacity-50">
          <div className="bg-yellow-500 text-white p-4 px-6 flex items-center gap-2">
            <span className="text-xl">⏳</span>
            <h2 className="text-lg font-bold tracking-wide">Pending Biography Approvals ({pendingBioLecturers.length})</h2>
          </div>
          <div className="p-6 space-y-4 bg-amber-50 bg-opacity-20">
            {pendingBioLecturers.map((lect) => (
              <div key={lect.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-5 justify-between items-start md:items-center">
                <div className="flex items-center gap-4">
                  {lect.profileImage ? (
                    <img src={lect.profileImage} alt="" className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">{lect.name.charAt(0)}</div>
                  )}
                  <div>
                    <h4 className="font-bold text-gray-800 text-base">{lect.name}</h4>
                    <p className="text-xs text-gray-500">{lect.email}</p>
                  </div>
                </div>

                <div className="flex-1 bg-gray-50 p-4 rounded-lg text-sm text-gray-700 border max-w-xl">
                  <span className="text-xs font-bold text-amber-600 uppercase block mb-1">Requested Bio Update:</span>
                  <p className="italic font-medium leading-relaxed">"{lect.pendingBio}"</p>
                  <span className="text-xs font-medium text-gray-400 block mt-2 border-t pt-1">Current Bio: {lect.qualifications || "None"}</span>
                </div>

                <div className="flex gap-2 self-end md:self-center">
                  <button onClick={() => handleApproveBio(lect.id, lect.pendingBio)} className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-4 py-2 rounded-md transition shadow-sm">
                    Approve
                  </button>
                  <button onClick={() => handleRejectBio(lect.id)} className="bg-red-50 text-red-600 hover:bg-red-100 font-bold text-xs px-4 py-2 rounded-md transition border border-red-200">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Form and Table sections remain the same */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-[#111827] text-white p-4 px-6">
          <h2 className="text-lg font-semibold tracking-wide">Add New Lecturer Profile</h2>
        </div>
        <form onSubmit={handleAddLecturer} className="p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="col-span-1 flex flex-col items-center justify-start">
              <label className="block text-sm font-semibold text-gray-700 mb-3 w-full">Profile Photo (Max 1MB)</label>
              <div className="w-full h-64 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition cursor-pointer relative overflow-hidden">
                {imageFile ? (
                  <img src={URL.createObjectURL(imageFile)} alt="Preview" className="w-full h-full object-contain" />
                ) : (
                  <div className="text-center p-4">
                    <span className="text-4xl block mb-2">📸</span>
                    <span className="text-sm font-medium">Click to upload photo</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                <input type="text" placeholder="e.g., Dr. Kamal Perera" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                <input type="email" placeholder="lecturer@edusystem.com" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                <input type="tel" placeholder="e.g., +94 77 123 4567" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8]" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Qualifications & Bio</label>
                <textarea placeholder="BSc in Software Engineering..." className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] h-24 resize-none" value={qualifications} onChange={(e) => setQualifications(e.target.value)} required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Temporary System Password</label>
                <input type="password" placeholder="Assign a secure password" className="w-full border border-gray-300 p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
              </div>
            </div>
          </div>
          <div className="mt-8 flex justify-end border-t border-gray-100 pt-6">
            <button type="submit" disabled={loading} className="bg-[#111827] hover:bg-[#1D4ED8] disabled:bg-gray-400 text-white px-8 py-3 rounded-lg font-bold transition shadow-md">
              {loading ? "Saving to Database..." : "Register Lecturer"}
            </button>
          </div>
        </form>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Active Lecturers Directory</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm border-b">
                <th className="p-4 font-semibold">Profile</th>
                <th className="p-4 font-semibold">Contact Info</th>
                <th className="p-4 font-semibold">Qualifications</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {lecturers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500">No lecturers registered yet.</td>
                </tr>
              ) : (
                lecturers.map((lecturer) => (
                  <tr key={lecturer.id} className="border-b hover:bg-gray-50 transition">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {lecturer.profileImage ? (
                          <img src={lecturer.profileImage} alt="" className="w-12 h-12 rounded-full object-cover border" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center font-bold text-lg">
                            {lecturer.name.charAt(0)}
                          </div>
                        )}
                        <span className="font-medium text-gray-800 text-base">{lecturer.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600">{lecturer.email}<br/><span className="text-xs text-gray-400">{lecturer.phone}</span></td>
                    <td className="p-4 text-gray-500 text-xs max-w-xs truncate" title={lecturer.qualifications}>{lecturer.qualifications}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${lecturer.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{lecturer.status}</span>
                    </td>
                    <td className="p-4 text-right space-x-3">
                      <button onClick={() => handleToggleStatus(lecturer.id, lecturer.status)} className={`text-xs font-bold px-3 py-1.5 rounded-md transition ${lecturer.status === 'Active' ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}>{lecturer.status === "Active" ? "Deactivate" : "Activate"}</button>
                      <button onClick={() => handleDelete(lecturer.id)} className="text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-md transition">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}