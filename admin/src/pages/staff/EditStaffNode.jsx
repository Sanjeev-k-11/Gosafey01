import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppContext } from '../../context/AppContext';
import { toast } from 'react-toastify';
import { Save, ArrowLeft, User, Landmark, ShieldCheck, MapPin, HeartPulse, BarChart3 } from 'lucide-react';

const EditStaffNode = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { authAxios } = useContext(AppContext);

    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({});

    useEffect(() => {
        const fetchStaffDetails = async () => {
            try {
                const res = await authAxios.get(`/staffro/all`);
                const member = res.data.data.find(s => s._id === id);
                if (member) setFormData({ ...member, password: "" });
            } catch (err) { toast.error("Fetch Failed"); }
            finally { setLoading(false); }
        };
        fetchStaffDetails();
    }, [id]);

    const handleInput = (e) => {
        const { name, value } = e.target;
        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setFormData(prev => ({
                ...prev,
                [parent]: { ...prev[parent], [child]: value }
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...formData };
            if (!payload.password) delete payload.password;

            const res = await authAxios.put(`/staffro/update/${id}`, payload);
            if (res.data.success) {
                toast.success("Personnel Registry Updated");
                navigate('/staffvalue');
            }
        } catch (err) { toast.error(err.response?.data?.message || "Update Failed"); }
    };

    if (loading) return <div className="h-screen flex items-center justify-center text-blue-600 font-black uppercase">Syncing Node Data...</div>;

    return (
        <div className="min-h-screen bg-slate-50 pt-32 pb-20 px-6">
            <div className="max-w-6xl mx-auto">
                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase mb-8 hover:text-blue-600">
                    <ArrowLeft size={16} /> Back to Registry
                </button>

                <div className="flex justify-between items-center mb-12">
                    <h1 className="text-5xl font-black text-slate-900 uppercase tracking-tighter italic">Modify <span className="text-blue-600">Personnel</span></h1>
                    <button onClick={handleSave} className="bg-blue-600 text-white px-10 py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl flex items-center gap-3">
                        <Save size={20} /> Commit Updates
                    </button>
                </div>

                <form className="space-y-12">
                    {/* SECTION 1: CORE IDENTITY */}
                    <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm">
                        <SectionTitle icon={<User />} title="Identity Profile" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <InputField label="Legal Name" name="name" value={formData.name} onChange={handleInput} />
                            <InputField label="Official Email" name="email" value={formData.email} onChange={handleInput} />
                            <InputField label="Mobile Registry" name="phone" value={formData.phone} onChange={handleInput} />
                            <SelectField label="Role Portal" name="role" value={formData.role} options={["staff", "manager", "admin", "superadmin"]} onChange={handleInput} />
                            <InputField label="Employee ID Code" name="employeeId" value={formData.employeeId} onChange={handleInput} />
                            <SelectField label="Unit Assignment" name="department" value={formData.department} options={["HR", "Operations", "Support", "Finance", "Technical", "Sales"]} onChange={handleInput} />
                            <InputField label="Job Designation" name="designation" value={formData.designation} onChange={handleInput} />
                            <SelectField label="Employment Type" name="employmentType" value={formData.employmentType} options={["full-time", "part-time", "contract", "intern"]} onChange={handleInput} />
                            <InputField label="Joining Epoch" name="joiningDate" type="date" value={formData.joiningDate?.split('T')[0]} onChange={handleInput} />
                            <InputField label="Annual Salary (₹)" name="salary" type="number" value={formData.salary} onChange={handleInput} />
                        </div>
                    </div>

                    {/* SECTION 2: FINANCIAL & KYC */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        <div className="bg-slate-900 p-12 rounded-[4rem] text-white shadow-2xl">
                            <SectionTitle icon={<Landmark />} title="Banking core" dark />
                            <div className="space-y-8 mt-10">
                                <InputField label="Bank Entity Name" name="bankDetails.bankName" value={formData.bankDetails?.bankName} onChange={handleInput} dark />
                                <InputField label="Account Identification" name="bankDetails.accountNumber" value={formData.bankDetails?.accountNumber} onChange={handleInput} dark />
                                <InputField label="Electronic Route (IFSC)" name="bankDetails.ifscCode" value={formData.bankDetails?.ifscCode} onChange={handleInput} dark />
                                <InputField label="Signature Name" name="bankDetails.accountHolderName" value={formData.bankDetails?.accountHolderName} onChange={handleInput} dark />
                            </div>
                        </div>
                        <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm">
                            <SectionTitle icon={<ShieldCheck />} title="Gov Validation" />
                            <div className="space-y-8 mt-10">
                                <SelectField label="Government ID Type" name="governmentIdType" value={formData.governmentIdType} options={["aadhaar", "pan", "passport", "driving_license"]} onChange={handleInput} />
                                <InputField label="Identification Number" name="governmentIdNumber" value={formData.governmentIdNumber} onChange={handleInput} />
                                <SelectField label="Current Status" name="status" value={formData.status} options={["active", "inactive", "suspended", "terminated"]} onChange={handleInput} />
                                <InputField label="Security Reset (Password)" name="password" type="password" placeholder="Leave blank to keep current" onChange={handleInput} />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3: GEOLOCATION & EMERGENCY */}
                    <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                            <div>
                                <SectionTitle icon={<MapPin />} title="Geolocation" />
                                <div className="grid grid-cols-2 gap-6 mt-10">
                                    <InputField label="Street" name="address.street" value={formData.address?.street} onChange={handleInput} />
                                    <InputField label="City" name="address.city" value={formData.address?.city} onChange={handleInput} />
                                    <InputField label="State" name="address.state" value={formData.address?.state} onChange={handleInput} />
                                    <InputField label="Pincode" name="address.pincode" value={formData.address?.pincode} onChange={handleInput} />
                                </div>
                            </div>
                            <div>
                                <SectionTitle icon={<HeartPulse />} title="Emergency Protocol" />
                                <div className="space-y-6 mt-10">
                                    <InputField label="Primary Guardian" name="emergencyContact.name" value={formData.emergencyContact?.name} onChange={handleInput} />
                                    <InputField label="Relationship" name="emergencyContact.relationship" value={formData.emergencyContact?.relationship} onChange={handleInput} />
                                    <InputField label="Emergency Phone" name="emergencyContact.phone" value={formData.emergencyContact?.phone} onChange={handleInput} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 4: ADMIN NOTES */}
                    <div className="bg-blue-50 p-12 rounded-[4rem] border border-blue-100">
                        <SectionTitle icon={<BarChart3 />} title="Supervisory Notes" />
                        <textarea
                            name="adminNotes"
                            value={formData.adminNotes}
                            onChange={handleInput}
                            placeholder="Add internal observations about this personnel node..."
                            className="w-full mt-10 bg-white border-none rounded-3xl p-8 text-slate-700 font-medium min-h-[200px] outline-none shadow-sm"
                        />
                    </div>
                </form>
            </div>
        </div>
    );
};

/* --- HELPER COMPONENTS --- */
const SectionTitle = ({ icon, title, dark }) => (
    <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
        <div className={`p-3 rounded-2xl ${dark ? 'bg-slate-800 text-blue-400' : 'bg-slate-50 text-blue-600'}`}>{icon}</div>
        <h3 className={`text-2xl font-black uppercase tracking-widest ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
    </div>
);

const InputField = ({ label, name, value, onChange, type = "text", dark, placeholder }) => (
    <div className="space-y-2">
        <label className={`text-[10px] font-black uppercase tracking-[0.2em] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{label}</label>
        <input
            type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
            className={`w-full p-4 rounded-2xl font-black text-sm outline-none transition-all ${dark ? 'bg-slate-800 border-none text-white' : 'bg-slate-50 border-none'}`}
        />
    </div>
);

const SelectField = ({ label, name, value, options, onChange }) => (
    <div className="space-y-2">
        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{label}</label>
        <select name={name} value={value} onChange={onChange} className="w-full p-4 bg-slate-50 border-none rounded-2xl font-black text-sm uppercase outline-none">
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);

export default EditStaffNode;