import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import AppDetails from "../Models/AppDetails.js";
import jwt from "jsonwebtoken";
 
 
// 1. Get App Details (Public)
export const getAppDetails = async (req, res) => {
    try {
        const details = await AppDetails.findOne().populate('updatedBy', 'fullName');
        if (!details) return res.status(404).json({ success: false, message: "Details not set" });
        res.json({ success: true, data: details });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Update or Create App Details (Admin Only)
 export const upsertAppDetails = async (req, res) => {
    try {
        let { founders, features, highlights, overviewImage, ...rest } = req.body;
        
        founders = JSON.parse(founders || "[]");
        features = JSON.parse(features || "[]");
        highlights = JSON.parse(highlights || "[]");

        const files = req.files;

        // 1. Handle Overview Image
        // If a new file is uploaded, use Cloudinary. Otherwise, keep the URL sent in req.body
        if (files?.overview_img) {
            overviewImage = await uploadBufferToCloudinary(files.overview_img[0].buffer, "app/overview");
        }

        // 2. Handle Founder Images
        // Loop through founders to ensure we don't crash if only 1 exists
        if (files?.founder_0_img && founders[0]) {
            founders[0].image = await uploadBufferToCloudinary(files.founder_0_img[0].buffer, "app/founders");
        }
        if (files?.founder_1_img && founders[1]) {
            founders[1].image = await uploadBufferToCloudinary(files.founder_1_img[0].buffer, "app/founders");
        }

        let details = await AppDetails.findOne();
        
        const updateData = { 
            ...rest, 
            overviewImage, // This is now correctly handled
            founders, 
            features, 
            highlights, 
            updatedBy: req.admin?.id || req.adminId 
        };

        if (details) {
            details = await AppDetails.findByIdAndUpdate(details._id, updateData, { new: true });
        } else {
            details = await AppDetails.create(updateData);
        }

        res.json({ success: true, message: "Architecture Deployed!", data: details });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};


 
 export const upsertPrivacy = async (req, res) => {
    try {
        const { safetyAndPrivacy, safetyPrivacyProtocols } = req.body;

        // Validation: Ensure the description isn't empty
        if (!safetyAndPrivacy) {
            return res.status(400).json({ success: false, message: "Narrative is required" });
        }

        let protocols = safetyPrivacyProtocols;
        
        // Fix: If protocols arrive as a string (FormData), parse it. 
        // If they arrive as an Array (JSON), use them as is.
        if (typeof protocols === 'string') {
            try {
                protocols = JSON.parse(protocols);
            } catch (e) {
                return res.status(400).json({ success: false, message: "Invalid protocols format" });
            }
        }

        let details = await AppDetails.findOne();
        const updateData = {
            safetyAndPrivacy,
            safetyPrivacyProtocols: protocols,
            policyLastUpdated: new Date(),
            updatedBy: req.admin?.id || req.adminId 
        };

        if (details) {
            details = await AppDetails.findByIdAndUpdate(details._id, updateData, { new: true });
        } else {
            details = await AppDetails.create(updateData);
        }

        res.json({ success: true, message: "Safety Protocols Deployed!", data: details });
    } catch (error) {
        console.error("Privacy Update Error:", error);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};


 
// 1. Add a new External Link
export const addExternalLink = async (req, res) => {
    try {
        const { name, url } = req.body;
        let logoUrl = "";

        if (req.file) {
            logoUrl = await uploadBufferToCloudinary(req.file.buffer, "app/links");
        }

        const updatedDetails = await AppDetails.findOneAndUpdate(
            {}, // Finds the single app details document
            { $push: { externalLinks: { name, url, logo: logoUrl } } },
            { new: true, upsert: true }
        );

        res.json({ success: true, message: "Link added successfully", data: updatedDetails.externalLinks });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Update an existing External Link
export const updateExternalLink = async (req, res) => {
    try {
        const { linkId } = req.params;
        const { name, url } = req.body;
        
        let updateData = { 
            "externalLinks.$.name": name, 
            "externalLinks.$.url": url 
        };

        if (req.file) {
            const logoUrl = await uploadBufferToCloudinary(req.file.buffer, "app/links");
            updateData["externalLinks.$.logo"] = logoUrl;
        }

        const updatedDetails = await AppDetails.findOneAndUpdate(
            { "externalLinks._id": linkId },
            { $set: updateData },
            { new: true }
        );

        if (!updatedDetails) {
            return res.status(404).json({ success: false, message: "Link not found" });
        }

        res.json({ success: true, message: "Link updated successfully", data: updatedDetails.externalLinks });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. Delete an External Link
export const deleteExternalLink = async (req, res) => {
    try {
        const { linkId } = req.params;

        const updatedDetails = await AppDetails.findOneAndUpdate(
            {},
            { $pull: { externalLinks: { _id: linkId } } },
            { new: true }
        );

        res.json({ success: true, message: "Link deleted successfully", data: updatedDetails.externalLinks });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};