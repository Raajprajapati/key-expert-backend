import { IncomingMessage, ServerResponse, Server as HttpServer } from 'http';
import { Server } from 'socket.io';

export function setupSocket(server: HttpServer<typeof IncomingMessage, typeof ServerResponse>) {
    const io = new Server(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    const rooms  : Record<string, {
        password: string;
        users: string[];
    }>= {}; // { roomCode: { password: 'xxx', users: [socketId1, socketId2] } }

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        // Create Room
        socket.on('createRoom', ({ roomCode, password }, callback) => {
            if (rooms[roomCode]) {
                return callback({ success: false, message: 'Room already exists.' });
            }

            rooms[roomCode] = { password, users: [socket.id] };
            socket.join(roomCode);

            callback({ success: true, message: 'Room created successfully.' });
        });

        // Join Room
        socket.on('joinRoom', ({ roomCode, password }, callback) => {
            const room = rooms[roomCode];

            if (!room) {
                return callback({ success: false, message: 'Room does not exist.' });
            }

            if (room.password !== password) {
                return callback({ success: false, message: 'Incorrect password.' });
            }

            if (room.users.length >= 2) {
                return callback({ success: false, message: 'Room is full.' });
            }

            room.users.push(socket.id);
            socket.join(roomCode);

            callback({ success: true, message: 'Joined room successfully.' });

            // Notify both users (if 2 connected)
            if (room.users.length === 2) {
                io.to(roomCode).emit('bothUsersConnected', { roomCode });
            }
        });

        // Handle disconnect
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
            for (const roomCode in rooms) {
                const room = rooms[roomCode];
                const index = room.users.indexOf(socket.id);
                if (index !== -1) {
                    room.users.splice(index, 1);

                    // Notify remaining user (if any)
                    if (room.users.length === 1) {
                        io.to(room.users[0]).emit('userLeft', { message: 'Other user has disconnected.' });
                    }

                    // Delete room if empty
                    if (room.users.length === 0) {
                        delete rooms[roomCode];
                    }
                    break;
                }
            }
        });
    });
}
