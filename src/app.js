//server instance create
const express = require ("express")
const authRouter = require("./routes/auth.routes")
const cookieParser = requuire("cookie-parser")



// server create
const app = express()


//All middlwares 
app.use(express.json())


// all APi endPoints
app.use("api/auth", authRouter)

module.exports = app 