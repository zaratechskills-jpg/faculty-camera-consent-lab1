const socket=io();
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let roomId=params.get("room")||"",role="",trainerSocketId=null,localStream=null;
const peers=new Map();
const rtcConfig={iceServers:[{urls:"stun:stun.l.google.com:19302"}]};
function status(msg){$("facultyStatus").textContent=msg;}
function createPeer(id){
  let pc=peers.get(id); if(pc)return pc;
  pc=new RTCPeerConnection(rtcConfig);peers.set(id,pc);
  pc.onicecandidate=e=>{if(e.candidate)socket.emit("signal",{to:id,data:{candidate:e.candidate}});};
  pc.ontrack=e=>{
    const v=document.querySelector(`[data-video="${id}"]`);
    if(v && e.streams[0])v.srcObject=e.streams[0];
    const s=document.querySelector(`[data-state="${id}"]`);
    if(s)s.textContent="Live camera received (with faculty consent).";
  };
  pc.onconnectionstatechange=()=>{
    const s=document.querySelector(`[data-state="${id}"]`);
    if(s && ["failed","disconnected"].includes(pc.connectionState))s.textContent="Connection issue: "+pc.connectionState;
  };
  return pc;
}
$("createBtn").onclick=()=>{
  socket.emit("create-room",{trainerName:$("trainerName").value},r=>{
    if(!r?.ok)return;
    role="trainer";roomId=r.roomId;
    $("shareLink").value=`${location.origin}/?room=${encodeURIComponent(roomId)}`;
    $("pin").textContent=r.pin;$("trainerInfo").classList.remove("hidden");$("createBtn").disabled=true;
  });
};
$("copyLink").onclick=async()=>{
  try{await navigator.clipboard.writeText($("shareLink").value);$("copyLink").textContent="Copied";}
  catch{$("shareLink").select();document.execCommand("copy");$("copyLink").textContent="Copied";}
};
$("joinBtn").onclick=()=>{
  if(!roomId){status("Open the participant link supplied by your trainer.");return;}
  socket.emit("join-room",{roomId,pin:$("facultyPin").value.trim(),name:$("facultyName").value},r=>{
    if(!r?.ok){status(r?.error||"Could not join.");return;}
    role="participant";trainerSocketId=r.trainerSocketId;status(r.message);
    $("shareControls").classList.remove("hidden");$("joinBtn").disabled=true;
  });
};
$("shareBtn").onclick=async()=>{
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){status("Camera sharing requires HTTPS and a supported browser.");return;}
    $("shareBtn").disabled=true;
    localStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});
    $("selfPreview").srcObject=localStream;
    const pc=createPeer(trainerSocketId);
    localStream.getTracks().forEach(t=>pc.addTrack(t,localStream));
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);
    socket.emit("signal",{to:trainerSocketId,data:{description:pc.localDescription}});
    status("Camera is being shared with the trainer. Press Stop sharing when finished.");
    $("stopShareBtn").disabled=false;
  }catch(e){$("shareBtn").disabled=false;status(e.name==="NotAllowedError"?"Camera permission was denied.":`Camera could not start: ${e.name}`);}
};
$("stopShareBtn").onclick=()=>{
  if(localStream)localStream.getTracks().forEach(t=>t.stop());
  localStream=null;$("selfPreview").srcObject=null;
  for(const pc of peers.values())pc.close();peers.clear();
  $("stopShareBtn").disabled=true;$("shareBtn").disabled=false;status("Camera sharing stopped.");
};
$("endBtn").onclick=()=>{socket.emit("end-room");location.href="/";};
socket.on("participant-joined",({id,name})=>{
  if(role!=="trainer")return;
  $("participants").querySelector(".muted")?.remove();
  const box=document.createElement("div");box.className="person";box.id=`person-${id}`;
  const h=document.createElement("h4");h.textContent=name;
  const s=document.createElement("p");s.dataset.state=id;s.className="muted";s.textContent="Joined — camera not shared.";
  const v=document.createElement("video");v.autoplay=true;v.playsInline=true;v.dataset.video=id;
  box.append(h,s,v);$("participants").append(box);
});
socket.on("signal",async({from,data})=>{
  try{
    const pc=createPeer(from);
    if(data.description){
      await pc.setRemoteDescription(data.description);
      if(data.description.type==="offer"){
        const answer=await pc.createAnswer();await pc.setLocalDescription(answer);
        socket.emit("signal",{to:from,data:{description:pc.localDescription}});
      }
    }else if(data.candidate)await pc.addIceCandidate(data.candidate);
  }catch(e){console.error("WebRTC signaling error",e);}
});
socket.on("participant-left",({id})=>{peers.get(id)?.close();peers.delete(id);$(`person-${id}`)?.remove();});
socket.on("room-ended",()=>{
  if(localStream)localStream.getTracks().forEach(t=>t.stop());
  localStream=null;status("The trainer ended this session.");$("shareControls").classList.add("hidden");
});
if(roomId)status("Trainer session link detected. Enter the PIN to join.");
