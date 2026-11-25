const userModel = require("../models/user.models")
const jwt = require("jsonwebtoken")
const emailService = require("../services/email.services")

/** 
* - user register controller 
* - POST /api/auth/register
*/

async function userRegisterController(req, res){
    console.log("Request body: ", req.body)
    const {email, name, password} = req.body
    console.log("Request body: ", req.body)
    const isExists = await userModel.findOne({
        email: email
    })

    if(isExists) {
        return res.status(422).json({
            message:"User already exist",
            status:"failed"
        })
    }

    const user = await userModel.create({
        email, name, password
    })
    // in order to make the user login we gave it JWT and the normal syntax of it, it require string and a secret key( we can get it from the internet)
    const token = jwt.sign({userId:user._id}, process.env.JWT_SECRET, { expiresIn: "3d"})

    // now I can save the token inside the cookie as I have installed the package cookie-parser and that cookie-parser is required in the app.js file

    res.cookie("token",token)

    res.status(201).json({
        user:{
            _id: user._id,
            email:user.email,
            name:user.name
        },
        token
    })
    await emailService.sendRegistrationEmail(user.email, user.name)
}




/**
 * - User login controller
 * - POST /api/auth/login
 */

async function userLoginController(req, res){
    const {email, password}= req.body

    //finding the user in the database with this line but password does not come with this so 
    //const user = await userModel.findOne({ email })

    const user = await userModel.findOne({ email }).select("+password")

    if(!user){
        return res.status(401).json({
            message:"User not found"
        })
    }
    const isValidPassword = await user.comparePassword(password)

    if(!isValidPassword){
        return res.status(401).json({
            message:"Password is Invalid"
        })
    }

    const token = jwt.sign({userId:user._id}, process.env.JWT_SECRET, { expiresIn: "3d"})
    
    res.cookie("token",token)

    res.status(200).json({
        user:{
            _id: user._id,
            email:user.email,
            name:user.name
        },
        token
    })
}



module.exports = {
    userRegisterController,
    userLoginController
}