const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")


const userSchema = mongoose.Schema({
    email:{
        type: String,
        required: [true, "Email required"],
        trim: true,
        lowercase: true,
        match:[/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/, "Invalid Email Address"],
        unique:[true, "Email Already exist"]
    },
    name:{
        type: String,
        rquired:[true, "Name is required for creating a account"]
    },
    password:{
        type:String,
        rquired:[true, "Password is required for creating a account"],
        minlength:[6,"Minimum lenght is 6"],
        select: false
    },
    systemUser:{
        type:Boolean,
        default:false,
        immutable:true,
        select:false
    }
},{
    timestamps:true
})



//store the password of the user inside the db in hash format
userSchema.pre("save", async function (){
    if (!this.isModified("password")){
        return
    }

    const hash = await bcrypt.hash(this.password, 10)
    this.password = hash

    return
})


//compare the login password with the password store in the db
userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password)
}


const userModel = mongoose.model("user", userSchema)

module.exports = userModel