const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// Zugangsdaten aus den Render Environment Variables
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';
const TEACHER_PIN = process.env.TEACHER_PIN || 'lehrer2026';
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

const activePlayers = {};
const fallbackDB = {};
const fallbackLetters = [];
const fallbackQuests = [];
const chatHistory = [];

// Gemeinsamer Dorf-Ausbau-Status pro Eulen-Clan
const villageProgress = {
  'Schneeeulen': { wood: 0, stone: 0, level: 1 },
  'Waldkäuze': { wood: 0, stone: 0, level: 1 },
  'Schleiereulen': { wood: 0, stone: 0, level: 1 },
  'Uhus': { wood: 0, stone: 0, level: 1 }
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

// Spielstand aus Supabase (oder Fallback) laden
async function loadOwlData(name, pin) {
  const key = `${name.toLowerCase()}_${pin}`;
  if (supabase) {
    const { data, error } = await supabase.from('owls').select('*').eq('owl_key', key).single();
    if (error && error.code !== 'PGRST116') {
      console.error('Supabase Lade-Fehler:', error.message);
    }
    if (data) return data.profile;
  }
  return fallbackDB[key] || null;
}

// Spielstand in Supabase (und Fallback) speichern
async function saveOwlData(profile) {
  const key = `${profile.name.toLowerCase()}_${profile.pin}`;
  fallbackDB[key] = profile;
  if (supabase) {
    const { error } = await supabase.from('owls').upsert({ owl_key: key, profile: profile });
    if (error) {
      console.error('Supabase Speicher-Fehler:', error.message);
    }
  }
}

// Eigene Aufgaben des Lehrers laden
async function loadCustomQuests() {
  if (supabase) {
    const { data, error } = await supabase.from('custom_quests').select('*');
    if (error) {
      console.error('Supabase Quest-Lade-Fehler:', error.message);
    }
    if (data) return data.map(row => ({ dbId: row.id, ...row.quest_data }));
  }
  return fallbackQuests;
}

// Entfernt eventuelle Doppelgänger mit demselben Namen
function removeDuplicateByName(name, currentSocketId) {
  Object.keys(activePlayers).forEach(id => {
    if (id !== currentSocketId && activePlayers[id].name.toLowerCase() === name.toLowerCase()) {
      delete activePlayers[id];
      io.emit('playerDisconnected', id);
    }
  });
}

io.on('connection', (socket) => {
  console.log('Neue Verbindung:', socket.id);

  // Client fordert alle aktiven Spieler an, sobald Phaser fertig geladen hat
  socket.on('requestPlayers', () => {
    socket.emit('currentPlayers', activePlayers);
  });

  // 1. Login oder neue Eule erstellen
  socket.on('loginOrCreate', async (data, callback) => {
    const cleanName = (data.name || '').trim().substring(0, 15);
    const cleanPin = (data.pin || '').trim().substring(0, 8);

    if (!cleanName || !cleanPin) {
      return callback({ success: false, error: 'Bitte Name und Geheimwort eingeben.' });
    }

    let profile = await loadOwlData(cleanName, cleanPin);

    if (!profile) {
      if (!data.isNew) {
        return callback({ success: false, error: 'Eule nicht gefunden! Prüfe Name & Geheimwort.' });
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
        feathers: 15,
        completedQuests: [],
        furniture: []
      };
      await saveOwlData(profile);
    }

    if (!profile.furniture) profile.furniture = [];

    removeDuplicateByName(cleanName, socket.id);

    activePlayers[socket.id] = {
      id: socket.id,
      ...profile,
      zone: 'marktplatz',
      x: 780 + Math.floor(Math.random() * 80 - 40),
      y: 660 + Math.floor(Math.random() * 80 - 40),
      dir: 0,
      inCar: false,
      muted: false
    };

    const customQuests = await loadCustomQuests();
    callback({
      success: true,
      player: activePlayers[socket.id],
      villageProgress,
      customQuests
    });

    socket.emit('currentPlayers', activePlayers);
    socket.broadcast.emit('newPlayer', activePlayers[socket.id]);
  });

  // Automatischer Reconnect, falls der Browser kurz die Verbindung verloren hat
  socket.on('rejoinGame', (playerData) => {
    if (!playerData || !playerData.name) return;
    removeDuplicateByName(playerData.name, socket.id);
    activePlayers[socket.id] = {
      ...playerData,
      id: socket.id
    };
    socket.emit('currentPlayers', activePlayers);
    socket.broadcast.emit('newPlayer', activePlayers[socket.id]);
  });

  // 2. Bewegung, Blickrichtung & Auto-Status synchronisieren
  socket.on('playerMovement', (pos) => {
    if (activePlayers[socket.id]) {
      activePlayers[socket.id].x = pos.x;
      activePlayers[socket.id].y = pos.y;
      activePlayers[socket.id].zone = pos.zone;
      activePlayers[socket.id].dir = pos.dir || 0;
      activePlayers[socket.id].inCar = !!pos.inCar;
      socket.broadcast.emit('playerMoved', {
        id: socket.id,
        name: activePlayers[socket.id].name,
        x: pos.x,
        y: pos.y,
        zone: pos.zone,
        dir: pos.dir || 0,
        inCar: !!pos.inCar
      });
    }
  });

  // 3. Tibia-Chat (Sprechblase + Chat-Log)
  socket.on('chatMessage', (msg) => {
    const p = activePlayers[socket.id];
    if (!p || p.muted) return;
    if (msg && msg.trim().length > 0) {
      const cleanMsg = filterText(msg.trim().substring(0, 90));
      const entry = {
        id: socket.id,
        name: p.name,
        house: p.house,
        zone: p.zone,
        message: cleanMsg,
        time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
      };
      chatHistory.push(entry);
      if (chatHistory.length > 100) chatHistory.shift();
      io.emit('playerChatted', entry);
    }
  });

  // 4. DaF-Quest abgeschlossen -> Belohnung speichern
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

  // 5. Ressourcen für das gemeinsame Clan-Dorf spenden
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
    v.level = 1 + Math.floor((v.wood + v.stone) / 5);

    await saveOwlData(p);
    socket.emit('updateInventory', p);
    io.emit('villageUpdated', villageProgress);
  });

  // 6. Möbel fürs eigene Baumhaus kaufen
  socket.on('buyFurniture', async (item) => {
    const p = activePlayers[socket.id];
    if (!p || p.feathers < item.cost) return;

    p.feathers -= item.cost;
    p.furniture.push({
      type: item.type,
      label: item.label,
      x: 300 + (p.furniture.length * 70) % 360,
      y: 260 + Math.floor((p.furniture.length * 70) / 360) * 70
    });

    await saveOwlData(p);
    socket.emit('updateInventory', p);
  });

  // 7. Eulen-Postsystem (Briefe senden & abrufen)
  socket.on('sendLetter', async (data, callback) => {
    const p = activePlayers[socket.id];
    if (!p) return;
    const letter = {
      sender: p.name,
      recipient: (data.recipient || '').trim(),
      subject: filterText((data.subject || 'Ohne Betreff').trim().substring(0, 40)),
      body: filterText((data.body || '').trim().substring(0, 300))
    };

    if (supabase) {
      const { error } = await supabase.from('letters').insert([letter]);
      if (error) console.error('Supabase Brief-Fehler:', error.message);
    } else {
      fallbackLetters.push({ ...letter, created_at: new Date().toISOString() });
    }
    callback({ success: true });
  });

  socket.on('getMyLetters', async (callback) => {
    const p = activePlayers[socket.id];
    if (!p) return callback([]);
    if (supabase) {
      const { data, error } = await supabase
        .from('letters')
        .select('*')
        .ilike('recipient', p.name)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) console.error('Supabase Posteingang-Fehler:', error.message);
      return callback(data || []);
    }
    const mine = fallbackLetters.filter(l => l.recipient.toLowerCase() === p.name.toLowerCase());
    callback(mine.reverse());
  });

  // 8. Lehrer-Steuerpult
  socket.on('teacherLogin', async (pin, callback) => {
    if (pin !== TEACHER_PIN) {
      return callback({ success: false });
    }
    const quests = await loadCustomQuests();
    callback({
      success: true,
      chatHistory,
      activePlayers: Object.values(activePlayers),
      customQuests: quests
    });
  });

  socket.on('teacherAddQuest', async (data, callback) => {
    if (data.pin !== TEACHER_PIN) return;
    const newQuest = {
      id: 'custom_' + Date.now(),
      npcName: data.npcName || 'Lehrer-Eule',
      zone: data.zone || 'marktplatz',
      x: 520 + Math.floor(Math.random() * 500),
      y: 440 + Math.floor(Math.random() * 300),
      story: data.story,
      options: [
        { text: data.opt1, correct: data.correctIndex === 0 },
        { text: data.opt2, correct: data.correctIndex === 1 },
        { text: data.opt3, correct: data.correctIndex === 2 }
      ],
      rewardWood: 2,
      rewardStone: 2,
      rewardFeathers: 10
    };

    if (supabase) {
      const { error } = await supabase.from('custom_quests').insert([{ quest_data: newQuest }]);
      if (error) console.error('Supabase Quest-Speicher-Fehler:', error.message);
    } else {
      fallbackQuests.push(newQuest);
    }

    const allQuests = await loadCustomQuests();
    io.emit('questsUpdated', allQuests);
    callback({ success: true, customQuests: allQuests });
  });

  socket.on('teacherToggleMute', (data) => {
    if (data.pin !== TEACHER_PIN) return;
    if (activePlayers[data.targetId]) {
      activePlayers[data.targetId].muted = !activePlayers[data.targetId].muted;
    }
  });

  socket.on('disconnect', () => {
    console.log('Verbindung getrennt:', socket.id);
    delete activePlayers[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Eulen-Welt Server läuft auf Port ${PORT}`);
});
