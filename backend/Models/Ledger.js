import mongoose from "mongoose";

const LedgerSchema = new mongoose.Schema({
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    netAmount: { type: Number },
    type: { type: String, enum: ['income', 'expense'], required: true },
    date: { type: Date, default: Date.now },
    month: { type: Number },
    year: { type: Number },
    category: { type: String, required: true },
    paymentMethod: { type: String },
    voucherNo: { type: String }, // Remove unique: true
    notes: { type: String },
    tax: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    addedBy: {
        adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
        adminName: String
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    editedHistory: { type: Array, default: [] },
    deletedAudit: { type: Object, default: null },
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

LedgerSchema.pre('save', function (next) {
    const amt = Number(this.amount) || 0;
    const tax = Number(this.tax) || 0;
    const discount = Number(this.discount) || 0;
    this.netAmount = amt + tax - discount;
    const d = this.date ? new Date(this.date) : new Date();
    this.month = d.getMonth() + 1;
    this.year = d.getFullYear();
    next();
});

export default mongoose.model("Ledger", LedgerSchema);