const express = require("express");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const rooms = new Map();
const makeCode = () => String(crypto.randomInt(100000, 1000000));
const makeId = () => crypto.randomBytes(12).toString("hex");
app.use(express.static("public"));
app.get("/health", (_req,res) => res.json({ok:true}));
io.on("connection", socket => {
  socket.on("create-room", ({trainerName}={}, cb) => {
    const roomId=makeId(), pin=makeCode();
    rooms.set(roomId,{pin,trainerSocketId:socket.id,trainerName:String(trainerName||"Trainer").slice(0,40),participants:new Map()});
    socket.join(roomId); socket.data.roomId=roomId; socket.data.role="trainer";
    cb?.({ok:true,roomId,pin});
  });
  socket.on("join-room", ({roomId,pin,name}={},cb) => {
    const room=rooms.get(String(roomId||""));
    if(!room || String(pin||"")!==room.pin){cb?.({ok:false,error:"Room link or PIN is incorrect, or the room has ended."});return;}
    const participantName=String(name||"Faculty").trim().slice(0,40)||"Faculty";
    room.participants.set(socket.id,participantName);
    socket.join(roomId); socket.data.roomId=roomId; socket.data.role="participant";
    cb?.({ok:true,trainerSocketId:room.trainerSocketId,message:"Joined. Camera is OFF until you choose to share it."});
    io.to(room.trainerSocketId).emit("participant-joined",{id:socket.id,name:participantName});
  });
  socket.on("signal",({to,data}={})=>{
    const room=rooms.get(socket.data.roomId); if(!room||!to||!data)return;
    const permitted=socket.data.role==="trainer"?room.participants.has(to):room.trainerSocketId===to;
    if(permitted)io.to(to).emit("signal",{from:socket.id,data});
  });
  socket.on("end-room",()=>{
    const id=socket.data.roomId,room=rooms.get(id);
    if(room&&room.trainerSocketId===socket.id){io.to(id).emit("room-ended");rooms.delete(id);}
  });
  socket.on("disconnect",()=>{
    const id=socket.data.roomId,room=rooms.get(id);if(!room)return;
    if(room.trainerSocketId===socket.id){io.to(id).emit("room-ended");rooms.delete(id);}
    else if(room.participants.delete(socket.id))io.to(room.trainerSocketId).emit("participant-left",{id:socket.id});
  });
});
server.listen(PORT,()=>console.log(`Consent camera demo listening on ${PORT}`));