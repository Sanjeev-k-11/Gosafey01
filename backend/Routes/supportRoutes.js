import express from "express";
import { adminGetActiveChats, adminGetAllTickets, adminGetResolvedDriverChats, adminGetResolvedHistory, adminResolveChat, adminResolveTicket, adminSearchUser, createTicket, driverGetTickets, getActiveChats, getChatHistory, getMySupportHistory, reportLostItem, sendChatMessage } from "../Controller/supportController.js";
import { Usermiddleware } from "../middleware/authMiddleware.js";
import adminAuth from "../middleware/adminAuth.js";
import driverAuth from "../middleware/driverAuth.js";
 

const supportRouter = express.Router();
supportRouter.post("/ticket", Usermiddleware, createTicket);
supportRouter.post("/lost-item", Usermiddleware, reportLostItem);
supportRouter.get("/my-history",Usermiddleware , getMySupportHistory);
supportRouter.get("/admin/all",adminAuth , adminGetAllTickets);
supportRouter.patch("/admin/resolve/:id", adminAuth, adminResolveTicket);

supportRouter.patch("/resolve/:id", adminAuth, adminResolveChat);

supportRouter.post("/chat/sends", adminAuth, sendChatMessage);

supportRouter.post("/chat/send", Usermiddleware, sendChatMessage);
supportRouter.get("/chat/history", Usermiddleware, getChatHistory);
supportRouter.get("/active-chats", adminAuth, adminGetActiveChats);
supportRouter.get("/driver-chats", adminAuth, getActiveChats);


supportRouter.get("/admin/search-user", adminAuth, adminSearchUser);
supportRouter.get("/admin/resolved-history", adminAuth, adminGetResolvedHistory);
supportRouter.get("/my-complaints", driverAuth, driverGetTickets);
supportRouter.get('/resolved-chats', adminAuth, adminGetResolvedDriverChats)



export default supportRouter;