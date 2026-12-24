import { Video } from "../models/video.model.js"
import { Subscription } from "../models/subscription.model.js"
import { Like } from "../models/like.model.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"


const getChannelStats = asyncHandler(async (req, res) => {
    const channelId = req.user._id

    const [videoStats, totalSubscribers] = await Promise.all([
        Video.aggregate([
            {
                $match: {
                    owner: channelId
                }
            },
            {
                $lookup: {
                    from: Like.collection.name,
                    localField: "_id",
                    foreignField: "video",
                    as: "likes",
                    pipeline: [
                        {
                            $count: "count"
                        }
                    ]
                }
            },
            {
                $addFields: {
                    likesCount: {
                        $ifNull: [
                            { $arrayElemAt: ["$likes.count", 0] },
                            0
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalVideos: { $sum: 1 },
                    totalViews: { $sum: "$views" },
                    totalLikes: { $sum: "$likesCount" }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalVideos: 1,
                    totalViews: 1,
                    totalLikes: 1
                }
            }
        ]),

        Subscription.countDocuments({
            channel: channelId
        })
    ])

    const stats = {
        totalVideos: videoStats[0]?.totalVideos || 0,
        totalViews: videoStats[0]?.totalViews || 0,
        totalLikes: videoStats[0]?.totalLikes || 0,
        totalSubscribers
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            stats,
            "Channel statistics fetched successfully!!"
        )
    )
})


const getChannelVideos = asyncHandler(async (req, res) => {
    const channelId = req.user._id

    const videos = await Video.aggregate([
        {
            $match: {
                owner: channelId
            }
        },
        {
            $lookup: {
                from: Like.collection.name,
                localField: "_id",
                foreignField: "video",
                as: "likes",
                pipeline: [
                    {
                        $count: "count"
                    }
                ]
            }
        },
        {
            $addFields: {
                likesCount: {
                    $ifNull: [
                        { $arrayElemAt: ["$likes.count", 0] },
                        0
                    ]
                }
            }
        },
        {
            $project: {
                title: 1,
                description: 1,
                thumbnail: 1,
                videoFile: 1,
                duration: 1,
                views: 1,
                isPublished: 1,
                likesCount: 1,
                createdAt: 1,
                updatedAt: 1
            }
        },
        {
            $sort: {
                createdAt: -1
            }
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            videos,
            "Channel videos fetched successfully!!"
        )
    )
})


export {
    getChannelStats,
    getChannelVideos
}