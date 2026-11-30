const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// Optional: Supabase-Datenbank anbinden (über Render Environment Variables)
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

// Aktive Spieler im Arbeitsspeicher + Fallback-Speicher
const activePlayers = {};
const fallbackDB = {};

// Dorf-Ausbau-Status pro Haus (wird gemeinsam von allen Eulen eines Hauses ausgebaut!)
const villageProgress = {
  'Schneeeulen': { wood: 0, stone: 0, level: 1, decorations: [] },
  'Waldkäuze': { wood: 0, stone: 0, level: 1, decorations: [] },
  'Schleiereulen': { wood: 0, stone: 0, level: 1, decorations: [] },
  'Uhus': { wood: 0, stone: 0, level: 1, decorations: [] }
};

// Einfacher Wortfilter für den Unterricht
const badWords = ['idiot', 'dumm', 'scheiße', 'arsch', 'blödmann'];
function filterText(text) {
  let clean = text;
  badWords.forEach(word => {
    const regex = new RegExp(word, 'gi');
    clean = clean.replace(regex, '***');
  });
  return clean;
}

// Spielstand laden (aus Supabase oder Fallback)
async function loadOwlData(name, pin) {
  const key = `${name.toLowerCase()}_${pin}`;
  if (supabase) {
    const { data } = await supabase
      .from('owls')
      .select('*')
      .eq('owl_key', key)
      .single();
    if (data) return data.profile;
  }
  return fallbackDB[key] || null;
}

// Spielstand speichern
async function saveOwlData(profile) {
  const key = `${profile.name.toLowerCase()}_${profile.pin}`;
  fallbackDB[key] = profile;
  if (supabase) {
    await supabase
      .from('owls')
      .upsert({ owl_key: key, profile: profile });
  }
}

io.on('connection', (socket) => {
  // Login oder neue Eule erstellen
  socket.on('loginOrCreate', async (data, callback) => {
    const cleanName = (data.name || '').trim().substring(0, 15);
    const cleanPin = (data.pin || '').trim().substring(0, 8);

    if (!cleanName || !cleanPin) {
      return callback({ success: false, error: 'Bitte Name und Geheimwort eingeben.' });
    }

    let profile = await loadOwlData(cleanName, cleanPin);

    // Falls noch kein Profil existiert -> Neue Eule anlegen
    if (!profile) {
      if (!data.isNew) {
        return callback({ success: false, error: 'Eule nicht gefunden! Prüfe Name & Geheimwort oder erstelle eine neue Eule.' });
      }
      profile = {
        name: cleanName,
        pin: cleanPin,
        house: data.house,
        featherColor: data.featherColor,
        scarfColor: data.scarfColor,
        hatType: data.hatType,
        wood: 2,
        stone: 1,
        feathers: 10, // Währung (Goldfedern)
        completedQuests: [],
        roomDecorations: []
      };
      await saveOwlData(profile);
    }

    activePlayers[socket.id] = {
      id: socket.id,
      ...profile,
      zone: 'marktplatz', // Startort: Zentraler Marktplatz
      x: 480 + Math.floor(Math.random() * 80 - 40),
      y: 340 + Math.floor(Math.random() * 80 - 40)
    };

    callback({ success: true, player: activePlayers[socket.id], villageProgress });

    socket.emit('currentPlayers', activePlayers);
    socket.broadcast.emit('newPlayer', activePlayers[socket.id]);
  });

  // Bewegung der Eule
  socket.on('playerMovement', (pos) => {
    if (activePlayers[socket.id]) {
      activePlayers[socket.id].x = pos.x;
      activePlayers[socket.id].y = pos.y;
      activePlayers[socket.id].zone = pos.zone;
      socket.broadcast.emit('playerMoved', {
        id: socket.id,
        x: pos.x,
        y: pos.y,
        zone: pos.zone
      });
    }
  });

  // Tibia-Chat (Sprechblase + Log)
  socket.on('chatMessage', (msg) => {
    const p = activePlayers[socket.id];
    if (p && msg && msg.trim().length > 0) {
      const cleanMsg = filterText(msg.trim().substring(0, 90));
      io.emit('playerChatted', {
        id: socket.id,
        name: p.name,
        house: p.house,
        zone: p.zone,
        message: cleanMsg
      });
    }
  });

  // Quest abgeschlossen -> Belohnung speichern
  socket.on('completeQuest', async (questData) => {
    const p = activePlayers[socket.id];
    if (!p) return;
    if (!p.completedQuests.includes(questData.questId)) {
      p.completedQuests.push(questData.questId);
    }
    p.wood += questData.rewardWood || 0;
    p.stone += questData.rewardStone || 0;
    p.feathers += questData.rewardFeathers || 0;

    await saveOwlData(p);
    socket.emit('updateInventory', p);
  });

  // Ressourcen fürs eigene Haus-Dorf spenden & Dorf ausbauen
  socket.on('contributeVillage', async (data) => {
    const p = activePlayers[socket.id];
    if (!p) return;
    const v = villageProgress[p.house];
    if (!v) return;

    if (data.type === 'wood' && p.wood > 0) {
      p.wood -= 1;
      v.wood += 1;
    } else if (data.type === 'stone' && p.stone > 0) {
      p.stone -= 1;
      v.stone += 1;
    }

    // Level-Up des Dorfes alle 5 Ressourcen
    v.level = 1 + Math.floor((v.wood + v.stone) / 5);

    await saveOwlData(p);
    socket.emit('updateInventory', p);
    io.emit('villageUpdated', villageProgress);
  });

  socket.on('disconnect', () => {
    delete activePlayers[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Eulen-Welt Server läuft auf Port ${PORT}`);
});