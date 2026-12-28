const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));
app.get("/health", (_req, res) => res.json({ ok: true }));

const rooms = new Map();
const makeCode = () => Math.random().toString(36).slice(2, 6).toUpperCase();

function publicRoom(room) {
  return {
    code: room.code,
    players: room.players.map(p => ({ name: p.name, id: p.id })),
    started: room.started,
    turn: room.turn,
    territories: room.territories
  };
}

function sendRoom(room) {
  io.to(room.code).emit("room-update", publicRoom(room));
}

io.on("connection", socket => {
  socket.on("create-room", ({ name }) => {
    let code;
    do { code = makeCode(); } while (rooms.has(code));
    const room = {
      code,
      players: [{ id: socket.id, name: String(name || "Oyuncu 1").slice(0, 18) }],
      started: false,
      turn: 0,
      territories: [
        { id: 0, name: "Kuzey", owner: null, troops: 1 },
        { id: 1, name: "Batı", owner: null, troops: 1 },
        { id: 2, name: "Merkez", owner: null, troops: 1 },
        { id: 3, name: "Doğu", owner: null, troops: 1 },
        { id: 4, name: "Güney", owner: null, troops: 1 },
        { id: 5, name: "Ada", owner: null, troops: 1 }
      ]
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit("room-created", { code });
    sendRoom(room);
  });

  socket.on("join-room", ({ code, name }) => {
    const room = rooms.get(String(code || "").trim().toUpperCase());
    if (!room) return socket.emit("notice", "Bu oda bulunamadı.");
    if (room.players.length >= 2) return socket.emit("notice", "Oda dolu. En fazla 2 oyuncu katılabilir.");
    if (room.started) return socket.emit("notice", "Bu oyun zaten başlamış.");
    room.players.push({ id: socket.id, name: String(name || "Oyuncu 2").slice(0, 18) });
    socket.join(room.code);
    socket.data.roomCode = room.code;
    sendRoom(room);
  });

  socket.on("start-game", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.players.length !== 2) return;
    room.started = true;
    room.turn = 0;
    room.territories.forEach((t, i) => {
      t.owner = i % 2;
      t.troops = 1;
    });
    sendRoom(room);
  });

  socket.on("claim-territory", ({ territoryId }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started) return;
    const playerIndex = room.players.findIndex(p => p.id === socket.id);
    if (playerIndex !== room.turn) return socket.emit("notice", "Şu an sıra sende değil.");
    const t = room.territories.find(x => x.id === Number(territoryId));
    if (!t) return;
    if (t.owner === playerIndex) {
      t.troops += 1;
    } else {
      t.owner = playerIndex;
      t.troops = 1;
    }
    room.turn = 1 - room.turn;
    sendRoom(room);
  });

  socket.on("disconnect", () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    room.players = room.players.filter(p => p.id !== socket.id);
    if (room.players.length === 0) rooms.delete(code);
    else {
      room.started = false;
      room.territories.forEach(t => { t.owner = null; t.troops = 1; });
      sendRoom(room);
      io.to(code).emit("notice", "Diğer oyuncu bağlantıyı kesti. Oda yeniden bekleme durumuna alındı.");
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Oyun sunucusu ${PORT} portunda hazır.`));