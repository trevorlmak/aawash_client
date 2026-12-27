import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { User, Mail, Phone, BadgeCheck, Settings2, ShieldCheck, UploadCloud, Clock, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";

const ID_STATUS = {
  unverified: { label: "Not submitted", cls: "bg-slate-100 text-slate-600" },
  pending: { label: "Pending review", cls: "bg-amber-50 text-amber-700" },
  verified: { label: "Identity verified", cls: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Needs resubmission", cls: "bg-rose-50 text-rose-700" },
};

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [docType, setDocType] = useState("citizenship");
  const [docNumber, setDocNumber] = useState("");
  const [docFile, setDocFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load profile");
      setUser(data);
      if (data.identityVerification?.documentType) setDocType(data.identityVerification.documentType);
      if (data.identityVerification?.documentNumber) setDocNumber(data.identityVerification.documentNumber);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleIdentitySubmit = async (e) => {
    e.preventDefault();
    if (!docFile) {
      toast.error("Please select an image or PDF of your ID document");
      return;
    }
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("documentType", docType);
      formData.append("documentNumber", docNumber);
      formData.append("document", docFile);

      const res = await fetch(`${API}/auth/verify-identity`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to submit identity document");
        return;
      }
      toast.success(data.message);
      setDocFile(null);
      await fetchProfile();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setSubmitting(false);
    }
  };

  const idStatus = user?.identityVerification?.status || "unverified";
  const statusMeta = ID_STATUS[idStatus] || ID_STATUS.unverified;

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-3xl">
        <span className="eyebrow">Account</span>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">My Profile</h2>
            <p className="page-subtitle">Your account details and verification status.</p>
          </div>
          {user && (
            <Link to="/profile/edit" className="btn-primary !py-2.5 !text-sm">
              <Settings2 size={16} /> Edit Profile
            </Link>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="h-32 bg-ink relative">
            <div className="absolute -bottom-12 left-8 h-24 w-24 rounded-xl bg-white p-1.5 shadow-soft">
              <img
                src={user?.profilePicture || "/avatar.png"}
                alt="profile"
                className="h-full w-full rounded-xl object-cover bg-slate-100"
              />
            </div>
          </div>

          <div className="pt-16 px-8 pb-8">
            {loading ? (
              <p className="text-slate-500">Loading profile...</p>
            ) : !user ? (
              <div className="empty-state !border-0 !p-0 !shadow-none">
                Please <Link to="/login" className="text-accent font-semibold underline">log in</Link> to view your profile.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-2xl font-bold text-slate-900">
                    {user.firstName} {user.lastName}
                  </h3>
                  <span className="badge bg-blue-50 text-accent capitalize">{user.role}</span>
                  {user.isVerified && (
                    <span className="badge bg-emerald-50 text-emerald-700">
                      <BadgeCheck size={14} /> Email verified
                    </span>
                  )}
                  <span className={`badge ${statusMeta.cls}`}>
                    <ShieldCheck size={14} /> {statusMeta.label}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 mt-8">
                  {[
                    { icon: Mail, label: "Email", value: user.email },
                    { icon: Phone, label: "Phone", value: user.phone || "Not added" },
                    { icon: User, label: "Account type", value: user.role },
                    { icon: BadgeCheck, label: "Email verified", value: user.isVerified ? "Yes" : "No" },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="rounded-xl bg-slate-50 border border-slate-100 p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-50 text-accent flex items-center justify-center shrink-0">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 font-medium">{label}</p>
                        <p className="font-semibold text-slate-800 truncate">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {user && (
          <div className="card p-6 sm:p-8 mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck size={18} className="text-accent" /> Identity Verification
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Verify your identity so tenants and admins know your contact details belong to a real owner.
                </p>
              </div>
              <span className={`badge ${statusMeta.cls}`}>{statusMeta.label}</span>
            </div>

            {idStatus === "verified" && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex items-start gap-2.5">
                <BadgeCheck size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Your identity is verified</p>
                  <p className="text-xs mt-0.5 capitalize">
                    {user.identityVerification?.documentType?.replace("_", " ")} · {user.identityVerification?.documentNumber}
                  </p>
                </div>
              </div>
            )}

            {idStatus === "pending" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 flex items-start gap-2.5">
                <Clock size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Submitted for admin review</p>
                  <p className="text-xs mt-0.5 capitalize">
                    {user.identityVerification?.documentType?.replace("_", " ")} · {user.identityVerification?.documentNumber}
                  </p>
                </div>
              </div>
            )}

            {idStatus === "rejected" && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-2.5 mb-4">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Verification declined</p>
                  <p className="text-xs mt-0.5">
                    {user.identityVerification?.rejectionReason || "Please re-upload a clear, valid government ID document."}
                  </p>
                </div>
              </div>
            )}

            {(idStatus === "unverified" || idStatus === "rejected") && (
              <form onSubmit={handleIdentitySubmit} className="space-y-4 mt-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Document type</label>
                    <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input">
                      <option value="citizenship">Citizenship Certificate</option>
                      <option value="national_id">National ID</option>
                      <option value="passport">Passport</option>
                      <option value="license">Driving License</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Document number</label>
                    <input
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="e.g. 27-01-75-12345"
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Upload ID document (JPG, PNG, or PDF)</label>
                  <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 rounded-xl p-5 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
                    <UploadCloud size={22} className="text-accent" />
                    <span className="text-sm font-medium text-slate-700">
                      {docFile ? docFile.name : "Click to upload front photo or PDF"}
                    </span>
                    <span className="text-xs text-slate-400">Only visible to Aawash admins for verification</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary">
                  <ShieldCheck size={16} /> {submitting ? "Submitting..." : "Submit for Verification"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
