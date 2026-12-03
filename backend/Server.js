import express from "express";
import cors from "cors";
import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import initAccountPurgeJob from './jobs/accountPurge.js';
import connectDB from "./config/mongodb.js";
import { connectCloudinary } from "./config/cloudinary.js";
import UserRouter from "./Routes/routes.js";
import AdminRoute from "./Routes/AdminRoute.js";
import DriverRoute from "./Routes/DriverRoute.js";
import RideRouter from "./Routes/RideRoute.js";
import safetyRouter from "./Routes/safetyRoutes.js";
import supportRouter from "./Routes/supportRoutes.js";
import PaymentRoute from "./Routes/PaymentRoute.js";
import { startPurgeJob } from "./utils/purgeDeletedAccounts.js";
import StaffRouter from "./Routes/StaffRoutes.js";
 
const app = express();
const port = process.env.PORT || 4000;

const startServices = async () => {
  try {
    await connectDB();
    connectCloudinary();
    initAccountPurgeJob();
    startPurgeJob();
    await import("./utils/autoBlockCron.js");
  } catch (error) {
    console.error("❌ Service initialization failed:", error);
  }
};
startServices();


app.get("/firebase-config", (req, res) => {
  res.json({
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID,
    vapidKey: process.env.FIREBASE_VAPID_KEY,
  });
});


const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"]
  },
  transports: ["websocket"],
  perMessageDeflate: false,
  pingTimeout: 10000,
  pingInterval: 5000,
  connectTimeout: 10000
});

app.set("socketio", io);

app.use(helmet());
app.use(compression());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Mednovarapido");
    socket.userId = (decoded.id || decoded._id || "").toString();
  } catch {
    // Allow connection for public/anonymous rooms only if token invalid/absent
  }
  next();
});

io.on("connection", (socket) => {
  const joinPrivateRoom = (id) => {
    if (!id) return;
    if (socket.userId && socket.userId !== String(id)) return;
    socket.join(String(id));
  };
  socket.on("join_private", joinPrivateRoom);
  socket.on("join", joinPrivateRoom);
  socket.on("join_ride", (rideId) => {
    if (!rideId) return;
    socket.join(`ride_${rideId}`);
  });
  socket.on("update_location", (data) => {
    if (!data?.rideId || !data?.coords) return;
    io.to(`ride_${data.rideId}`).emit("location_changed", data.coords);
  });
  socket.on("disconnect", () => {
  });
});


app.use("/user", UserRouter);
app.use("/admin", AdminRoute);
app.use("/driver", DriverRoute);
app.use("/ride", RideRouter);
app.use("/safety", safetyRouter);
app.use("/support", supportRouter);
app.use("/payouts", PaymentRoute);
app.use('/staffro',StaffRouter);

app.get("/", (req, res) => {
  res.status(200).json({ status: "Online", engine: "GoSafe Real-time v2.1" });
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

httpServer.listen(port, () => {
});
process.on("SIGTERM", () => {
  console.info("SIGTERM signal received. Closing HTTP server.");
  io.close(() => {
    httpServer.close(async () => {
      try {
        await mongoose.connection.close();
      } catch (err) {
        console.error("Error closing MongoDB connection:", err);
      }
      process.exit(0);
    });
  });
});