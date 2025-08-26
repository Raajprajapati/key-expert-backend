import express from 'express';
import { Server } from 'socket.io';
import { createServer } from 'node:http';
import cors from 'cors';
const app = express();

app.use(cors())
const server = createServer(app);

const port = 3000;

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

io.on('connection', (socket) => {

    socket.on('disconnect', () => {
        console.log('user disconnected');
    });
});


app.get('/', (req, res) => {
    res.send('Hello World!')

})

server.listen(port, () => {
    console.log(`Server is running on port ${port}`)
})
