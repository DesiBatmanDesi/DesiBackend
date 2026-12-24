import { isValidObjectId } from "mongoose"
import { Like } from "../models/like.model.js"
import { Video } from "../models/video.model.js"
import { Comment } from "../models/comment.model.js"
import { Tweet } from "../models/tweet.model.js"
import { User } from "../models/user.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"


const toggleVideoLike = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)

    if (!video || !video.isPublished) {
        throw new ApiError(404, "Video not found!!")
    }

    const like = await Like.findOne({
        video: videoId,
        likedBy: req.user._id
    })

    if (like) {
        await like.deleteOne()

        return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { isLiked: false },
                "Video unliked successfully!!"
            )
        )
    }

    await Like.create({
        video: videoId,
        likedBy: req.user._id
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            { isLiked: true },
            "Video liked successfully!!"
        )
    )
})


const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) {
        throw new ApiError(404, "Comment not found!!")
    }

    const like = await Like.findOne({
        comment: commentId,
        likedBy: req.user._id
    })

    if (like) {
        await like.deleteOne()

        return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { isLiked: false },
                "Comment unliked successfully!!"
            )
        )
    }

    await Like.create({
        comment: commentId,
        likedBy: req.user._id
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            { isLiked: true },
            "Comment liked successfully!!"
        )
    )
})


const toggleTweetLike = asyncHandler(async (req, res) => {
    const { tweetId } = req.params

    if (!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweet ID")
    }

    const tweet = await Tweet.findById(tweetId)

    if (!tweet) {
        throw new ApiError(404, "Tweet not found!!")
    }

    const like = await Like.findOne({
        tweet: tweetId,
        likedBy: req.user._id
    })

    if (like) {
        await like.deleteOne()

        return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { isLiked: false },
                "Tweet unliked successfully!!"
            )
        )
    }

    await Like.create({
        tweet: tweetId,
        likedBy: req.user._id
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            { isLiked: true },
            "Tweet liked successfully!!"
        )
    )
})


const getLikedVideos = asyncHandler(async (req, res) => {
    const userId = req.user._id

    const likedVideos = await Like.find({
        likedBy: userId,
        video: { $exists: true, $ne: null }
    })
    .sort({ createdAt: -1 })
    .populate({
        path: "video",
        model: Video,
        match: {
            isPublished: true
        },
        select: "title description thumbnail videoFile duration views createdAt owner",
        populate: {
            path: "owner",
            model: User,
            select: "username fullName avatar"
        }
    })

    const videos = likedVideos
        .filter(like => like.video !== null)
        .map(like => like.video)

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            videos,
            "Liked videos fetched successfully!!"
        )
    )
})


export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}