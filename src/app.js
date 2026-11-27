//server instance create
const express = require ("express")
const cookieParser = require("cookie-parser")

//Route Require
const authRouter = require("./routes/auth.routes")
const accountRouter = require("./routes/account.routes")
const transactionRoutes = require("./routes/transaction.routes")

// server create
const app = express()


//All middlwares 
app.use(express.json())
app.use(cookieParser())


app.get("/", (req,res)=>{
    res.send("Ledger is up and running")
})
// all APi endPoints, Use route
app.use("/api/auth", authRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/transaction", transactionRoutes)

module.exports = app 