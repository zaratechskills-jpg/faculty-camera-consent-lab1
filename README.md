# Faculty Camera Consent Lab — corrected WebRTC demo

## Important hosting requirement
This is a Node.js + Socket.IO application. It **will not work on Netlify Drop/static hosting**. Deploy it to a Node.js host that supports WebSockets and HTTPS (for example Render or Railway).

## Deploy on Render
1. Extract the ZIP and upload the project to a GitHub repository.
2. In Render, create a **New Web Service** and connect that repository.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. Deploy, then open the Render HTTPS URL on the trainer laptop.
5. Create a trainer session. Share the generated participant URL and PIN with faculty.

## How to test
1. Open the trainer URL on a laptop and create a session.
2. Open the participant URL on a phone using mobile data, enter the PIN and name.
3. Press **Share camera with trainer** and explicitly allow camera permission.
4. The video should appear in the trainer dashboard.
5. Press **Stop sharing camera** to stop the stream.

## Privacy
No hidden camera access, recording, screenshots, uploads or video storage are implemented. Faculty choose whether to share, and can stop at any time. Share the session PIN only with invited participants.

## Connectivity note
The demo uses a public STUN server. Some carrier networks/firewalls need a TURN relay for reliable connectivity. Add a trusted TURN service for production reliability. This sample is for an FDP lab, not a hardened production system.
