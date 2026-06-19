import express, { Express } from 'express';
import { ExpressPeerServer } from 'peer';
import cors from 'cors';
import { Server, Socket } from 'socket.io';
import { randomUUID } from 'crypto';

const app = express();
app.use(cors());

const signalingServer = app.listen(5000, () => {
  console.log('PeerJS listening on 5000');
});

const socketIoServer = app.listen(3001, () => {
  console.log('Socket.io listening on 3001');
});

const peerServer = ExpressPeerServer(signalingServer, {
  path: '/'
});

app.use('/myapp', peerServer);



const io = new Server(socketIoServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const rooms = new Map<string, { ownerId: string, socket: Socket, pendingPeers: Set<string> }>();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('create_room', () => {
    const peerId = crypto.randomUUID();
    const roomCode = Math.floor(1000 + Math.random() * 9000).toString();
    rooms.set(roomCode, { ownerId: peerId, socket: socket, pendingPeers: new Set() });

    socket.emit('room_created', { success: true, roomCode: roomCode, peerId: peerId });
  });

  socket.on('join_room', ({ roomCode }) => {
    const room = rooms.get(roomCode);
    const peerId = crypto.randomUUID();
    if (room) {
      room.pendingPeers.add(peerId);
      socket.emit('room_found', { success: true, peerId: peerId});
      room.socket.emit('pending', { peerId: peerId });
    } else {
      socket.emit('room_found', { success: false });
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);

    for (const [code, data] of rooms.entries()) {
      if (data.socket.id === socket.id) {
        rooms.delete(code);
        break;
      }
    }
  });
});
