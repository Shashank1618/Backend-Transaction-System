const userModel = require("../models/user.models")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blackList.model")


async function authMiddleware(req, res, next){
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(401).json({
            message:"Unauthorized access, token is missing"
        })
    }

    const isBlackListed = await tokenBlacklistModel.findOne({ token })
    if(isBlackListed){
        return res.status(401).json({
            message: "Unauthorized access, token is invalid."
        })
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById(decoded.userId)

        req.user = user
        return next()

    }catch(err){
        return res.status(401).json({
            message:"Unauthorized access, token is not valid"
        })
    }
}

async function authSystemMiddleware(req, res, next){
    const token = req.cookies.token || req.headers.authorizatoin?.split("")[1]

    if(!token){
        return res.status(401).json({
            message:"Unauthorized access, token is not found."
        })
    }


    const isBlackListed = await tokenBlacklistModel.findOne({ token })
    if(isBlackListed){
        return res.status(401).json({
            message: "Unauthorized access, token is invalid."
        })
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
       
        //if there is some sensitive information present in the user model then by default we make it false because we don't want to read that, but here we want to check whether that user is a system user or not that's why here we use 
        /**
         * -  .select("+systemUser")
         */
        const user = await userModel.findById(decoded.userId).select("+systemUser")

        if(!user.systemUser){
            return res.status(403).json({
                message:"Forbidden access, not a system user."
            })
        }

        req.user = user
        
        return next()

    }catch(err){
        console.log(err)
        return res.status(401).json({
            message:"Unauthorized access, token is invalid."
        })
    }
}

module.exports = {
    authMiddleware,
    authSystemMiddleware
}