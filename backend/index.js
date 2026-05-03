import express from "express"
// Trigger nodemon restart
import dotenv from "dotenv"
import crypto from "crypto"
dotenv.config()

// Force logout on server restart by invalidating all old tokens
process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
import sequelize, { connectDb } from "./config/database.js"
import "./models/user.model.js"
import "./models/conversation.model.js"
import authRouter from "./routes/auth.routes.js"
import cors from "cors"
import cookieParser from "cookie-parser"
import userRouter from "./routes/user.routes.js"


const app=express()
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))
const port=process.env.PORT || 5000
app.use(express.json())
app.use(cookieParser())
app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)


const server = app.listen(port, async () => {
    try {
        await connectDb();
        await sequelize.sync({ alter: true });
        console.log("server started");
    } catch (err) {
        console.error("Server initialization error:", err);
    }
});

server.on('error', (err) => {
    console.error("Server caught error:", err);
});

