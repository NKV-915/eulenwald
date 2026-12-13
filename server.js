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

// Ein einziges gemeinsames Cabrio für alle Spieler auf dem Marktplatz
const sharedCar = {
  zone: 'marktplatz',
  x: 920,
  y: 660,
  dir: 2,
  driverId: null,
  driverName: null
};

// Gemeinsamer Dorf-Ausbau & Hauspunkte pro Eulen-Clan
const villageProgress = {
  'Schneeeulen': { wood: 0, stone: 0, points: 0, level: 1 },
  'Waldkäuze': { wood: 0, stone: 0, points: 0, level: 1 },
  'Schleiereulen': { wood: 0, stone: 0, points: 0, level: 1 },
  'Uhus': { wood: 0, stone: 0, points: 0, level: 1 }
};

function recalculateVillageLevel(v) {
  if (!v) return;
  v.level = 1 + Math.floor(((v.wood || 0) + (v.stone || 0)) / 5) + Math.floor((v.points || 0) / 15);
}

// Einfacher Wortfilter für den Unterricht
const badWords = ['idiot', 'dumm', 'scheiße', 'arsch', 'blödmann'];
function filterText(text) {
  let clean = text || '';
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
  const cleanProfile = {
    name: profile.name,
    pin: profile.pin,
    house: profile.house,
    featherColor: profile.featherColor,
    scarfColor: profile.scarfColor,
    hatType: profile.hatType,
    wood: profile.wood || 0,
    stone: profile.stone || 0,
    feathers: profile.feathers || 0,
    completedQuests: profile.completedQuests || [],
    exerciseScores: profile.exerciseScores || {},
    furniture: profile.furniture || [],
    roomsBuilt: profile.roomsBuilt || 1
  };
  fallbackDB[key] = cleanProfile;
  if (supabase) {
    const { error } = await supabase.from('owls').upsert({ owl_key: key, profile: cleanProfile });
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
      if (sharedCar.driverId === id) {
        sharedCar.driverId = null;
        sharedCar.driverName = null;
        io.emit('carUpdated', sharedCar);
      }
      delete activePlayers[id];
      io.emit('playerDisconnected', id);
    }
  });
}

