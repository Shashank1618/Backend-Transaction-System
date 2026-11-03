const userModel = require("../models/user.models")
const jwt = require("jsonwebtoken")

/** 
* - user register controller 
* - POST /api/auth/register
*/

async function userRegisterController(req, res){
    const {email, name, password} = req.body

    const isExists = await userModel.findOne({
        email: email
    })

    if(isExist) {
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
}

module.exports = {
    userRegisterController
}