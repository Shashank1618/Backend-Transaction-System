require("dotenv").config()

const mongoose = require("mongoose")

async function connectToDB() {
    await mongoose.connect(process.env.MONGO_URI)
        try{
            //console.log("Mongo readyState:", mongoose.connection.readyState)
            console.log("Server is connected to DB")
        }
        catch{
            console.log("Error Connecting to DB")
            console.log(err)
            process.exit(1)
        }
}

module.exports = connectToDB