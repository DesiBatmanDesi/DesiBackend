import mongoose, { isValidObjectId } from "mongoose"
import { Comment } from "../models/comment.model.js"
import { Video } from "../models/video.model.js"
import { User } from "../models/user.model.js"
import { Like } from "../models/like.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"


const getVideoComments = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const { page = 1, limit = 10 } = req.query

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    if (
        !Number.isSafeInteger(Number(page)) ||
        !Number.isSafeInteger(Number(limit)) ||
        Number(page) < 1 ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw new ApiError(400, "Invalid page or limit")
    }

    const video = await Video.findById(videoId)

    if (!video || !video.isPublished) {
        throw new ApiError(404, "Video not found!!")
    }

    const commentsAggregate = Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $sort: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            $lookup: {
                from: User.collection.name,
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $unwind: {
                path: "$owner",
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $lookup: {
                from: Like.collection.name,
                localField: "_id",
                foreignField: "comment",
                as: "likes",
                pipeline: [
                    {
                        $project: {
                            likedBy: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                likesCount: {
                    $size: "$likes"
                },
                isLiked: {
                    $in: [req.user._id, "$likes.likedBy"]
                }
            }
        },
        {
            $project: {
                content: 1,
                owner: 1,
                video: 1,
                likesCount: 1,
                isLiked: 1,
                createdAt: 1,
                updatedAt: 1
            }
        }
    ])

    const comments = await Comment.aggregatePaginate(
        commentsAggregate,
        {
            page: Number(page),
            limit: Number(limit)
        }
    )

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            comments,
            "Comments fetched successfully!!"
        )
    )
})


const addComment = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    const { content } = req.body ?? {}

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required!!")
    }

    const video = await Video.findById(videoId)

    if (!video || !video.isPublished) {
        throw new ApiError(404, "Video not found!!")
    }

    const comment = await Comment.create({
        content: content.trim(),
        video: videoId,
        owner: req.user._id
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            comment,
            "Comment added successfully!!"
        )
    )
})


const updateComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params
    const { content } = req.body ?? {}

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID")
    }

    if (typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required!!")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) {
        throw new ApiError(404, "Comment not found!!")
    }

    if (!comment.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to update this comment!!"
        )
    }

    comment.content = content.trim()

    await comment.save()

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            comment,
            "Comment updated successfully!!"
        )
    )
})


const deleteComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) {
        throw new ApiError(404, "Comment not found!!")
    }

    if (!comment.owner.equals(req.user._id)) {
        throw new ApiError(
            403,
            "You are not authorized to delete this comment!!"
        )
    }

    await comment.deleteOne()

    await Like.deleteMany({
        comment: commentId
    })

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Comment deleted successfully!!"
        )
    )
})


export {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
}