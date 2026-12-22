import { v2 as cloudinary } from 'cloudinary'
import fs from 'fs'

console.log("Cloud name:", !!process.env.CLOUDINARY_CLOUD_NAME);
console.log("API key:", !!process.env.CLOUDINARY_API_KEY);
console.log("API secret:", !!process.env.CLOUDINARY_API_SECRET);

cloudinary.config({ 
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY, 
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if(!localFilePath) return null
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        })
        console.log("file is uploaded on cloudinary", response.url)
        fs.unlinkSync(localFilePath)
        return response;
    } catch (error) {
        console.log("Cloudinary error:", error.message);
        fs.unlinkSync(localFilePath) // removes locally saved file on server
        return null;
    }
}

const deleteFromCloudinary = async (localFilePath) => {
    try {
        if(!localFilePath) return null
        const response = await cloudinary.uploader.destroy(localFilePath, {
            invalidate: true
        })

        console.log("Cloudinary deletion:", response);

        return response;
    } catch(error) {
        console.log("Cloudinary error:", error.message);
        return null
    }
}

export {uploadOnCloudinary, deleteFromCloudinary}