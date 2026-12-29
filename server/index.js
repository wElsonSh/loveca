import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: '*', // На этапе разработки разрешаем подключения с любого порта (Vite)
    },
});

// Наше состояние в памяти сервера
const state = {
    hePressed: false,
    shePressed: false,
};

io.on('connection', (socket) => {
    console.log('Кто-то подключился:', socket.id);

    // Сразу отправляем новому подключившемуся текущее состояние
    socket.emit('state_update', state);

    // Слушаем нажатие или отпускание кнопки от клиента
    socket.on('press_change', ({ role, isPressed }) => {
        // Запоминаем за этим сокетом его роль ('he' или 'she')
        socket.role = role;

        if (role === 'he') state.hePressed = isPressed;
        if (role === 'she') state.shePressed = isPressed;

        console.log('Новое состояние:', state);

        // Рассылаем обновлённое состояние обоим подключённым экранам
        io.emit('state_update', state);
    });

    // Защита: если человек закрыл вкладку с зажатой кнопкой, сбрасываем его статус
    socket.on('disconnect', () => {
        if (socket.role === 'he' && state.hePressed) {
            state.hePressed = false;
            io.emit('state_update', state);
        }
        if (socket.role === 'she' && state.shePressed) {
            state.shePressed = false;
            io.emit('state_update', state);
        }
        console.log('Отключился:', socket.id);
    });
});

const PORT = 3001;
httpServer.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});