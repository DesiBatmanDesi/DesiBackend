import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { v2 as cloudinary } from "cloudinary"


const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, query, sortBy = "createdAt", sortType = "desc", userId } = req.query
    //TODO: get all videos based on query, sort, pagination

    if (
        !Number.isSafeInteger(Number(page)) ||
        !Number.isSafeInteger(Number(limit)) ||
        Number(page) < 1 ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw new ApiError(400, "Invalid page or limit")
    }

    if (!["createdAt", "views", "duration", "title"].includes(sortBy)) {
        throw new ApiError(400, "Invalid sorting field")
    }

    if (!["asc", "desc"].includes(sortType)) {
        throw new ApiError(400, "Invalid sorting order")
    }

    const matchConditions = {
        isPublished: true
    }

    if(userId) {
        if (!isValidObjectId(userId)) {
            throw new ApiError(400, "Invalid user ID")
        }
        matchConditions.owner = new mongoose.Types.ObjectId(userId)
    }

    if(typeof query === "string" && query.trim()) {
        const searchQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

        matchConditions.$or = [
            {
                title: {
                    $regex: searchQuery,
                    $options: "i"
                }
            },
            {
                description: {
                    $regex: searchQuery,
                    $options: "i"
                }
            }
        ]
    }

    const sortConditions = {
        [sortBy]: sortType === "asc" ? 1 : -1,
        _id: -1
    }

    const skip = (Number(page) - 1)*Number(limit)

    const videos = await Video.aggregate([
        {
            $match: matchConditions
        },
        {
            $sort: sortConditions
        },
        {
            $skip: skip
        },
        {
            $limit: Number(limit)
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            videos,
            "Videos fetched successfully!!"
        )
    )
})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video

    // verify the user using verifyJWT
    // get the tile and description from the req
    // take the video and thumbnail from user and as he uploads 
    // using multer it will be uploaded to the server inside the src temp file 
    // upload those files to the cloudinary and get the url
    // now make an object of the video and put the title, description, videoURL, thumbnailURL and upload it to the databaseDB

    if(typeof title !== "string" || typeof description !== "string" || !title?.trim() || ! description?.trim()) {
        throw new ApiError(400, "Both title and description is required!!")
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path

    if(!videoLocalPath || !thumbnailLocalPath) {
        throw new ApiError(400, "Both video and thumbnail is required !!")
    }

    // const video = await uploadOnCloudinary(videoLocalPath)
    // const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)

    // optimised way below

    const [video, thumbnail] = await Promise.all([
        uploadOnCloudinary(videoLocalPath),
        uploadOnCloudinary(thumbnailLocalPath)
    ])

    console.log("Video uploaded:", !!video?.secure_url)
    console.log("Thumbnail uploaded:", !!thumbnail?.secure_url)

    if (!video?.secure_url || !thumbnail?.secure_url) {
        throw new ApiError(500, "Failed to upload files to Cloudinary!!")
    }

    const finishedVideo = await Video.create({
        videoFile: video.secure_url,
        videoFilePublicId: video.public_id,
        thumbnail: thumbnail.secure_url,
        thumbnailPublicId: thumbnail.public_id,
        title: title.trim(),
        description: description.trim(),
        duration: video.duration,
        owner: req.user._id
    })

    // below code is correct but are unnecessary

    // const uploadedFinishedVideo = await Video.findById(finishedVideo?._id)

    // if(!uploadedFinishedVideo) {
    //     throw new ApiError(500, "Something went wrong while uploading the video!!")
    // }

    return res
    .status(201)
    .json(
        new ApiResponse(201, finishedVideo, "Video uploaded successfully!!")
    )


})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)
    if(!video || !video.isPublished) {
        throw new ApiError(404, "Something went wrong while getting the video!!")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, video, "Video fetched successfully!!"
        )
    )
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)


    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "Unauthorized access")
    }

    const {title, description} = req.body
    const thumbnailLocalPath = req.file?.path

    if (
        (title !== undefined && typeof title !== "string") ||
        (description !== undefined && typeof description !== "string")
    ) {
        throw new ApiError(400, "Invalid title or description")
    }

    if (!title?.trim() && !description?.trim() && !thumbnailLocalPath) {
        throw new ApiError(400, "At least one field is required")
    }

    if(title?.trim()) {
        video.title = title.trim();
    }

    if (description?.trim()) {
        video.description = description.trim()
    }

    if (thumbnailLocalPath) {
        const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)

        if (!thumbnail?.secure_url) {
            throw new ApiError(500, "Thumbnail upload failed")
        }

        video.thumbnail = thumbnail.secure_url
        video.thumbnailPublicId = thumbnail.public_id
    }

    await video.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            video,
            "Video updated successfully"
        )
    ); 

})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video

    // check if user is valid owner of that video
    // 

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "Unauthorized access")
    }

    console.log("Video Public ID:", video.videoFilePublicId)
    console.log("Thumbnail Public ID:", video.thumbnailPublicId)

    const [deletedVideo, deletedThumbnail] = await Promise.all([
        cloudinary.uploader.destroy(video.videoFilePublicId, {
            resource_type: "video"
        }),
        cloudinary.uploader.destroy(video.thumbnailPublicId, {
            resource_type: "image"
        })
    ])

    if (deletedVideo.result !== "ok" && deletedVideo.result !== "not found") {
        throw new ApiError(500, "Failed to delete video from Cloudinary")
    }

    if (deletedThumbnail.result !== "ok" && deletedThumbnail.result !== "not found") {
        throw new ApiError(500, "Failed to delete thumbnail from Cloudinary")
    }

    await video.deleteOne()

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Video deleted successfully"
        )
    )

})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found")
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "Unauthorized access")
    }

    video.isPublished = !video.isPublished

    await video.save()

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            video,
            video.isPublished
                ? "Video published successfully"
                : "Video unpublished successfully"
        )
    )
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}