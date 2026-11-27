const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const emailService = require("../services/email.services");
const accountModel = require("../models/account.model");
const userModel = require("../models/user.models");
const mongoose = require("mongoose");
/**
 * - Create a new transaction
 * The 10 step TRANSFER FLOW:
    * 1. Validate request
    * 2. Validate Idempotency key
    * 3. Check account status
    * 4. Derive sender balance from ledger
    * 5. Create transaction (PENDING)
    * 6. Create DEBIT ledger entry
    * 7. Create CREDIT ledger entry
    * 8. Mark transaction completed
    * 9. COmmit MongoDB session
    * 10. Send email Notification 
 */


async function createTransaction(req, res){
    
    /**
     * 1. Validate Request
     */
    const {fromAccount, toAccount, amount, idempotencyKey} = req.body
    

    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(401).json({
            message:"FromAccount, ToAccount, Amount and IdempotencyKey is required to proceed further."
        })
    }

    const fromUserAccount = await accountModel.findOne({
        _id:fromAccount,
    })

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if(!fromUserAccount || !toUserAccount){
        return res.status(401).json({
            message:"Invalid FromAccount or ToAccount"
        })
    }


    /**
     * 2. Validate Idempotency Key
     */

    const isTransactionAlreadyExists = await accountModel.findOne({
        idempotencyKey:idempotencyKey
    })

    if(isTransactionAlreadyExists){

        if(isTransactionAlreadyExists.status == "COMPLETED"){
            return res.status(200).json({
                message:"Transaction Compeleted"
            })
        }

        if(isTransactionAlreadyExists.status == "PENDING"){
            return res.status(202).json({
                message:"Transaction is still processing"
            })
        }

        if(isTransactionAlreadyExists.status == "REVERSED"){
            return res.status(500).json({
                message:"Transaction reversed, retry again."
            })
        }

        if(isTransactionAlreadyExists.status == "FAILED"){
            return res.status(500).json({
                message:"Transaction failed, retry again"
            })
        }
    }


    /**
     * 3. Check Account Status
     */

    if(fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE"){
        return res.status(400).json({
            message:"Both the account should be in active state to proceed the transaction."
        })
    }

    /**
     * 4. Derive sender balance from the ledger 
     * --Aggregation pipeline used 
     */

    const balance = await fromUserAccount.getBalance()

    if(balance < amount){
        return res.status(400).json({
            message:`Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`
        })
    }

    let transaction;
    try{
        
    /**
     * 5. Create Transaction
     */

    //We want that either all steps from 5 to 8 completed or none of them execute (if there is any error in any step whole action will be revert back to maintain credibility). So we have a very beautiful concept in this called session
        const session = await mongoose.startSession()
        session.startTransaction()

        transaction = ( await transactionModel.create([{
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status:"PENDING"
        }], {session}))[0]

        const debitLedgerEntry = await ledgerModel.create([{
            account:fromAccount,
            amount:amount,


            transaction:transaction._id,
            type:"DEBIT"
        }],{session})
        console.log(debitLedgerEntry)

        await (() => {
                return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
            })()

        const creditLedgerEntry = await ledgerModel.create([{
            account: toAccount,
            amount:amount,
            type:"CREDIT",
            transaction:transaction._id
        }],{session})

        await transactionModel.findOneAndUpdate(
            { _id: transaction._id },
            { status: "COMPLETED" },
            { session }
        )
        
        await session.commitTransaction()
        session.endSession();

    }catch(err){
        res.status(400).json({
            message:"Transaction is Pending, due to some issue, please retry after sometime."
        })
    }

    /**
     * 10. Send Email Notification
     */

    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)
    
    return res.status(200).json({
        message:"Transaction completed successfully",
        transaction:transaction
    })
    

}


async function createInitialFundsTransaction(req, res){
    const {toAccount, idempotencyKey, amount} = req.body

    if(!toAccount || !idempotencyKey || !amount){
        return res.status(400).json({
            message:"toAccount, idempotencyKey or amount is needed to proceed further."
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id:toAccount,
    })

    if(!toUserAccount){
        return res.status(400).json({
            message:"User not Found"
        })
    }

    const fromUserAccount = await accountModel.findOne({
       
        user: req.user._id,
    })
    if(!fromUserAccount){
        return res.status(400).json({
            message: "System user account not found."
        })
    }


    const session = await mongoose.startSession()
    session.startTransaction()

    const transaction = new transactionModel({
        fromAccount:fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status:"PENDING",
    })

    const debitLedgerEntry = await ledgerModel.create([{
        account: fromUserAccount,
        amount: amount,
        transaction: transaction._id,
        type:"DEBIT",
    }],{session})

    const creditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        amount:amount,
        transaction:transaction._id,
        type:"CREDIT"
    }],{session})

    transaction.status = "COMPLETED"
    await transaction.save({session})


    await session.commitTransaction()
    session.endSession()


    return res.status(201).json({
        message:"Initial funds transaction completed successfully",
        transaction:transaction
    })
}

module.exports = {
    createTransaction,
    createInitialFundsTransaction
}