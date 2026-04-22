const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors()); // Permite que nuestro juego (Vite) se comunique con este servidor

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // En desarrollo permitimos conexiones de cualquier lado
        methods: ["GET", "POST"]
    }
});

// Aquí guardaremos un registro temporal de las salas
const rooms = {};

io.on('connection', (socket) => {
    console.log(`🟢 Usuario conectado: ${socket.id}`);

    // Cuando el Jugador 1 (PC) crea una sala
    socket.on('createRoom', (roomId) => {
        rooms[roomId] = { host: socket.id, guest: null };
        socket.join(roomId);
        console.log(`🏠 Sala creada: ${roomId} por ${socket.id}`);
        socket.emit('roomCreated', roomId);
    });

    // Cuando el Jugador 2 (Móvil) intenta unirse con el código
    socket.on('joinRoom', (roomId) => {
        if (rooms[roomId] && !rooms[roomId].guest) {
            rooms[roomId].guest = socket.id;
            socket.join(roomId);
            console.log(`🤝 Usuario ${socket.id} se unió a la sala ${roomId}`);
            socket.emit('roomJoined', roomId);
            
            // Le avisamos al Host que alguien entró para que inicie la conexión WebRTC
            socket.to(rooms[roomId].host).emit('guestJoined', socket.id);
        } else {
            socket.emit('roomError', 'La sala está llena o no existe');
        }
    });

    // Este es el mensajero de WebRTC: reenvía datos técnicos entre los dos jugadores
    socket.on('signal', (data) => {
        socket.to(data.to).emit('signal', {
            from: socket.id,
            signal: data.signal
        });
    });

    socket.on('disconnect', () => {
        console.log(`🔴 Usuario desconectado: ${socket.id}`);
        // Más adelante agregaremos lógica para cerrar la sala si alguien se va
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Servidor de señalización corriendo en puerto ${PORT}`);
});