io.on('connection', (socket) => {
  console.log('Neue Verbindung:', socket.id);

  socket.on('requestPlayers', () => {
    socket.emit('currentPlayers', activePlayers);
    socket.emit('carUpdated', sharedCar);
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
        house: data.house || 'Waldkäuze',
        featherColor: data.featherColor || 'brown',
        scarfColor: data.scarfColor || 'green',
        hatType: data.hatType || 'none',
        wood: 2,
        stone: 1,
        feathers: 15,
        completedQuests: [],
        exerciseScores: {},
        furniture: [],
        roomsBuilt: 1
      };
      await saveOwlData(profile);
    }

    if (!profile.furniture) profile.furniture = [];
    if (!profile.completedQuests) profile.completedQuests = [];
    if (!profile.exerciseScores) profile.exerciseScores = {};
    if (!profile.roomsBuilt) profile.roomsBuilt = 1;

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
      customQuests,
      sharedCar
    });

    socket.emit('currentPlayers', activePlayers);
    socket.broadcast.emit('newPlayer', activePlayers[socket.id]);
  });

  // Reconnect nach kurzem Verbindungsabbruch
  socket.on('rejoinGame', (playerData) => {
    if (!playerData || !playerData.name) return;
    removeDuplicateByName(playerData.name, socket.id);
    activePlayers[socket.id] = {
      ...playerData,
      id: socket.id,
      inCar: false
    };
    socket.emit('currentPlayers', activePlayers);
    socket.emit('carUpdated', sharedCar);
    socket.broadcast.emit('newPlayer', activePlayers[socket.id]);
  });

  // 2. Gemeinsames Marktplatz-Cabrio (Ein- und Aussteigen)
  socket.on('toggleSharedCar', (callback) => {
    const p = activePlayers[socket.id];
    if (!p) return;

    if (!sharedCar.driverId) {
      if (p.zone !== sharedCar.zone) return;
      const dist = Math.hypot(p.x - sharedCar.x, p.y - sharedCar.y);
      if (dist > 130) {
        if (callback) callback({ success: false, reason: 'Du bist zu weit vom Cabrio entfernt!' });
        return;
      }
      sharedCar.driverId = socket.id;
      sharedCar.driverName = p.name;
      p.inCar = true;
      p.x = sharedCar.x;
      p.y = sharedCar.y;

      io.emit('carUpdated', sharedCar);
      io.emit('playerMoved', {
        id: socket.id,
        name: p.name,
        x: p.x,
        y: p.y,
        zone: p.zone,
        dir: p.dir || 2,
        inCar: true
      });
      if (callback) callback({ success: true, inCar: true, car: sharedCar });
      return;
    }

    if (sharedCar.driverId === socket.id) {
      sharedCar.driverId = null;
      sharedCar.driverName = null;
      sharedCar.x = Math.round(p.x);
      sharedCar.y = Math.round(p.y);
      sharedCar.dir = p.dir || 2;
      p.inCar = false;

      io.emit('carUpdated', sharedCar);
      io.emit('playerMoved', {
        id: socket.id,
        name: p.name,
        x: p.x,
        y: p.y,
        zone: p.zone,
        dir: p.dir || 2,
        inCar: false
      });
      if (callback) callback({ success: true, inCar: false, car: sharedCar });
    } else {
      if (callback) callback({ success: false, reason: `${sharedCar.driverName} fährt gerade mit dem Cabrio!` });
    }
  });

  // 3. Bewegung, Blickrichtung & Auto-Status synchronisieren
  socket.on('playerMovement', (pos) => {
    const p = activePlayers[socket.id];
    if (!p) return;

    if (sharedCar.driverId === socket.id && pos.zone !== 'marktplatz') {
      sharedCar.driverId = null;
      sharedCar.driverName = null;
      p.inCar = false;
      io.emit('carUpdated', sharedCar);
    }

    p.x = pos.x;
    p.y = pos.y;
    p.zone = pos.zone;
    p.dir = pos.dir || 0;
    p.inCar = (sharedCar.driverId === socket.id);

    if (p.inCar) {
      sharedCar.x = pos.x;
      sharedCar.y = pos.y;
      sharedCar.dir = pos.dir || 2;
    }

    socket.broadcast.emit('playerMoved', {
      id: socket.id,
      name: p.name,
      x: p.x,
      y: p.y,
      zone: p.zone,
      dir: p.dir,
      inCar: p.inCar
    });
  });

  // 4. Tibia-Chat (Sprechblase + Chat-Log)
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

  // 5. Kurze Multiple-Choice-NPC-Quest abgeschlossen
  socket.on('completeQuest', async (questData) => {
    const p = activePlayers[socket.id];
    if (!p) return;

    const isFirstTime = !p.completedQuests.includes(questData.questId);
    if (isFirstTime) {
      p.completedQuests.push(questData.questId);
      p.wood += questData.rewardWood || 0;
      p.stone += questData.rewardStone || 0;
      p.feathers += questData.rewardFeathers || 0;

      const v = villageProgress[p.house];
      if (v) {
        v.points = (v.points || 0) + 2;
        recalculateVillageLevel(v);
        io.emit('villageUpdated', villageProgress);
      }

      await saveOwlData(p);
      socket.emit('updateInventory', p);
    }
  });

  // 6. Große HTML-Übung (iFrame) abgeschlossen -> Punkte fürs Haus/Dorf!
  socket.on('completeExercise', async (data, callback) => {
    const p = activePlayers[socket.id];
    if (!p) return;

    const exId = String(data.exerciseId || 'default_exercise');
    const totalCount = Math.max(1, parseInt(data.totalCount, 10) || 20);
    const score = Math.max(0, Math.min(totalCount, parseInt(data.correctCount, 10) || 0));

    if (!p.exerciseScores) p.exerciseScores = {};
    const previousBest = p.exerciseScores[exId] || 0;
    const gainedPoints = Math.max(0, score - previousBest);

    if (gainedPoints > 0) {
      p.exerciseScores[exId] = score;
      p.feathers += gainedPoints * 2;
      p.wood += Math.floor(gainedPoints / 4);
      p.stone += Math.floor(gainedPoints / 5);

      const v = villageProgress[p.house];
      if (v) {
        v.points = (v.points || 0) + gainedPoints;
        recalculateVillageLevel(v);
      }

      await saveOwlData(p);
      socket.emit('updateInventory', p);
      io.emit('villageUpdated', villageProgress);

      io.emit('playerChatted', {
        id: 'system',
        name: '🏆 Dorf-Chronik',
        message: `${p.name} hat +${gainedPoints} Punkte für die ${p.house} geholt! (${score}/${totalCount} richtig)`
      });
    }

    if (callback) {
      callback({
        gainedPoints,
        bestScore: p.exerciseScores[exId] || previousBest,
        housePoints: villageProgress[p.house] ? villageProgress[p.house].points : 0
      });
    }
  });

  // 7. Ressourcen für das gemeinsame Clan-Dorf spenden
  socket.on('contributeVillage', async (data) => {
    const p = activePlayers[socket.id];
    if (!p) return;
    const v = villageProgress[p.house];
    if (!v) return;

    if (data.type === 'wood' && p.wood > 0) {
      p.wood -= 1;
      v.wood += 1;
      v.points = (v.points || 0) + 1;
    } else if (data.type === 'stone' && p.stone > 0) {
      p.stone -= 1;
      v.stone += 1;
      v.points = (v.points || 0) + 1;
    } else {
      return;
    }

    recalculateVillageLevel(v);
    await saveOwlData(p);
    socket.emit('updateInventory', p);
    io.emit('villageUpdated', villageProgress);
  });

  // 8. Möbel fürs eigene Baumhaus kaufen
  socket.on('buyFurniture', async (item) => {
    const p = activePlayers[socket.id];
    if (!p || p.feathers < item.cost) return;

    p.feathers -= item.cost;
    p.furniture.push({
      type: item.type,
      label: item.label,
      x: 560 + (p.furniture.length * 75) % 440,
      y: 620 + Math.floor((p.furniture.length * 75) / 440) * 80,
      rot: 0
    });

    await saveOwlData(p);
    socket.emit('updateInventory', p);
  });

  // 8b. Möbel-Position & Drehung (rot: 0..3) im Baumhaus speichern
  socket.on('moveFurniture', async (data) => {
    const p = activePlayers[socket.id];
    if (!p || !p.furniture) return;
    const index = parseInt(data.index, 10);
    if (p.furniture[index]) {
      if (typeof data.x === 'number') {
        p.furniture[index].x = Math.max(120, Math.min(1480, Math.round(data.x)));
      }
      if (typeof data.y === 'number') {
        p.furniture[index].y = Math.max(120, Math.min(1100, Math.round(data.y)));
      }
      if (typeof data.rot === 'number') {
        p.furniture[index].rot = ((Math.round(data.rot) % 4) + 4) % 4;
      }
      await saveOwlData(p);
      socket.emit('updateInventory', p);
    }
  });

  // 8c. Neues Zimmer (Wände & Boden) im eigenen Baumhaus anbauen
  socket.on('buildRoom', async (callback) => {
    const p = activePlayers[socket.id];
    if (!p) return;

    if (!p.roomsBuilt) p.roomsBuilt = 1;
    if (p.roomsBuilt >= 4) {
      if (callback) callback({ success: false, error: 'Dein Baumhaus hat bereits alle 4 Zimmer ausgebaut!' });
      return;
    }

    const costFeathers = p.roomsBuilt * 15;
    const costWood = p.roomsBuilt * 5;

    if (p.feathers < costFeathers || p.wood < costWood) {
      if (callback) {
        callback({
          success: false,
          error: `Du brauchst ${costFeathers} Goldfedern und ${costWood} Holz für das nächste Zimmer!`
        });
      }
      return;
    }

    p.feathers -= costFeathers;
    p.wood -= costWood;
    p.roomsBuilt += 1;

    await saveOwlData(p);
    socket.emit('updateInventory', p);
    io.emit('playerChatted', {
      id: 'system',
      name: '🔨 Baumhaus-Ausbau',
      message: `${p.name} hat ein neues Zimmer angebaut (jetzt ${p.roomsBuilt} Zimmer)!`
    });

    if (callback) callback({ success: true, roomsBuilt: p.roomsBuilt });
  });

  // 9. Eulen-Postsystem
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
    if (callback) callback({ success: true });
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

  // 10. Lehrer-Steuerpult
  socket.on('teacherLogin', async (pin, callback) => {
    if (pin !== TEACHER_PIN) {
      return callback({ success: false });
    }
    const quests = await loadCustomQuests();
    callback({
      success: true,
      chatHistory,
      activePlayers: Object.values(activePlayers),
      customQuests: quests,
      villageProgress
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
    if (callback) callback({ success: true, customQuests: allQuests });
  });

  socket.on('teacherToggleMute', (data) => {
    if (data.pin !== TEACHER_PIN) return;
    if (activePlayers[data.targetId]) {
      activePlayers[data.targetId].muted = !activePlayers[data.targetId].muted;
    }
  });

  socket.on('disconnect', () => {
    console.log('Verbindung getrennt:', socket.id);
    if (sharedCar.driverId === socket.id) {
      sharedCar.driverId = null;
      sharedCar.driverName = null;
      io.emit('carUpdated', sharedCar);
    }
    delete activePlayers[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Eulen-Welt Server läuft auf Port ${PORT}`);
});
