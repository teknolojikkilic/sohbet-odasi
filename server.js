const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

let sayac = 0;            // giriş sırası
const kullanicilar = new Map(); // socket.id -> {no, isim}
const gecmis = [];        // son 100 mesaj

const liste = () => [...kullanicilar.values()].sort((a, b) => a.no - b.no);
const temizle = s => String(s || '').trim().slice(0, 300);

io.on('connection', socket => {
  socket.on('katil', isim => {
    isim = temizle(isim).slice(0, 24);
    if (!isim || kullanicilar.has(socket.id)) return;
    const k = { no: ++sayac, isim };
    kullanicilar.set(socket.id, k);
    socket.emit('hosgeldin', { ben: k, gecmis });
    const m = { tip: 'sistem', metin: `${k.no}. ${k.isim} sohbete katıldı`, zaman: Date.now() };
    ekle(m); io.emit('mesaj', m);
    io.emit('liste', liste());
  });

  socket.on('mesaj', metin => {
    const k = kullanicilar.get(socket.id);
    metin = temizle(metin);
    if (!k || !metin) return;
    const m = { tip: 'kullanici', no: k.no, isim: k.isim, metin, zaman: Date.now() };
    ekle(m); io.emit('mesaj', m);
  });

  socket.on('disconnect', () => {
    const k = kullanicilar.get(socket.id);
    if (!k) return;
    kullanicilar.delete(socket.id);
    const m = { tip: 'sistem', metin: `${k.no}. ${k.isim} ayrıldı`, zaman: Date.now() };
    ekle(m); io.emit('mesaj', m);
    io.emit('liste', liste());
  });
});

function ekle(m) { gecmis.push(m); if (gecmis.length > 100) gecmis.shift(); }

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sohbet odası çalışıyor: ' + PORT));
