import http from 'http';
import { WebSocketServer } from 'ws';


// Simple HTTP server (for health check / future static if needed)
const server = http.createServer((req, res) => {
res.writeHead(200, { 'Content-Type': 'text/plain' });
res.end('WebSocket server is running');
});


// WebSocket server on the same HTTP server
const wss = new WebSocketServer({ server });


let sharedContent = '';


function broadcast(data) {
const payload = JSON.stringify(data);
wss.clients.forEach((client) => {
if (client.readyState === 1 /* WebSocket.OPEN */) {
client.send(payload);
}
});
}


wss.on('connection', (ws) => {
// Send current content on join
ws.send(JSON.stringify({ type: 'update', content: sharedContent }));


ws.on('message', (raw) => {
try {
const msg = JSON.parse(raw);
if (msg?.type === 'update') {
// Update shared content
sharedContent = String(msg.content ?? '');


// Broadcast the updated content to everyone
broadcast({ type: 'update', content: sharedContent });


const preview = sharedContent.length > 200
    ? sharedContent.slice(0, 200) + '…'
    : sharedContent;

const timestamp = new Date().toLocaleString();

// Also broadcast a log entry
broadcast({
    type: 'log',
    message: `User edited at ${timestamp}`,
    content: sharedContent,      // full content (or use preview if you prefer)
    preview,                     // optional: handy for UIs
  });
  
}
} catch (e) {
ws.send(JSON.stringify({ type: 'log', message: 'Invalid message received' }));
}
});


ws.on('close', () => {
// Optional: you could broadcast disconnect logs here
});
});


const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
console.log(`WebSocket server listening on http://localhost:${PORT}/ (ws path: /ws)`);
});