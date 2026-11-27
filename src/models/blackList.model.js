const mongoose = require("mongoose")

const tokenBlacklistSchema = new mongoose.Schema({
    token:{
        type:String,
        required:[true, "Token required"],
        unique:[true, "Token is already blacklisted."]
    }
},{
    timestamps:true
})

tokenBlacklistSchema.index({createdAt: 1}, {
    expireAfterSeconds: 60 * 60 * 24 * 3  // After 3 days token will automatically deleted
})


const tokenBlacklistModel = mongoose.model("tokenBlackList", tokenBlacklistSchema);

module.exports = tokenBlacklistModel;