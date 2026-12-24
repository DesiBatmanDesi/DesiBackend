import { isValidObjectId } from "mongoose"
import { Playlist } from "../models/playlist.model.js"
import { Video } from "../models/video.model.js"
import { User } from "../models/user.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"


const createPlaylist = asyncHandler(async (req, res) => {
    const { name, description } = req.body

    if (
        typeof name !== "string" || !name.trim() ||
        typeof description !== "string" || !description.trim()
    ) {
        throw new ApiError(400, "Name and description are required!!")
    }

    const playlist = await Playlist.create({
        name: name.trim(),
        description: description.trim(),
        owner: req.user._id,
        videos: []
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            playlist,
            "Playlist created successfully!!"
        )
    )
})


const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user ID")
    }

    const user = await User.findById(userId)

    if (!user) {
        throw new ApiError(404, "User not found!!")
    }

    const playlists = await Playlist.find({
        owner: userId
    })
    .populate({
        path: "videos",
        match: { isPublished: true },
        select: "title thumbnail duration views"
    })
    .sort({ createdAt: -1 })

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            playlists,
            "User playlists fetched successfully!!"
        )
    )
})


const getPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    const playlist = await Playlist.findById(playlistId)
    .populate({
        path: "videos",
        match: { isPublished: true },
        select: "title description thumbnail videoFile duration views createdAt owner"
    })
    .populate({
        path: "owner",
        model: User,
        select: "username fullName avatar"
    })

    if (!playlist) {
        throw new ApiError(404, "Playlist not found!!")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            playlist,
            "Playlist fetched successfully!!"
        )
    )
})


const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const playlist = await Playlist.findById(playlistId)

    if (!playlist) {
        throw new ApiError(404, "Playlist not found!!")
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to modify this playlist!!"
        )
    }

    const video = await Video.findOne({
        _id: videoId,
        isPublished: true
    })

    if (!video) {
        throw new ApiError(404, "Video not found!!")
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id,
            videos: { $ne: videoId }
        },
        {
            $addToSet: {
                videos: videoId
            }
        },
        {
            new: true
        }
    )

    if (!updatedPlaylist) {
        throw new ApiError(409, "Video already exists in playlist or playlist changed!!")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            updatedPlaylist,
            "Video added to playlist successfully!!"
        )
    )
})


const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const playlist = await Playlist.findById(playlistId)

    if (!playlist) {
        throw new ApiError(404, "Playlist not found!!")
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to modify this playlist!!"
        )
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id,
            videos: videoId
        },
        {
            $pull: {
                videos: videoId
            }
        },
        {
            new: true
        }
    )

    if (!updatedPlaylist) {
        throw new ApiError(404, "Video not found in playlist!!")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            updatedPlaylist,
            "Video removed from playlist successfully!!"
        )
    )
})


const deletePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    const playlist = await Playlist.findById(playlistId)

    if (!playlist) {
        throw new ApiError(404, "Playlist not found!!")
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to delete this playlist!!"
        )
    }

    await playlist.deleteOne()

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Playlist deleted successfully!!"
        )
    )
})


const updatePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params
    const { name, description } = req.body

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    if (name === undefined && description === undefined) {
        throw new ApiError(
            400,
            "At least one field is required to update!!"
        )
    }

    const playlist = await Playlist.findById(playlistId)

    if (!playlist) {
        throw new ApiError(404, "Playlist not found!!")
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to update this playlist!!"
        )
    }

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            throw new ApiError(400, "Invalid playlist name!!")
        }

        playlist.name = name.trim()
    }

    if (description !== undefined) {
        if (typeof description !== "string" || !description.trim()) {
            throw new ApiError(400, "Invalid playlist description!!")
        }

        playlist.description = description.trim()
    }

    await playlist.save()

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            playlist,
            "Playlist updated successfully!!"
        )
    )
})


export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}