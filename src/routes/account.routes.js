const express = require("express")
const authMiddleware= require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")

const router = express.Router()


/**
 * -POST /api/accounts/
 * -Create a new account
 * -Protected route (You need to have a valid token)
 */

router.post("/",authMiddleware.authMiddleware,accountController.createAccountController)


/**
 * - GET /api/accounts/
 * - Get all account of the loggend in User
 * - Protected Route
 */

router.get("/", authMiddleware.authMiddleware, accountController.getUserAccountController)


/**
 * - GET /api/accounts/balance/:accountId
 */

router.get("/balance/:accountId", authMiddleware.authMiddleware, accountController.getAccountBalanceController)

module.exports = router