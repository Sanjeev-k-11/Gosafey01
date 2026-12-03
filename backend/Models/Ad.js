import mongoose from 'mongoose'

const AdSchema = new mongoose.Schema({
    imageUrl: {
        type: String,
        required: true,
        default: "https://img.freepik.com/free-vector/delivery-service-with-mask-concept_23-2148505104.jpg"
    },
    isActive: { type: Boolean, default: true },
    title: { type: String, default: "GoSafe Premium" },
    updatedAt: { type: Date, default: Date.now }
});

export const Ad = mongoose.model('Ad', AdSchema);