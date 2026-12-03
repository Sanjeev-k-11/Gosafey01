import express from 'express';
import { createStaff, deleteStaff, generatePayroll, getAllStaff, getAttendanceAnalytics, getDepartmentStats, getGeneralAnalytics, getMonthlyAttendanceSummary, getMonthlyPayroll, getPayrollAnalytics, getSecurityLogs, getStaffById, incrementTask, markAttendance, purgeSession, toggleNodeLock, toggleStaffBlock, updatePayrollStatus, updatePerformance, updateStaff } from '../Controller/StaffController.js';
import adminAuth from '../middleware/adminAuth.js';
 import upload from "../middleware/multer.js";
import { staffLogin } from '../Controller/StaffLoginController.js';


const StaffRouter = express.Router();
 const staffUploads = upload.fields([
  { name: 'profilePhoto', maxCount: 1 },
  { name: 'govtIdPhoto', maxCount: 1 }
]);

StaffRouter.post('/st/adds',adminAuth,staffUploads, createStaff);            // Create
StaffRouter.get('/all',adminAuth, getAllStaff);             // Get All
StaffRouter.get('/deptstats', adminAuth, getDepartmentStats);
StaffRouter.get('/:id',adminAuth, getStaffById);            // Get Single
StaffRouter.put('/update/:id',adminAuth, updateStaff);      // Update
StaffRouter.patch('/block/:id',adminAuth, toggleStaffBlock); // Block/Unblock
StaffRouter.delete('/delete/:id',adminAuth, deleteStaff);    // Soft Delete

StaffRouter.post('/attendance/mark', adminAuth, markAttendance); 
StaffRouter.get('/attendance/monthly', adminAuth, getMonthlyAttendanceSummary);
StaffRouter.patch('/performance/update', adminAuth, updatePerformance);
StaffRouter.patch('/performance/increment/:id', adminAuth, incrementTask);
// Payroll Management
StaffRouter.post('/payroll/generate', adminAuth, generatePayroll);
StaffRouter.get('/payroll/monthly', adminAuth, getMonthlyPayroll);
StaffRouter.patch('/payroll/status/:id', adminAuth, updatePayrollStatus);
StaffRouter.patch('/security/lock-toggle/:id', adminAuth, toggleNodeLock);
StaffRouter.patch('/security/purge-session/:id', adminAuth, purgeSession);
StaffRouter.get('/security/logs/:id', adminAuth, getSecurityLogs);
StaffRouter.get('/reports/general', adminAuth, getGeneralAnalytics);
StaffRouter.get('/reports/attendance', adminAuth, getAttendanceAnalytics);
StaffRouter.get('/reports/payroll', adminAuth, getPayrollAnalytics);
 StaffRouter.post("/staff/login", staffLogin);

export default StaffRouter;