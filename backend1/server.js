const express=require("express");const cors=require("cors");
const eventsRoutes=require("./routes/eventsRoutes");const authRoutes=require("./routes/authRoutes");const registrationsRoutes=require("./routes/registrationsRoutes");const attendeesRoutes=require("./routes/attendeesRoutes");const messagesRoutes=require("./routes/messagesRoutes");const statsRoutes=require("./routes/statsRoutes");
const app=express();const PORT=process.env.PORT||3000;app.use(cors());app.use(express.json());
app.use("/api/auth",authRoutes);app.use("/api/events",eventsRoutes);app.use("/api/registrations",registrationsRoutes);app.use("/api/attendees",attendeesRoutes);app.use("/api/messages",messagesRoutes);app.use("/api/stats",statsRoutes);
app.get("/",(req,res)=>res.send("Welcome to Events & Workshops Registration API!"));app.get("/api/health",(req,res)=>res.json({status:"success",message:"Backend server is running!"}));
app.use((req,res)=>res.status(404).json({success:false,message:"Route not found"}));app.listen(PORT,()=>console.log(`Server is running on http://localhost:${PORT}`));
