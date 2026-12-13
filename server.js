<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Eulenwald – 16-Bit DaF/DaZ RPG</title>
  <script src="https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js"></script>
  <script src="/socket.io/socket.io.js"></script>
  <style>
    * { box-sizing: border-box; font-family: 'Courier New', Courier, monospace; }
    body {
      margin: 0; background: #141a1f; color: #f5f6fa;
      display: flex; justify-content: center; align-items: center; height: 100vh; overflow: hidden;
    }

    #login-modal {
      background: #f3e5ab; color: #2c1e16; padding: 24px; border-radius: 12px; width: 490px;
      border: 6px solid #5c3a21; box-shadow: 0 20px 50px rgba(0,0,0,0.85);
      max-height: 95vh; overflow-y: auto;
    }
    h1 { margin: 0 0 12px 0; text-align: center; color: #4a2c18; font-size: 24px; text-shadow: 1px 1px 0 #fff; }
    .tabs { display: flex; gap: 8px; margin-bottom: 15px; }
    .tab-btn {
      flex: 1; padding: 9px; background: #d2b48c; border: 3px solid #6f4e37;
      font-weight: bold; cursor: pointer; color: #2c1e16; border-radius: 6px;
    }
    .tab-btn.active { background: #6f4e37; color: #fff; }
    .field { margin-bottom: 12px; }
    label { display: block; font-weight: bold; font-size: 13px; margin-bottom: 4px; }
    input[type="text"], input[type="password"], select, textarea {
      width: 100%; padding: 8px; border: 2px solid #8b5a2b; border-radius: 6px;
      background: #fffdf5; font-size: 13px; font-weight: bold; color: #2c1e16;
    }
    .row { display: flex; gap: 10px; }
    .row > div { flex: 1; }
    .action-btn {
      width: 100%; padding: 12px; background: #2e7d32; color: #fff; border: 3px solid #1b5e20;
      border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 8px;
      box-shadow: 0 4px 0 #1b5e20;
    }
    .action-btn:hover { background: #388e3c; }

    #game-wrapper {
      display: none; position: relative; width: 1024px; height: 672px;
      border: 6px solid #5c3a21; border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,0.9);
      overflow: hidden; background: #2d4c2b;
    }

    #top-bar {
      position: absolute; top: 10px; left: 10px; right: 10px;
      display: flex; justify-content: space-between; pointer-events: none; z-index: 20; gap: 8px;
    }
    .hud-panel {
      background: linear-gradient(180deg, #4a3222 0%, #2c1e16 100%);
      border: 3px solid #c89d66; color: #f3e5ab;
      padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: bold;
      pointer-events: auto; box-shadow: 0 4px 10px rgba(0,0,0,0.5);
    }
    .travel-btns button {
      background: #6f4e37; color: #fff8e7; border: 1px solid #d4a373; padding: 4px 8px;
      border-radius: 4px; cursor: pointer; font-size: 11px; margin-left: 3px; font-weight: bold;
    }
    .travel-btns button:hover { background: #8b5a2b; border-color: #f1c40f; }

    #chat-box {
      position: absolute; bottom: 12px; left: 12px; width: 360px;
      background: rgba(243, 229, 171, 0.94); border: 4px solid #5c3a21;
      border-radius: 8px; padding: 8px; color: #2c1e16; z-index: 20;
      box-shadow: 0 6px 15px rgba(0,0,0,0.6);
    }
    #chat-log {
      height: 110px; overflow-y: auto; font-size: 12px; line-height: 1.4; margin-bottom: 6px;
    }
    #chat-input {
      width: 100%; padding: 6px 8px; border: 2px solid #5c3a21; border-radius: 4px;
      background: #fffdf5; font-size: 13px; color: #000;
    }

    #inventory-bar {
      position: absolute; bottom: 12px; right: 12px;
      background: linear-gradient(180deg, #4a3222 0%, #2c1e16 100%);
      border: 4px solid #c89d66; border-radius: 8px; padding: 8px 10px;
      color: #f3e5ab; font-size: 12px; display: flex; gap: 7px; align-items: center;
      z-index: 20; box-shadow: 0 6px 15px rgba(0,0,0,0.6);
    }
    .inv-slot {
      background: #1e130c; border: 2px solid #8b5a2b; padding: 4px 7px; border-radius: 5px;
    }
    .ui-btn {
      background: #d35400; color: #fff; border: 2px solid #f39c12; padding: 6px 8px;
      border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 11px;
    }
    .ui-btn:hover { background: #e67e22; }
    .build-btn { background: #27ae60; border-color: #2ecc71; }
    .build-btn:hover { background: #2ecc71; }
    .mail-btn { background: #2980b9; border-color: #3498db; }
    .shop-btn { background: #8e44ad; border-color: #9b59b6; }
    .teacher-btn { background: #34495e; border-color: #95a5a6; }

    .modal-box {
      display: none; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 530px; max-height: 560px; overflow-y: auto;
      background: #f3e5ab; color: #2c1e16; border: 6px solid #5c3a21;
      border-radius: 12px; padding: 20px; z-index: 100; box-shadow: 0 15px 40px rgba(0,0,0,0.9);
    }
    .quest-option {
      display: block; width: 100%; text-align: left; padding: 10px; margin: 6px 0;
      background: #fffdf5; border: 2px solid #8b5a2b; border-radius: 6px;
      cursor: pointer; font-weight: bold; font-size: 13px;
    }
    .quest-option:hover { background: #ffeaa7; }
    .letter-card {
      background: #fffdf5; border: 2px solid #c89d66; padding: 8px; border-radius: 6px; margin-bottom: 8px;
    }
  </style>
</head>
<body>

  <!-- LOGIN & EULEN-EDITOR -->
  <div id="login-modal">
    <h1>🦉 Eulenwald – 16-Bit DaF RPG</h1>
    <div class="tabs">
      <button class="tab-btn active" id="tab-new" onclick="switchMode(true)">Neue Eule erstellen</button>
      <button class="tab-btn" id="tab-login" onclick="switchMode(false)">Weiterfliegen (Login)</button>
    </div>

    <div class="row">
      <div class="field">
        <label>Eulen-Name:</label>
        <input type="text" id="owl-name" placeholder="z.B. Fips" maxlength="15">
      </div>
      <div class="field">
        <label>Geheimwort (PIN):</label>
        <input type="password" id="owl-pin" placeholder="z.B. 1234" maxlength="8">
      </div>
    </div>

    <div id="new-owl-options">
      <div class="row">
        <div class="field">
          <label>Gefiederfarbe:</label>
          <select id="feather-color">
            <option value="brown">Waldbraun</option>
            <option value="white">Schneeweiß</option>
            <option value="grey">Steingrau</option>
            <option value="red">Rostrot</option>
            <option value="gold">Goldgelb</option>
          </select>
        </div>
        <div class="field">
          <label>Kopfbedeckung:</label>
          <select id="hat-type">
            <option value="none">Keine</option>
            <option value="wizard">Zauberer-Spitzhut</option>
            <option value="beanie">Rote Wollmütze</option>
            <option value="crown">Blätterkranz</option>
          </select>
        </div>
      </div>

      <hr style="border: 1px solid #c89d66; margin: 10px 0;">
      <label style="color: #5c3a21;">Frage des Ältesten (bestimmt dein Dorf):</label>
      <div class="field">
        <select id="house-question">
          <option value="Schneeeulen">Ich lese gern Bücher und löse knifflige Rätsel.</option>
          <option value="Waldkäuze">Ich liebe die Natur, Bäume und das Bauen mit Holz.</option>
          <option value="Schleiereulen">Ich beobachte gern die Sterne und schreibe Geschichten.</option>
          <option value="Uhus">Ich arbeite gern im Team und schmiede neue Pläne.</option>
        </select>
      </div>
    </div>

    <button class="action-btn" onclick="enterWorld()">Ins Spiel fliegen!</button>
  </div>

  <!-- SPIELFELD -->
  <div id="game-wrapper">
    <div id="top-bar">
      <div class="hud-panel">
        🦉 <span id="hud-name">-</span> |
        <span id="hud-house" style="color:#f1c40f;">-</span> |
        🏆 Punkte: <span id="hud-vpoints">0</span> |
        Stufe: <span id="hud-vlevel">1</span>
      </div>
      <div class="hud-panel travel-btns">
        Reisen:
        <button onclick="changeZone('marktplatz')">Marktplatz</button>
        <button onclick="changeZone('baumhaus')">🏠 Baumhaus</button>
        <button onclick="changeZone('Schneeeulen')">Schneeeulen</button>
        <button onclick="changeZone('Waldkäuze')">Waldkäuze</button>
        <button onclick="changeZone('Schleiereulen')">Schleiereulen</button>
        <button onclick="changeZone('Uhus')">Uhus</button>
      </div>
    </div>

    <!-- TIBIA CHAT -->
    <div id="chat-box">
      <div id="chat-log">
        <div><strong>System:</strong> Steuere mit WASD/Pfeilen. Drücke <strong>LEERTASTE</strong> beim Cabrio, klicke auf <strong>📜 Grammatik-Meister Uhu</strong> für Dorfpunkte oder richte dein <strong>🏠 Baumhaus</strong> ein!</div>
      </div>
      <input type="text" id="chat-input" placeholder="Schreibe auf Deutsch (Enter zum Senden)..." maxlength="90">
    </div>

    <!-- INVENTAR & AKTIONEN -->
    <div id="inventory-bar">
      <div class="inv-slot">🪵 <strong id="inv-wood">0</strong></div>
      <div class="inv-slot">🪨 <strong id="inv-stone">0</strong></div>
      <div class="inv-slot">🪶 <strong id="inv-feathers">0</strong></div>
      <button class="ui-btn" onclick="donateToVillage()" title="Spende 1 Holz oder Stein für dein Clan-Dorf">+1 Dorf</button>
      <button class="ui-btn shop-btn" onclick="openShop()">🛋️ Möbel</button>
      <button class="ui-btn build-btn" onclick="buildTreehouseRoom()" title="Neues Zimmer im Baumhaus anbauen">🔨 Zimmer</button>
      <button class="ui-btn mail-btn" onclick="openMail()">✉️ Post</button>
      <button class="ui-btn teacher-btn" onclick="openTeacher()">🎓 Lehrer</button>
    </div>

    <!-- 1. NPC QUEST MODAL -->
    <div id="quest-modal" class="modal-box">
      <h2 id="quest-npc-name" style="margin-top:0; color:#5c3a21;">Professor Uhu</h2>
      <p id="quest-story" style="font-size:14px; line-height:1.45;"></p>
      <div id="quest-options"></div>
      <p id="quest-feedback" style="font-weight:bold; margin-top:10px;"></p>
      <button onclick="closeModals()" style="margin-top:8px; padding:6px 12px; cursor:pointer;">Schließen</button>
    </div>

    <!-- 2. MÖBEL-LADEN -->
    <div id="shop-modal" class="modal-box">
      <h2 style="margin-top:0; color:#5c3a21;">🛋️ Baumhaus-Einrichtung</h2>
      <p style="font-size:13px;">Kaufe Möbel mit Goldfedern (🪶). Im <strong>„🏠 Baumhaus“</strong> kannst du sie per Maus verschieben und mit <strong>Rechtsklick</strong> oder <strong>Taste R</strong> drehen!</p>
      <div class="row">
        <div>
          <button class="quest-option" onclick="buyItem('fireplace', 'Gemütlicher Kamin', 15)">🔥 Kamin (15 🪶)</button>
          <button class="quest-option" onclick="buyItem('bookshelf', 'Bücherregal', 10)">📚 Bücherregal (10 🪶)</button>
          <button class="quest-option" onclick="buyItem('plant', 'Zimmerpflanze', 5)">🪴 Zimmerpflanze (5 🪶)</button>
          <button class="quest-option" onclick="buyItem('carpet', 'Roter Teppich', 8)">🟥 Kuschelteppich (8 🪶)</button>
          <button class="quest-option" onclick="buyItem('bed', 'Holzbett', 14)">🛏️ Holzbett (14 🪶)</button>
        </div>
        <div>
          <button class="quest-option" onclick="buyItem('table', 'Kerzentisch', 9)">🕯️ Kerzentisch (9 🪶)</button>
          <button class="quest-option" onclick="buyItem('sofa', 'Grünes Sofa', 12)">🛋️ Grünes Sofa (12 🪶)</button>
          <button class="quest-option" onclick="buyItem('chair', 'Holzstuhl', 4)">🪑 Holzstuhl (4 🪶)</button>
          <button class="quest-option" onclick="buyItem('clock', 'Standuhr', 11)">🕰️ Standuhr (11 🪶)</button>
        </div>
      </div>
      <button onclick="closeModals()" style="margin-top:10px; padding:6px 12px; cursor:pointer;">Schließen</button>
    </div>

    <!-- 3. EULEN-POSTSYSTEM -->
    <div id="mail-modal" class="modal-box">
      <h2 style="margin-top:0; color:#5c3a21;">✉️ Eulen-Postamt</h2>
      <div class="tabs">
        <button class="tab-btn active" id="mail-tab-in" onclick="showMailTab('in')">Posteingang</button>
        <button class="tab-btn" id="mail-tab-out" onclick="showMailTab('out')">Brief schreiben</button>
      </div>
      <div id="mail-inbox"></div>
      <div id="mail-compose" style="display:none;">
        <div class="field"><label>An welche Eule? (Exakter Name):</label><input type="text" id="mail-to" placeholder="z.B. Luna"></div>
        <div class="field"><label>Betreff:</label><input type="text" id="mail-subject" placeholder="z.B. Einladung in mein Baumhaus"></div>
        <div class="field"><label>Nachricht auf Deutsch:</label><textarea id="mail-body" rows="4" placeholder="Liebe/r ..., ich lade dich ein! Viele Grüße, ..."></textarea></div>
        <button class="action-btn" onclick="sendOwlLetter()">Eule losschicken 🦉✉️</button>
      </div>
      <button onclick="closeModals()" style="margin-top:10px; padding:6px 12px; cursor:pointer;">Schließen</button>
    </div>

    <!-- 4. LEHRER-DASHBOARD -->
    <div id="teacher-modal" class="modal-box">
      <h2 style="margin-top:0; color:#5c3a21;">🎓 Lehrer-Steuerpult</h2>
      <div id="teacher-login-view">
        <label>Lehrer-Passwort eingeben:</label>
        <input type="password" id="teacher-pin-input" placeholder="Standard: lehrer2026">
        <button class="action-btn" onclick="verifyTeacher()">Anmelden</button>
      </div>
      <div id="teacher-panel-view" style="display:none;">
        <h3 style="margin-bottom:6px;">Hauspunkte-Stand</h3>
        <div id="teacher-houses-list" style="font-size:12px; background:#fffdf5; padding:8px; border-radius:6px; margin-bottom:10px;"></div>

        <h3 style="margin-bottom:6px;">Neue DaF-Quest erstellen</h3>
        <div class="row">
          <div class="field"><label>NPC-Name:</label><input type="text" id="tq-npc" value="Professor Uhu"></div>
          <div class="field">
            <label>Ort:</label>
            <select id="tq-zone">
              <option value="marktplatz">Marktplatz</option>
              <option value="Schneeeulen">Schneeeulen</option>
              <option value="Waldkäuze">Waldkäuze</option>
              <option value="Schleiereulen">Schleiereulen</option>
              <option value="Uhus">Uhus</option>
            </select>
          </div>
        </div>
        <div class="field"><label>Aufgabentext:</label><textarea id="tq-story" rows="2" placeholder="z.B. Ergänze das Verb: Morgen ___ ich nach Wien."></textarea></div>
        <div class="row">
          <div class="field"><label>Antwort 1:</label><input type="text" id="tq-opt1" placeholder="fahre"></div>
          <div class="field"><label>Antwort 2:</label><input type="text" id="tq-opt2" placeholder="fährst"></div>
          <div class="field"><label>Antwort 3:</label><input type="text" id="tq-opt3" placeholder="fahren"></div>
        </div>
        <div class="field">
          <label>Richtige Antwort:</label>
          <select id="tq-correct">
            <option value="0">Antwort 1</option>
            <option value="1">Antwort 2</option>
            <option value="2">Antwort 3</option>
          </select>
        </div>
        <button class="action-btn" onclick="createTeacherQuest()">Quest sofort ins Spiel stellen</button>

        <hr style="margin:15px 0;">
        <h3 style="margin-bottom:6px;">Aktive Schülerinnen</h3>
        <div id="teacher-players-list" style="font-size:12px;"></div>
        <h3 style="margin-bottom:6px;">Letzte Chat-Nachrichten</h3>
        <div id="teacher-chat-list" style="max-height:120px; overflow-y:auto; background:#fff; padding:6px; font-size:11px;"></div>
      </div>
      <button onclick="closeModals()" style="margin-top:10px; padding:6px 12px; cursor:pointer;">Schließen</button>
    </div>

    <!-- 5. INTERAKTIVES ÜBUNGS-MODAL (IFRAME FÜR GROSSE DAF-AUFGABEN) -->
    <div id="exercise-modal" class="modal-box" style="width: 880px; max-width: 96%; height: 615px; max-height: 94%; padding: 12px; overflow: hidden; flex-direction: column;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:8px;">
        <strong id="exercise-modal-title" style="font-size:14px; color:#5c3a21;">🦉 Grammatik-Aufgabe</strong>
        <span id="exercise-reward-banner" style="font-size:12px; font-weight:bold; color:#27ae60;">Jede richtige Antwort = +1 Punkt für dein Dorf!</span>
        <button onclick="closeExerciseModal()" style="background:#c0392b; color:#fff; border:none; padding:5px 10px; border-radius:6px; cursor:pointer; font-weight:bold;">✖ Schließen</button>
      </div>
      <iframe id="exercise-iframe" src="" style="flex:1; width:100%; border:3px solid #8b5a2b; border-radius:8px; background:#f8fafc;"></iframe>
    </div>
  </div>

  <script>
    const socket = io();
    let isNewMode = true;
    let myPlayer = null;
    let villageData = {};
    let phaserGame = null;
    let currentScene = null;
    let verifiedTeacherPin = '';
    let knownPlayersBuffer = {};
    let sharedCarState = { zone: 'marktplatz', x: 920, y: 660, dir: 2, driverId: null, driverName: null };

    socket.on('connect', () => {
      if (myPlayer) {
        myPlayer.id = socket.id;
        myPlayer.inCar = false;
        socket.emit('rejoinGame', myPlayer);
      }
    });

    socket.on('carUpdated', (car) => {
      sharedCarState = { ...car };
      if (myPlayer) {
        myPlayer.inCar = (sharedCarState.driverId === socket.id);
      }
      if (currentScene && currentScene.syncSharedCarVisuals) {
        currentScene.syncSharedCarVisuals();
      }
    });

    socket.on('currentPlayers', (players) => {
      knownPlayersBuffer = { ...players };
      if (currentScene && currentScene.syncAllPlayers) {
        currentScene.syncAllPlayers(knownPlayersBuffer);
      }
    });

    socket.on('newPlayer', (p) => {
      knownPlayersBuffer[p.id] = p;
      if (currentScene && currentScene.addOtherOwl) {
        currentScene.addOtherOwl(p);
      }
    });

    socket.on('playerMoved', (data) => {
      if (!knownPlayersBuffer[data.id]) {
        knownPlayersBuffer[data.id] = {
          id: data.id,
          name: data.name || 'Eule',
          x: data.x,
          y: data.y,
          zone: data.zone || 'marktplatz',
          dir: data.dir || 0,
          inCar: !!data.inCar,
          featherColor: 'brown',
          scarfColor: 'green',
          hatType: 'none'
        };
      } else {
        knownPlayersBuffer[data.id].x = data.x;
        knownPlayersBuffer[data.id].y = data.y;
        knownPlayersBuffer[data.id].zone = data.zone;
        knownPlayersBuffer[data.id].dir = data.dir || 0;
        knownPlayersBuffer[data.id].inCar = !!data.inCar;
        if (data.name) knownPlayersBuffer[data.id].name = data.name;
      }
      if (currentScene && currentScene.handleRemoteMove) {
        currentScene.handleRemoteMove(data);
      }
    });

    socket.on('playerDisconnected', (id) => {
      delete knownPlayersBuffer[id];
      if (currentScene && currentScene.otherPlayers && currentScene.otherPlayers[id]) {
        currentScene.otherPlayers[id].destroy();
        delete currentScene.otherPlayers[id];
      }
    });

    function isAnyModalOpen() {
      let open = false;
      document.querySelectorAll('.modal-box').forEach(m => {
        if (m.style.display && m.style.display !== 'none') open = true;
      });
      return open;
    }

    function isModalOrInputActive() {
      if (!document.hasFocus()) return true;
      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'iframe') return true;
      if (isAnyModalOpen()) return true;
      return false;
    }

    function hardStopMovement() {
      if (!currentScene) return;
      if (currentScene.input && currentScene.input.keyboard) {
        currentScene.input.keyboard.resetKeys();
      }
      if (currentScene.myOwl && currentScene.myOwl.body) {
        currentScene.myOwl.body.setVelocity(0, 0);
      }
    }

    function syncKeyboardFocus() {
      if (!currentScene || !currentScene.input || !currentScene.input.keyboard) return;
      currentScene.input.keyboard.disableGlobalCapture();
      const blocked = isModalOrInputActive();
      currentScene.input.keyboard.enabled = !blocked;
      if (blocked) {
        hardStopMovement();
      }
    }
    document.addEventListener('focusin', syncKeyboardFocus);
    document.addEventListener('focusout', () => setTimeout(syncKeyboardFocus, 10));
    window.addEventListener('blur', () => {
      hardStopMovement();
      syncKeyboardFocus();
    });
    window.addEventListener('focus', () => {
      hardStopMovement();
      syncKeyboardFocus();
    });
    document.addEventListener('visibilitychange', () => {
      hardStopMovement();
      syncKeyboardFocus();
    });

    const BASE_QUESTS = [
      {
        id: 'q_artikel_1',
        npcName: 'Bäckerin Schleiereule',
        zone: 'marktplatz',
        x: 560, y: 490,
        story: '„Hallo! Ich backe Brot am Marktstand. Welcher Artikel ist richtig? Ich brauche noch ___ frische Milch!“',
        options: [
          { text: 'der frische Milch', correct: false },
          { text: 'die frische Milch', correct: true },
          { text: 'das frische Milch', correct: false }
        ],
        rewardWood: 2, rewardStone: 1, rewardFeathers: 5
      },
      {
        id: 'q_verb_1',
        npcName: 'Baumeister Waldkauz',
        zone: 'marktplatz',
        x: 980, y: 520,
        story: '„Wir bauen ein neues Baumhaus! Hilf mir mit dem Perfekt: Gestern ___ wir viele Bretter gesägt.“',
        options: [
          { text: 'haben', correct: true },
          { text: 'sind', correct: false },
          { text: 'hat', correct: false }
        ],
        rewardWood: 3, rewardStone: 0, rewardFeathers: 5
      },
      {
        id: 'q_praep_1',
        npcName: 'Bibliothekarin Schneeeule',
        zone: 'Schneeeulen',
        x: 780, y: 500,
        story: '„Wo liegt das alte Zauberbuch? Es liegt ___ dem Tisch.“',
        options: [
          { text: 'auf', correct: true },
          { text: 'in', correct: false },
          { text: 'aus', correct: false }
        ],
        rewardWood: 1, rewardStone: 3, rewardFeathers: 8
      }
    ];
    let allQuests = [...BASE_QUESTS];

    const EXERCISE_NPCS = [
      {
        id: 'ex_irgendein_stadt_land',
        npcName: 'Grammatik-Meister Uhu (Stadt & Land)',
        zone: 'marktplatz',
        x: 660,
        y: 740,
        url: 'exercises/irgendein.html'
      }
    ];

    function switchMode(newMode) {
      isNewMode = newMode;
      document.getElementById('tab-new').classList.toggle('active', newMode);
      document.getElementById('tab-login').classList.toggle('active', !newMode);
      document.getElementById('new-owl-options').style.display = newMode ? 'block' : 'none';
    }

    function enterWorld() {
      const name = document.getElementById('owl-name').value;
      const pin = document.getElementById('owl-pin').value;
      const house = document.getElementById('house-question').value;
      const houseColors = {
        'Schneeeulen': 'blue',
        'Waldkäuze': 'green',
        'Schleiereulen': 'purple',
        'Uhus': 'orange'
      };

      socket.emit('loginOrCreate', {
        isNew: isNewMode,
        name, pin, house,
        featherColor: document.getElementById('feather-color').value,
        scarfColor: houseColors[house],
        hatType: document.getElementById('hat-type').value
      }, (res) => {
        if (!res.success) { alert(res.error); return; }
        myPlayer = res.player;
        myPlayer.zone = myPlayer.zone || 'marktplatz';
        myPlayer.x = 780;
        myPlayer.y = 660;
        myPlayer.dir = 0;
        myPlayer.inCar = false;
        myPlayer.roomsBuilt = myPlayer.roomsBuilt || 1;
        villageData = res.villageProgress || {};
        if (res.sharedCar) sharedCarState = { ...res.sharedCar };
        if (res.customQuests) allQuests = [...BASE_QUESTS, ...res.customQuests];
        document.getElementById('login-modal').style.display = 'none';
        document.getElementById('game-wrapper').style.display = 'block';
        updateHUD();
        startPhaser();
      });
    }

    function updateHUD() {
      if (!myPlayer) return;
      document.getElementById('hud-name').innerText = myPlayer.name;
      document.getElementById('hud-house').innerText = myPlayer.house;
      document.getElementById('inv-wood').innerText = myPlayer.wood;
      document.getElementById('inv-stone').innerText = myPlayer.stone;
      document.getElementById('inv-feathers').innerText = myPlayer.feathers;
      if (villageData[myPlayer.house]) {
        document.getElementById('hud-vlevel').innerText = villageData[myPlayer.house].level || 1;
        document.getElementById('hud-vpoints').innerText = villageData[myPlayer.house].points || 0;
      }
    }

    function closeModals() {
      document.getElementById('exercise-iframe').src = '';
      document.querySelectorAll('.modal-box').forEach(m => m.style.display = 'none');
      if (document.activeElement) document.activeElement.blur();
      hardStopMovement();
      syncKeyboardFocus();
    }

    function closeExerciseModal() {
      closeModals();
    }

    function openExercise(exNpc) {
      closeModals();
      const modal = document.getElementById('exercise-modal');
      document.getElementById('exercise-modal-title').innerText = '🦉 ' + exNpc.npcName;
      const banner = document.getElementById('exercise-reward-banner');
      banner.style.color = '#27ae60';
      banner.innerText = `Jede richtige Antwort bringt Punkte für ${myPlayer.house}!`;
      document.getElementById('exercise-iframe').src = exNpc.url;
      modal.style.display = 'flex';
      syncKeyboardFocus();
    }

    window.addEventListener('message', (event) => {
      if (!event.data || event.data.type !== 'DAF_EXERCISE_COMPLETED') return;
      socket.emit('completeExercise', event.data, (res) => {
        if (!res) return;
        const banner = document.getElementById('exercise-reward-banner');
        if (res.gainedPoints > 0) {
          banner.style.color = '#27ae60';
          banner.innerText = `🎉 +${res.gainedPoints} neue Dorf-Punkte & +${res.gainedPoints * 2} Goldfedern für dich!`;
        } else {
          banner.style.color = '#d35400';
          banner.innerText = `Dein Rekord liegt bei ${res.bestScore}/20. Verbessere ihn für weitere Punkte!`;
        }
      });
    });

    function donateToVillage() {
      hardStopMovement();
      if (myPlayer.wood > 0) {
        socket.emit('contributeVillage', { type: 'wood' });
      } else if (myPlayer.stone > 0) {
        socket.emit('contributeVillage', { type: 'stone' });
      } else {
        alert('Du hast weder Holz noch Stein! Löse zuerst eine Aufgabe bei einer NPC-Eule.');
        hardStopMovement();
      }
    }

    function buildTreehouseRoom() {
      if (!myPlayer) return;
      hardStopMovement();
      const currentRooms = myPlayer.roomsBuilt || 1;
      if (currentRooms >= 4) {
        alert('Dein Baumhaus ist bereits maximal ausgebaut (4 Zimmer)!');
        hardStopMovement();
        return;
      }
      const costF = currentRooms * 15;
      const costW = currentRooms * 5;

      if (confirm(`Möchtest du ein neues Zimmer (Wände & Boden) an dein Baumhaus anbauen?\n\nKosten: ${costF} Goldfedern (🪶) & ${costW} Holz (🪵)\n(Aktuell: ${currentRooms} Zimmer)`)) {
        socket.emit('buildRoom', (res) => {
          hardStopMovement();
          if (!res) return;
          if (!res.success) {
            alert(res.error);
          } else {
            myPlayer.roomsBuilt = res.roomsBuilt;
            alert(`Super! Dein Baumhaus hat jetzt ${res.roomsBuilt} Zimmer!`);
            if (!myPlayer.zone.startsWith('baumhaus_')) {
              changeZone('baumhaus');
            } else if (currentScene) {
              currentScene.buildWorldMap();
            }
          }
          hardStopMovement();
        });
      }
      hardStopMovement();
    }

    function changeZone(newZone) {
      if (!myPlayer || !currentScene) return;
      hardStopMovement();
      myPlayer.zone = (newZone === 'baumhaus') ? ('baumhaus_' + myPlayer.name) : newZone;
      myPlayer.x = (newZone === 'baumhaus') ? 650 : 780;
      myPlayer.y = (newZone === 'baumhaus') ? 600 : 660;
      if (currentScene.myOwl) {
        currentScene.myOwl.setPosition(myPlayer.x, myPlayer.y);
      }
      socket.emit('playerMovement', { x: myPlayer.x, y: myPlayer.y, zone: myPlayer.zone, dir: myPlayer.dir || 0 });
      currentScene.buildWorldMap();
      currentScene.syncAllPlayers(knownPlayersBuffer);
    }

    function openQuest(quest) {
      closeModals();
      document.getElementById('quest-modal').style.display = 'block';
      document.getElementById('quest-npc-name').innerText = '🦉 ' + quest.npcName;
      document.getElementById('quest-story').innerText = quest.story;
      document.getElementById('quest-feedback').innerText = '';
      syncKeyboardFocus();
      const optDiv = document.getElementById('quest-options');
      optDiv.innerHTML = '';

      quest.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quest-option';
        btn.innerText = opt.text;
        btn.onclick = () => {
          if (opt.correct) {
            document.getElementById('quest-feedback').style.color = '#27ae60';
            document.getElementById('quest-feedback').innerText =
              `Richtig! Belohnung beim ersten Lösen: +${quest.rewardWood} Holz, +${quest.rewardStone} Stein, +${quest.rewardFeathers} Goldfedern & +2 Hauspunkte!`;
            socket.emit('completeQuest', {
              questId: quest.id,
              rewardWood: quest.rewardWood,
              rewardStone: quest.rewardStone,
              rewardFeathers: quest.rewardFeathers
            });
          } else {
            document.getElementById('quest-feedback').style.color = '#c0392b';
            document.getElementById('quest-feedback').innerText = 'Noch nicht ganz richtig – lies den Satz noch einmal genau!';
          }
        };
        optDiv.appendChild(btn);
      });
    }

    function openShop() {
      closeModals();
      document.getElementById('shop-modal').style.display = 'block';
      syncKeyboardFocus();
    }
    function buyItem(type, label, cost) {
      hardStopMovement();
      if (myPlayer.feathers < cost) {
        alert('Nicht genug Goldfedern!');
        hardStopMovement();
        return;
      }
      socket.emit('buyFurniture', { type, label, cost });
      alert(`${label} gekauft! Im „🏠 Baumhaus“ kannst du es verschieben und mit Rechtsklick oder R drehen.`);
      hardStopMovement();
    }

    function openMail() {
      closeModals();
      document.getElementById('mail-modal').style.display = 'block';
      showMailTab('in');
      syncKeyboardFocus();
    }
    function showMailTab(tab) {
      document.getElementById('mail-tab-in').classList.toggle('active', tab === 'in');
      document.getElementById('mail-tab-out').classList.toggle('active', tab === 'out');
      document.getElementById('mail-inbox').style.display = (tab === 'in') ? 'block' : 'none';
      document.getElementById('mail-compose').style.display = (tab === 'out') ? 'block' : 'none';
      if (tab === 'in') {
        const inbox = document.getElementById('mail-inbox');
        inbox.innerHTML = '<p>Eulenpost wird abgerufen...</p>';
        socket.emit('getMyLetters', (letters) => {
          if (!letters || letters.length === 0) { inbox.innerHTML = '<p>Noch keine Briefe.</p>'; return; }
          inbox.innerHTML = letters.map(l => `
            <div class="letter-card">
              <strong>Von: ${l.sender}</strong> | <em>${l.subject}</em>
              <p style="margin:6px 0 0 0; font-size:13px;">${l.body}</p>
            </div>
          `).join('');
        });
      }
    }
    function sendOwlLetter() {
      const recipient = document.getElementById('mail-to').value;
      const subject = document.getElementById('mail-subject').value;
      const body = document.getElementById('mail-body').value;
      if (!recipient || !body) { alert('Bitte Empfänger und Nachricht eingeben!'); return; }
      socket.emit('sendLetter', { recipient, subject, body }, () => {
        alert('Deine Post-Eule ist losgeflogen!');
        document.getElementById('mail-subject').value = '';
        document.getElementById('mail-body').value = '';
        showMailTab('in');
      });
    }

    function openTeacher() {
      closeModals();
      document.getElementById('teacher-modal').style.display = 'block';
      syncKeyboardFocus();
    }
    function verifyTeacher() {
      const pin = document.getElementById('teacher-pin-input').value;
      socket.emit('teacherLogin', pin, (res) => {
        if (!res.success) { alert('Falsches Lehrer-Passwort!'); return; }
        verifiedTeacherPin = pin;
        document.getElementById('teacher-login-view').style.display = 'none';
        document.getElementById('teacher-panel-view').style.display = 'block';

        const vp = res.villageProgress || villageData;
        document.getElementById('teacher-houses-list').innerHTML = Object.entries(vp).map(([hName, hVal]) =>
          `<div>🏰 <strong>${hName}:</strong> ${hVal.points || 0} Punkte | Stufe ${hVal.level || 1} (🪵 ${hVal.wood} / 🪨 ${hVal.stone})</div>`
        ).join('');

        document.getElementById('teacher-players-list').innerHTML = res.activePlayers.map(p =>
          `<div>🦉 ${p.name} (${p.house}) <button onclick="muteStudent('${p.id}')">Stumm an/aus</button></div>`
        ).join('') || 'Niemand online';
        document.getElementById('teacher-chat-list').innerHTML = res.chatHistory.map(c =>
          `<div>[${c.time}] <strong>${c.name}:</strong> ${c.message}</div>`
        ).join('') || 'Keine Nachrichten';
      });
    }
    function muteStudent(targetId) { socket.emit('teacherToggleMute', { pin: verifiedTeacherPin, targetId }); alert('Umgeschaltet.'); }
    function createTeacherQuest() {
      const story = document.getElementById('tq-story').value;
      const opt1 = document.getElementById('tq-opt1').value;
      const opt2 = document.getElementById('tq-opt2').value;
      const opt3 = document.getElementById('tq-opt3').value;
      if (!story || !opt1 || !opt2 || !opt3) { alert('Bitte alles ausfüllen.'); return; }
      socket.emit('teacherAddQuest', {
        pin: verifiedTeacherPin,
        npcName: document.getElementById('tq-npc').value,
        zone: document.getElementById('tq-zone').value,
        story, opt1, opt2, opt3,
        correctIndex: parseInt(document.getElementById('tq-correct').value, 10)
      }, () => { alert('Quest gespeichert!'); document.getElementById('tq-story').value = ''; });
    }

    // ============================================================================
    // TRANSPARENZ-FILTER & SPRITESHEETS (EULE, AUTO, 4-RICHTUNGS-MÖBEL, WÄNDE)
    // ============================================================================
    function makeBackgroundTransparent(scene, sourceKey, targetKey) {
      if (!scene.textures.exists(sourceKey)) return false;
      const srcImg = scene.textures.get(sourceKey).getSourceImage();
      if (!srcImg || srcImg.width === 0) return false;

      const canvasTex = scene.textures.createCanvas(targetKey, srcImg.width, srcImg.height);
      const ctx = canvasTex.context;
      ctx.drawImage(srcImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, srcImg.width, srcImg.height);
      const d = imgData.data;
      const bgR = d[0], bgG = d[1], bgB = d[2];

      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - bgR) < 35 && Math.abs(d[i + 1] - bgG) < 35 && Math.abs(d[i + 2] - bgB) < 35) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      canvasTex.refresh();
      return true;
    }

    function prepare4WayOwlSheet(scene) {
      if (!makeBackgroundTransparent(scene, 'raw_owl_sheet', 'owl_sheet_clean')) return false;
      const tex = scene.textures.get('owl_sheet_clean');
      const src = tex.getSourceImage();
      const frameWidth = Math.floor(src.width / 4);
      const frameHeight = src.height;

      for (let i = 0; i < 4; i++) {
        tex.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
      }
      return true;
    }

    function prepare4WayCarSheet(scene) {
      if (!makeBackgroundTransparent(scene, 'raw_car_sheet', 'car_sheet_clean')) return false;
      const tex = scene.textures.get('car_sheet_clean');
      const src = tex.getSourceImage();
      const w = src.width;
      const h = src.height;
      const halfH = Math.floor(h / 2);

      tex.add(0, 0, 0, 0, Math.floor(w * 0.28), halfH);
      tex.add(1, 0, Math.floor(w * 0.28), 0, Math.floor(w * 0.27), halfH);
      tex.add(2, 0, Math.floor(w * 0.55), 0, Math.floor(w * 0.45), halfH);
      tex.add(3, 0, Math.floor(w * 0.55), halfH, Math.floor(w * 0.45), halfH);
      return true;
    }

    // 4 Spalten x 8 Zeilen aus furniture_4dir.png (32 Frames: 8 Möbel x 4 Richtungen)
    function prepare4DirFurnitureSheet(scene) {
      if (!makeBackgroundTransparent(scene, 'raw_furniture_4dir', 'furniture_4dir_clean')) return false;
      const tex = scene.textures.get('furniture_4dir_clean');
      const src = tex.getSourceImage();
      const cellW = Math.floor(src.width / 4);
      const cellH = Math.floor(src.height / 8);

      let idx = 0;
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 4; col++) {
          tex.add(idx, 0, col * cellW, row * cellH, cellW, cellH);
          idx++;
        }
      }
      return true;
    }

    // Fallback: Altes 3x3 Raster aus furniture.png
    function prepareLegacyFurnitureSheet(scene) {
      if (!makeBackgroundTransparent(scene, 'raw_furniture', 'furniture_clean')) return false;
      const tex = scene.textures.get('furniture_clean');
      const src = tex.getSourceImage();
      const cellW = Math.floor(src.width / 3);
      const cellH = Math.floor(src.height / 3);

      let idx = 0;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          tex.add(idx, 0, col * cellW, row * cellH, cellW, cellH);
          idx++;
        }
      }
      return true;
    }

    // 4x3 Raster aus room_tiles.png
    function prepareRoomTilesSheet(scene) {
      if (!makeBackgroundTransparent(scene, 'raw_room_tiles', 'room_tiles_clean')) return false;
      const tex = scene.textures.get('room_tiles_clean');
      const src = tex.getSourceImage();
      const cellW = Math.floor(src.width / 4);
      const cellH = Math.floor(src.height / 3);

      let idx = 0;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          tex.add(idx, 0, col * cellW, row * cellH, cellW, cellH);
          idx++;
        }
      }
      return true;
    }

    function generateFallbackTextures(scene) {
      const grassTex = scene.textures.createCanvas('tile_grass', 32, 32);
      const gCtx = grassTex.context;
      gCtx.fillStyle = '#5a9449'; gCtx.fillRect(0, 0, 32, 32);
      gCtx.fillStyle = '#65a352'; gCtx.fillRect(2, 4, 4, 4); gCtx.fillRect(18, 20, 6, 4);
      gCtx.fillStyle = '#ffffff'; gCtx.fillRect(22, 22, 4, 4);
      gCtx.fillStyle = '#f1c40f'; gCtx.fillRect(23, 23, 2, 2);
      grassTex.refresh();

      const snowTex = scene.textures.createCanvas('tile_snow', 32, 32);
      const sCtx = snowTex.context;
      sCtx.fillStyle = '#e8f4f8'; sCtx.fillRect(0, 0, 32, 32);
      sCtx.fillStyle = '#cde3ec'; sCtx.fillRect(4, 8, 6, 3); sCtx.fillRect(20, 22, 6, 3);
      snowTex.refresh();

      const cobbleTex = scene.textures.createCanvas('tile_cobble', 32, 32);
      const cCtx = cobbleTex.context;
      cCtx.fillStyle = '#8c7e6a'; cCtx.fillRect(0, 0, 32, 32);
      [[2, 2, 12, 10], [16, 2, 14, 12], [2, 14, 10, 14], [14, 16, 16, 12]].forEach(([x, y, w, h]) => {
        cCtx.fillStyle = '#6e6252'; cCtx.fillRect(x, y + 2, w, h);
        cCtx.fillStyle = '#b8aa96'; cCtx.fillRect(x, y, w, h - 1);
      });
      cobbleTex.refresh();

      const woodTex = scene.textures.createCanvas('tile_wood', 32, 32);
      const wCtx = woodTex.context;
      wCtx.fillStyle = '#9c6b3e'; wCtx.fillRect(0, 0, 32, 32);
      wCtx.fillStyle = '#734b28'; wCtx.fillRect(0, 15, 32, 2); wCtx.fillRect(0, 30, 32, 2);
      woodTex.refresh();

      if (!scene.textures.exists('tree_clean')) {
        const tex = scene.textures.createCanvas('tree_clean', 96, 112);
        const ctx = tex.context;
        ctx.fillStyle = '#5c3a21'; ctx.fillRect(38, 64, 20, 38);
        ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(48, 44, 34, 0, Math.PI * 2); ctx.fill();
        tex.refresh();
      }

      if (!scene.textures.exists('car_clean')) {
        const tex = scene.textures.createCanvas('car_clean', 96, 56);
        const ctx = tex.context;
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(8, 44, 80, 10);
        ctx.fillStyle = '#c0392b'; ctx.fillRect(10, 24, 76, 18);
        ctx.fillStyle = '#e74c3c'; ctx.fillRect(14, 20, 68, 8);
        ctx.fillStyle = '#81ecec'; ctx.fillRect(54, 12, 6, 12);
        ctx.fillStyle = '#6d4c41'; ctx.fillRect(28, 16, 22, 8);
        ctx.fillStyle = '#f1c40f'; ctx.fillRect(82, 26, 6, 6);
        ctx.fillStyle = '#bdc3c7'; ctx.fillRect(6, 36, 84, 5);
        ctx.fillStyle = '#1e272e';
        ctx.beginPath(); ctx.arc(26, 42, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(70, 42, 10, 0, Math.PI * 2); ctx.fill();
        tex.refresh();
      }
    }

    function getFallbackOwlTexture(scene, featherCode, scarfCode, hatType) {
      const key = `owl_${featherCode}_${scarfCode}_${hatType}`;
      if (scene.textures.exists(key)) return key;

      const palettes = {
        brown: { body: '#8d6e63', dark: '#5d4037', belly: '#f5e6cc' },
        white: { body: '#ecf0f1', dark: '#bdc3c7', belly: '#ffffff' },
        grey:  { body: '#7f8c8d', dark: '#535c68', belly: '#dfe6e9' },
        red:   { body: '#d35400', dark: '#a04000', belly: '#fdebd0' },
        gold:  { body: '#f1c40f', dark: '#d4ac0d', belly: '#fef9e7' }
      };
      const scarves = {
        blue: '#2980b9', green: '#27ae60', purple: '#8e44ad', orange: '#e67e22', red: '#c0392b'
      };
      const pal = palettes[featherCode] || palettes.brown;
      const scarf = scarves[scarfCode] || scarves.green;

      const tex = scene.textures.createCanvas(key, 48, 56);
      const ctx = tex.context;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(24, 50, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.dark; ctx.fillRect(9, 24, 6, 18); ctx.fillRect(33, 24, 6, 18);
      ctx.fillStyle = pal.body; ctx.fillRect(12, 14, 24, 32);
      ctx.fillStyle = pal.belly; ctx.fillRect(16, 28, 16, 16);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(15, 17, 7, 7); ctx.fillRect(26, 17, 7, 7);
      ctx.fillStyle = '#1e272e'; ctx.fillRect(18, 19, 3, 4); ctx.fillRect(27, 19, 3, 4);
      ctx.fillStyle = '#f39c12'; ctx.fillRect(22, 22, 4, 4);
      ctx.fillStyle = scarf; ctx.fillRect(12, 26, 24, 5);
      tex.refresh();
      return key;
    }

    // ============================================================================
    // PHASER 3 ENGINE
    // ============================================================================
    function startPhaser() {
      const config = {
        type: Phaser.AUTO,
        width: 1024,
        height: 672,
        parent: 'game-wrapper',
        pixelArt: true,
        physics: {
          default: 'arcade',
          arcade: { gravity: { y: 0 }, debug: false }
        },
        scene: { preload: preloadScene, create: createScene, update: updateScene }
      };
      phaserGame = new Phaser.Game(config);
    }

    function preloadScene() {
      this.load.on('loaderror', () => {});

      this.load.image('raw_owl_sheet', 'assets/owl_sheet.png');
      this.load.image('raw_tree', 'assets/tree.png');
      this.load.image('raw_car_sheet', 'assets/car_sheet.png');
      this.load.image('raw_furniture_4dir', 'assets/furniture_4dir.png');
      this.load.image('raw_furniture', 'assets/furniture.png');
      this.load.image('raw_room_tiles', 'assets/room_tiles.png');

      // Optionale Tiled-Karte (lokal gebackenes Gesamtbild + JSON-Kollisionsdaten)
      this.load.image('marktplatz_bg', 'assets/marktplatz_bg.png');
      this.load.tilemapTiledJSON('map_marktplatz', 'assets/marktplatz.json');
      this.load.image('ts_summer', 'assets/tilesets/summer.png');
      this.load.image('ts_spring', 'assets/tilesets/spring.png');
      this.load.image('ts_autumn', 'assets/tilesets/autumn.png');
      this.load.image('ts_winter', 'assets/tilesets/winter.png');
      this.load.image('ts_bridges', 'assets/tilesets/bridges.png');
      this.load.image('ts_inside', 'assets/tilesets/inside.png');
    }

    function createScene() {
      currentScene = this;

      this.has4WayOwl = prepare4WayOwlSheet(this);
      this.has4WayCar = prepare4WayCarSheet(this);
      this.has4DirFurniture = prepare4DirFurnitureSheet(this);
      this.hasLegacyFurniture = prepareLegacyFurnitureSheet(this);
      this.hasRoomTilesSheet = prepareRoomTilesSheet(this);

      makeBackgroundTransparent(this, 'raw_tree', 'tree_clean');

      generateFallbackTextures(this);

      this.otherPlayers = {};
      this.worldGroup = this.add.group();
      this.obstacles = this.physics.add.staticGroup();
      this.npcSprites = [];
      this.parkedCar = null;
      this.carHintText = null;
      this.tiledObstacleLayer = null;
      this.tiledCollider = null;
      this.activeFurniture = null;

      this.physics.world.setBounds(0, 0, 1600, 1216);
      this.cameras.main.setBounds(0, 0, 1600, 1216);

      // Rechtsklick im Spielfeld erlauben (zum Möbel-Drehen ohne Browser-Kontextmenü)
      this.input.mouse.disableContextMenu();

      this.input.keyboard.disableGlobalCapture();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.input.keyboard.removeKey(Phaser.Input.Keyboard.KeyCodes.SPACE, true);

      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);

      this.applyCarVisuals = (owlContainer, dir, inCar) => {
        if (!owlContainer || !owlContainer.carSprite) return;
        owlContainer.carSprite.setVisible(inCar);
        owlContainer.sprite.y = inCar ? -10 : 0;

        if (this.has4WayCar) {
          owlContainer.carSprite.setFrame(dir);
          if (dir === 0 || dir === 1) {
            owlContainer.carSprite.setDisplaySize(64, 72);
          } else {
            owlContainer.carSprite.setDisplaySize(102, 58);
          }
        } else {
          if (dir === 3) owlContainer.carSprite.setFlipX(true);
          else if (dir === 2) owlContainer.carSprite.setFlipX(false);
        }
      };

      this.syncSharedCarVisuals = () => {
        if (!myPlayer) return;
        const isFreeOnMarktplatz = (myPlayer.zone === 'marktplatz' && !sharedCarState.driverId);

        if (this.parkedCar) {
          this.parkedCar.setPosition(sharedCarState.x, sharedCarState.y);
          this.parkedCar.setDepth(sharedCarState.y);
          if (this.has4WayCar) {
            const d = sharedCarState.dir || 2;
            this.parkedCar.setFrame(d);
            if (d === 0 || d === 1) this.parkedCar.setDisplaySize(64, 72);
            else this.parkedCar.setDisplaySize(102, 58);
          }
          this.parkedCar.setVisible(isFreeOnMarktplatz);
        }
        if (this.carHintText) {
          this.carHintText.setPosition(sharedCarState.x, sharedCarState.y - 44);
          this.carHintText.setDepth(sharedCarState.y + 1);
          this.carHintText.setVisible(isFreeOnMarktplatz);
        }
        if (this.myOwl) {
          this.applyCarVisuals(this.myOwl, myPlayer.dir || 2, sharedCarState.driverId === socket.id);
        }
      };

      this.toggleCar = () => {
        if (!myPlayer || myPlayer.zone !== 'marktplatz') return;
        socket.emit('toggleSharedCar', (res) => {
          if (!res) return;
          if (!res.success) {
            const log = document.getElementById('chat-log');
            const line = document.createElement('div');
            line.innerHTML = `<em style="color:#c0392b;">${res.reason}</em>`;
            log.appendChild(line);
            log.scrollTop = log.scrollHeight;
            return;
          }
          myPlayer.inCar = res.inCar;
          if (res.inCar && res.car) {
            myPlayer.x = res.car.x;
            myPlayer.y = res.car.y;
            this.myOwl.setPosition(myPlayer.x, myPlayer.y);
          }
          this.syncSharedCarVisuals();
        });
      };

      // Berechnet den passenden Frame für Möbel + Drehung (0..3)
      this.getFurnitureFrame = (type, rot) => {
        const r = ((rot || 0) % 4 + 4) % 4;
        if (this.has4DirFurniture) {
          // 4 Spalten x 8 Zeilen (Row 0..7)
          const rowMap = {
            fireplace: 0,
            bookshelf: 1,
            sofa: 2,
            bed: 3,
            chair: 4,
            table: 5,
            clock: 6
          };
          if (type === 'plant') return 28;  // Row 7, Col 0
          if (type === 'carpet') return 29; // Row 7, Col 1
          const row = (rowMap[type] !== undefined) ? rowMap[type] : 1;
          return row * 4 + r;
        }
        const legacyMap = {
          fireplace: 0, bookshelf: 1, plant: 2, carpet: 3,
          bed: 4, table: 5, sofa: 6, chair: 7, clock: 8
        };
        return (legacyMap[type] !== undefined) ? legacyMap[type] : 1;
      };

      // Dreht ein bestimmtes Möbelstück um 90° und speichert es
      this.rotateFurnitureItem = (idx) => {
        if (!myPlayer || !myPlayer.furniture || !myPlayer.furniture[idx]) return;
        const item = myPlayer.furniture[idx];
        item.rot = (((item.rot || 0) + 1) % 4);

        if (this.activeFurniture && this.activeFurniture.idx === idx && this.activeFurniture.sprite) {
          const spr = this.activeFurniture.sprite;
          if (this.has4DirFurniture) {
            spr.setFrame(this.getFurnitureFrame(item.type, item.rot));
          } else {
            spr.setAngle(item.rot * 90);
          }
        }

        socket.emit('moveFurniture', {
          index: idx,
          x: Math.round(item.x || 560),
          y: Math.round(item.y || 620),
          rot: item.rot
        });
      };

      // Baut ein Baumhaus-Zimmer mit festen Außenwänden, Holzboden & Durchgängen
      this.buildTreehouseRoomBox = (rx, ry, rw, rh, openDoors) => {
        const floor = this.add.tileSprite(rx, ry, rw, rh, 'tile_wood').setDepth(0);
        this.worldGroup.add(floor);

        const wallThickness = 36;
        const halfW = rw / 2;
        const halfH = rh / 2;
        const doorGap = 110;

        const addWallBlock = (wx, wy, ww, wh, isTopWall) => {
          if (ww <= 0 || wh <= 0) return;
          if (isTopWall && this.hasRoomTilesSheet) {
            const visualWall = this.add.tileSprite(wx, wy, ww, 48, 'room_tiles_clean', 0).setDepth(wy);
            this.worldGroup.add(visualWall);
          } else {
            const visualWall = this.add.rectangle(wx, wy, ww, wh, 0x5c3a21).setStrokeStyle(3, 0x3e2716).setDepth(wy);
            this.worldGroup.add(visualWall);
          }
          const colliderWall = this.obstacles.create(wx, wy, 'tile_wood');
          colliderWall.setDisplaySize(ww, wh).setVisible(false).refreshBody();
        };

        if (openDoors.top) {
          const segW = (rw - doorGap) / 2;
          addWallBlock(rx - halfW + segW / 2, ry - halfH, segW, wallThickness, true);
          addWallBlock(rx + halfW - segW / 2, ry - halfH, segW, wallThickness, true);
        } else {
          addWallBlock(rx, ry - halfH, rw, wallThickness, true);
        }

        if (openDoors.bottom) {
          const segW = (rw - doorGap) / 2;
          addWallBlock(rx - halfW + segW / 2, ry + halfH, segW, wallThickness, false);
          addWallBlock(rx + halfW - segW / 2, ry + halfH, segW, wallThickness, false);
        } else {
          addWallBlock(rx, ry + halfH, rw, wallThickness, false);
        }

        if (openDoors.left) {
          const segH = (rh - doorGap) / 2;
          addWallBlock(rx - halfW, ry - halfH + segH / 2, wallThickness, segH, false);
          addWallBlock(rx - halfW, ry + halfH - segH / 2, wallThickness, segH, false);
        } else {
          addWallBlock(rx - halfW, ry, wallThickness, rh + wallThickness, false);
        }

        if (openDoors.right) {
          const segH = (rh - doorGap) / 2;
          addWallBlock(rx + halfW, ry - halfH + segH / 2, wallThickness, segH, false);
          addWallBlock(rx + halfW, ry + halfH - segH / 2, wallThickness, segH, false);
        } else {
          addWallBlock(rx + halfW, ry, wallThickness, rh + wallThickness, false);
        }
      };

      // Versucht Tiled-Karte zu bauen (entweder gebackenes Bild + JSON-Kollision oder Tilesets)
      this.tryBuildTiledMarktplatz = () => {
        const hasBakedImg = this.textures.exists('marktplatz_bg');
        const hasJson = this.cache.tilemap.exists('map_marktplatz');

        if (!hasBakedImg && !hasJson) return false;

        try {
          if (hasBakedImg) {
            const bgImg = this.add.image(800, 608, 'marktplatz_bg').setDisplaySize(1600, 1216).setDepth(0);
            this.worldGroup.add(bgImg);
          }

          if (hasJson) {
            const map = this.make.tilemap({ key: 'map_marktplatz' });
            const scaleFactor = (map.tileWidth === 16) ? 2 : 1;

            if (!hasBakedImg) {
              const addedTilesets = [];
              map.tilesets.forEach(ts => {
                const lower = (ts.name || '').toLowerCase();
                let imgKey = 'ts_summer';
                if (lower.includes('bridge')) imgKey = 'ts_bridges';
                else if (lower.includes('winter')) imgKey = 'ts_winter';
                else if (lower.includes('autumn')) imgKey = 'ts_autumn';
                else if (lower.includes('spring')) imgKey = 'ts_spring';
                else if (lower.includes('inside')) imgKey = 'ts_inside';
                if (this.textures.exists(imgKey)) {
                  const added = map.addTilesetImage(ts.name, imgKey);
                  if (added) addedTilesets.push(added);
                }
              });
              if (addedTilesets.length === 0) return false;

              const boden = map.getLayer('Boden') ? map.createLayer('Boden', addedTilesets, 0, 0) : null;
              const deko = map.getLayer('Deko') ? map.createLayer('Deko', addedTilesets, 0, 0) : null;
              const hindernisse = map.getLayer('Hindernisse') ? map.createLayer('Hindernisse', addedTilesets, 0, 0) : null;

              if (!boden) return false;
              boden.setScale(scaleFactor).setDepth(0);
              this.worldGroup.add(boden);
              if (deko) { deko.setScale(scaleFactor).setDepth(1); this.worldGroup.add(deko); }
              if (hindernisse) {
                hindernisse.setScale(scaleFactor).setDepth(2);
                hindernisse.setCollisionByExclusion([-1]);
                this.worldGroup.add(hindernisse);
                this.tiledObstacleLayer = hindernisse;
                if (this.myOwl) this.tiledCollider = this.physics.add.collider(this.myOwl, hindernisse);
              }
            } else {
              const obsLayerData = map.getLayer('Hindernisse');
              if (obsLayerData && obsLayerData.data) {
                const tileSize = map.tileWidth * scaleFactor;
                obsLayerData.data.forEach((row, rIdx) => {
                  row.forEach((tile, cIdx) => {
                    if (tile && tile.index !== -1) {
                      const wx = cIdx * tileSize + tileSize / 2;
                      const wy = rIdx * tileSize + tileSize / 2;
                      const box = this.obstacles.create(wx, wy, 'tile_wood');
                      box.setDisplaySize(tileSize, tileSize).setVisible(false).refreshBody();
                    }
                  });
                });
              }
            }
          }
          return true;
        } catch (err) {
          console.warn('Tiled-Karte noch nicht aktiv, nutze Standard-Boden:', err);
          return false;
        }
      };

      this.buildWorldMap = () => {
        if (this.tiledCollider) {
          this.tiledCollider.destroy();
          this.tiledCollider = null;
        }
        this.tiledObstacleLayer = null;
        this.activeFurniture = null;
        this.worldGroup.clear(true, true);
        this.obstacles.clear(true, true);
        this.npcSprites.forEach(n => n.destroy());
        this.npcSprites = [];
        if (this.parkedCar) { this.parkedCar.destroy(); this.parkedCar = null; }
        if (this.carHintText) { this.carHintText.destroy(); this.carHintText = null; }

        if (myPlayer.zone.startsWith('baumhaus_')) {
          const rooms = myPlayer.roomsBuilt || 1;
          const roomW = 460;
          const roomH = 380;

          this.buildTreehouseRoomBox(570, 740, roomW, roomH, {
            right: rooms >= 2,
            top: rooms >= 3
          });
          if (rooms >= 2) {
            this.buildTreehouseRoomBox(570 + roomW, 740, roomW, roomH, {
              left: true,
              top: rooms >= 4
            });
          }
          if (rooms >= 3) {
            this.buildTreehouseRoomBox(570, 740 - roomH, roomW, roomH, {
              bottom: true,
              right: rooms >= 4
            });
          }
          if (rooms >= 4) {
            this.buildTreehouseRoomBox(570 + roomW, 740 - roomH, roomW, roomH, {
              bottom: true,
              left: true
            });
          }

          const hintBanner = this.add.text(570, 955, `🏠 Dein Baumhaus (${rooms}/4 Zimmer) – Ziehen zum Platzieren | Rechtsklick oder Taste [R] zum Drehen!`, {
            fontSize: '12px', fontStyle: 'bold', color: '#f3e5ab', stroke: '#000', strokeThickness: 3
          }).setOrigin(0.5).setDepth(2000);
          this.worldGroup.add(hintBanner);

          (myPlayer.furniture || []).forEach((item, idx) => {
            const fx = item.x || (460 + (idx % 4) * 75);
            const fy = item.y || (680 + Math.floor(idx / 4) * 75);
            const rot = item.rot || 0;
            let fObj;

            if (this.has4DirFurniture) {
              const frame = this.getFurnitureFrame(item.type, rot);
              fObj = this.add.sprite(fx, fy, 'furniture_4dir_clean', frame);
              fObj.setDisplaySize(84, 84);
            } else if (this.hasLegacyFurniture) {
              const frame = this.getFurnitureFrame(item.type, rot);
              fObj = this.add.sprite(fx, fy, 'furniture_clean', frame);
              fObj.setDisplaySize(76, 76);
              fObj.setAngle(rot * 90);
            } else {
              fObj = this.add.rectangle(fx, fy, 64, 64, 0x5c3a21).setStrokeStyle(3, 0xf3e5ab);
              fObj.setAngle(rot * 90);
            }

            fObj.setDepth(item.type === 'carpet' ? 1 : fy);
            fObj.setInteractive({ draggable: true, useHandCursor: true });

            let movedDuringDrag = false;

            fObj.on('pointerover', () => {
              this.activeFurniture = { idx, sprite: fObj };
            });

            fObj.on('pointerdown', (pointer) => {
              this.activeFurniture = { idx, sprite: fObj };
              movedDuringDrag = false;
              if (pointer.rightButtonDown()) {
                this.rotateFurnitureItem(idx);
              }
            });

            fObj.on('drag', (pointer, dragX, dragY) => {
              if (Math.hypot(dragX - fx, dragY - fy) > 4) {
                movedDuringDrag = true;
              }
              fObj.x = dragX;
              fObj.y = dragY;
              fObj.setDepth(item.type === 'carpet' ? 1 : dragY);
            });

            fObj.on('dragend', () => {
              item.x = Math.round(fObj.x);
              item.y = Math.round(fObj.y);
              if (!movedDuringDrag) {
                // Kurzer Linksklick ohne Ziehen -> ebenfalls um 90° drehen!
                this.rotateFurnitureItem(idx);
              } else {
                socket.emit('moveFurniture', {
                  index: idx,
                  x: item.x,
                  y: item.y,
                  rot: item.rot || 0
                });
              }
            });

            this.worldGroup.add(fObj);
          });
        } else {
          const usedTiled = (myPlayer.zone === 'marktplatz') && this.tryBuildTiledMarktplatz();

          if (!usedTiled) {
            const groundKey = (myPlayer.zone === 'Schneeeulen') ? 'tile_snow' : 'tile_grass';
            const ground = this.add.tileSprite(800, 608, 1600, 1216, groundKey).setDepth(0);
            this.worldGroup.add(ground);

            const roadV = this.add.tileSprite(800, 608, 128, 1216, 'tile_cobble').setDepth(1);
            const roadH = this.add.tileSprite(800, 608, 1600, 128, 'tile_cobble').setDepth(1);
            const plaza = this.add.tileSprite(800, 608, 320, 320, 'tile_cobble').setDepth(1);
            this.worldGroup.add(roadV);
            this.worldGroup.add(roadH);
            this.worldGroup.add(plaza);

            const treeCoords = [
              [220, 220], [1380, 240], [200, 960], [1360, 950],
              [620, 200], [980, 200], [620, 980], [980, 980]
            ];
            treeCoords.forEach(([tx, ty]) => {
              const t = this.obstacles.create(tx, ty, 'tree_clean');
              t.setDisplaySize(115, 130).setDepth(ty);
              t.setBodySize(40, 30).setOffset(38, 85);
              t.refreshBody();
            });
          }

          if (myPlayer.zone === 'marktplatz') {
            const carTex = this.has4WayCar ? 'car_sheet_clean' : 'car_clean';
            this.parkedCar = this.add.sprite(sharedCarState.x, sharedCarState.y, carTex, this.has4WayCar ? (sharedCarState.dir || 2) : undefined);
            this.parkedCar.setDisplaySize(102, 58).setDepth(sharedCarState.y);
            this.parkedCar.setInteractive({ useHandCursor: true });
            this.parkedCar.on('pointerdown', () => this.toggleCar());

            this.carHintText = this.add.text(sharedCarState.x, sharedCarState.y - 44, '🚗 Cabrio [Leertaste]', {
              fontSize: '11px', fontStyle: 'bold', color: '#f1c40f', stroke: '#000', strokeThickness: 3
            }).setOrigin(0.5).setDepth(sharedCarState.y + 1);

            this.syncSharedCarVisuals();
          }
        }

        allQuests.filter(q => q.zone === myPlayer.zone).forEach(q => {
          const npc = createOwlContainer(this, q.x, q.y, {
            name: '❗ ' + q.npcName,
            featherColor: 'gold',
            scarfColor: 'red',
            hatType: 'wizard'
          });
          npc.setDepth(q.y);
          npc.setSize(48, 56);
          npc.setInteractive({ useHandCursor: true });
          npc.on('pointerdown', () => openQuest(q));
          this.npcSprites.push(npc);
        });

        EXERCISE_NPCS.filter(ex => ex.zone === myPlayer.zone).forEach(ex => {
          const npc = createOwlContainer(this, ex.x, ex.y, {
            name: '📜 ' + ex.npcName,
            featherColor: 'white',
            scarfColor: 'purple',
            hatType: 'wizard'
          });
          npc.setDepth(ex.y);
          npc.setSize(52, 60);
          npc.setInteractive({ useHandCursor: true });
          npc.on('pointerdown', () => openExercise(ex));
          this.npcSprites.push(npc);
        });
      };

      this.buildWorldMap();

      this.myOwl = createOwlContainer(this, myPlayer.x, myPlayer.y, myPlayer);
      this.myOwl.setDepth(myPlayer.y);
      this.physics.world.enable(this.myOwl);
      this.myOwl.body.setSize(26, 20).setOffset(-13, 10);
      this.myOwl.body.setCollideWorldBounds(true);
      this.physics.add.collider(this.myOwl, this.obstacles);
      if (this.tiledObstacleLayer && !this.tiledCollider) {
        this.tiledCollider = this.physics.add.collider(this.myOwl, this.tiledObstacleLayer);
      }

      this.cameras.main.startFollow(this.myOwl, true, 0.1, 0.1);

      this.input.on('pointerdown', () => {
        if (document.activeElement && document.activeElement.tagName.toLowerCase() !== 'iframe') {
          document.activeElement.blur();
        }
        syncKeyboardFocus();
      });

      this.addOtherOwl = (p) => {
        if (!p || p.id === socket.id) return;
        if (myPlayer && p.name && p.name.toLowerCase() === myPlayer.name.toLowerCase()) return;

        Object.keys(this.otherPlayers).forEach(existingId => {
          if (existingId !== p.id && this.otherPlayers[existingId].playerName === p.name) {
            this.otherPlayers[existingId].destroy();
            delete this.otherPlayers[existingId];
          }
        });

        const currentZone = (myPlayer && myPlayer.zone) || 'marktplatz';
        const targetZone = p.zone || 'marktplatz';
        const dir = p.dir || 0;
        const inCar = (sharedCarState.driverId === p.id) || !!p.inCar;

        if (this.otherPlayers[p.id]) {
          this.otherPlayers[p.id].setPosition(p.x, p.y);
          this.otherPlayers[p.id].setDepth(p.y);
          this.otherPlayers[p.id].zone = targetZone;
          this.otherPlayers[p.id].setVisible(targetZone === currentZone);
          if (this.has4WayOwl) this.otherPlayers[p.id].sprite.setFrame(dir);
          this.applyCarVisuals(this.otherPlayers[p.id], dir, inCar);
          return;
        }
        const owl = createOwlContainer(this, p.x, p.y, p);
        owl.playerName = p.name;
        owl.zone = targetZone;
        owl.setDepth(p.y);
        owl.setVisible(targetZone === currentZone);
        if (this.has4WayOwl) owl.sprite.setFrame(dir);
        this.applyCarVisuals(owl, dir, inCar);
        this.otherPlayers[p.id] = owl;
      };

      this.syncAllPlayers = (playersMap) => {
        Object.keys(this.otherPlayers).forEach(existingId => {
          if (!playersMap[existingId]) {
            this.otherPlayers[existingId].destroy();
            delete this.otherPlayers[existingId];
          }
        });

        Object.values(playersMap).forEach(p => {
          if (p.id !== socket.id) this.addOtherOwl(p);
        });
      };

      this.handleRemoteMove = (data) => {
        if (data.id === socket.id) return;
        if (myPlayer && data.name && data.name.toLowerCase() === myPlayer.name.toLowerCase()) return;

        let other = this.otherPlayers[data.id];
        if (!other) {
          this.addOtherOwl(knownPlayersBuffer[data.id] || {
            id: data.id,
            name: data.name || 'Eule',
            x: data.x,
            y: data.y,
            zone: data.zone || 'marktplatz',
            dir: data.dir || 0,
            inCar: !!data.inCar,
            featherColor: 'brown',
            scarfColor: 'green',
            hatType: 'none'
          });
          other = this.otherPlayers[data.id];
        }
        if (other) {
          const dir = typeof data.dir === 'number' ? data.dir : 0;
          if (this.has4WayOwl) {
            other.sprite.setFrame(dir);
          }
          const inCar = (sharedCarState.driverId === data.id) || !!data.inCar;
          this.applyCarVisuals(other, dir, inCar);

          const currentZone = (myPlayer && myPlayer.zone) || 'marktplatz';
          const targetZone = data.zone || 'marktplatz';
          other.setPosition(data.x, data.y);
          other.setDepth(data.y);
          other.zone = targetZone;
          other.setVisible(targetZone === currentZone);
        }
      };

      this.syncAllPlayers(knownPlayersBuffer);
      this.syncSharedCarVisuals();
      socket.emit('requestPlayers');
      socket.emit('playerMovement', { x: myPlayer.x, y: myPlayer.y, zone: myPlayer.zone, dir: myPlayer.dir || 0 });

      socket.on('playerChatted', (data) => {
        const log = document.getElementById('chat-log');
        const line = document.createElement('div');
        line.innerHTML = `<strong style="color:#5c3a21;">${data.name}:</strong> ${data.message}`;
        log.appendChild(line);
        log.scrollTop = log.scrollHeight;

        if (data.id === 'system') return;

        let targetOwl = null;
        if (data.id === socket.id || (myPlayer && data.name && data.name.toLowerCase() === myPlayer.name.toLowerCase())) {
          targetOwl = this.myOwl;
        } else if (this.otherPlayers[data.id]) {
          targetOwl = this.otherPlayers[data.id];
        } else {
          targetOwl = Object.values(this.otherPlayers).find(o => o.playerName && o.playerName.toLowerCase() === data.name.toLowerCase());
        }

        if (targetOwl && targetOwl.bubbleText) {
          targetOwl.bubbleText.setText(data.message);
          targetOwl.bubbleTimer = Date.now() + 6500;
          targetOwl.setDepth(2000);
        }
      });

      socket.on('updateInventory', (updated) => {
        myPlayer.wood = updated.wood;
        myPlayer.stone = updated.stone;
        myPlayer.feathers = updated.feathers;
        myPlayer.furniture = updated.furniture || [];
        myPlayer.exerciseScores = updated.exerciseScores || {};
        myPlayer.roomsBuilt = updated.roomsBuilt || myPlayer.roomsBuilt || 1;
        updateHUD();
        if (myPlayer.zone.startsWith('baumhaus_') && !this.activeFurniture) {
          this.buildWorldMap();
        }
      });

      socket.on('villageUpdated', (vData) => {
        villageData = vData;
        updateHUD();
        this.buildWorldMap();
      });

      socket.on('questsUpdated', (customList) => {
        allQuests = [...BASE_QUESTS, ...customList];
        this.buildWorldMap();
      });
    }

    function updateScene(time) {
      if (!this.myOwl || !myPlayer) return;

      // Schutz gegen "Sticky Keys": sobald Fokus weg oder Modal/Chat aktiv -> sofort anhalten!
      if (isModalOrInputActive() || !this.input.keyboard.enabled) {
        hardStopMovement();
        return;
      }

      const amIDriver = (sharedCarState.driverId === socket.id);
      const speed = amIDriver ? 420 : 200;
      let vx = 0, vy = 0;

      if (this.cursors.left.isDown || this.keyA.isDown) vx = -speed;
      else if (this.cursors.right.isDown || this.keyD.isDown) vx = speed;

      if (this.cursors.up.isDown || this.keyW.isDown) vy = -speed;
      else if (this.cursors.down.isDown || this.keyS.isDown) vy = speed;

      if (vx !== 0 && vy !== 0) {
        vx *= 0.707;
        vy *= 0.707;
      }

      this.myOwl.body.setVelocity(vx, vy);

      if (vx !== 0 || vy !== 0) {
        let dir = myPlayer.dir || 0;
        if (vy > 0) dir = 0;
        else if (vy < 0) dir = 1;
        else if (vx > 0) dir = 2;
        else if (vx < 0) dir = 3;
        myPlayer.dir = dir;

        if (amIDriver) {
          this.applyCarVisuals(this.myOwl, dir, true);
          this.myOwl.carSprite.y = 12 + Math.sin(time * 0.05) * 1.5;
          this.myOwl.sprite.y = -10 + Math.sin(time * 0.05) * 1.5;
        } else {
          this.myOwl.sprite.y = Math.sin(time * 0.018) * 3;
        }

        if (this.has4WayOwl) {
          this.myOwl.sprite.setFrame(dir);
        } else {
          if (vx < 0) this.myOwl.sprite.setFlipX(true);
          if (vx > 0) this.myOwl.sprite.setFlipX(false);
        }

        myPlayer.x = Math.round(this.myOwl.x);
        myPlayer.y = Math.round(this.myOwl.y);
        socket.emit('playerMovement', {
          x: myPlayer.x,
          y: myPlayer.y,
          zone: myPlayer.zone,
          dir: myPlayer.dir
        });
      } else {
        this.myOwl.sprite.y = amIDriver ? -10 : 0;
        if (amIDriver) this.myOwl.carSprite.y = 12;
      }

      this.myOwl.setDepth(this.myOwl.y);
      Object.values(this.otherPlayers).forEach(op => op.setDepth(op.y));
      this.npcSprites.forEach(n => n.setDepth(n.y));

      [this.myOwl, ...Object.values(this.otherPlayers)].forEach(owl => {
        if (owl.bubbleText && owl.bubbleTimer && Date.now() > owl.bubbleTimer) {
          owl.bubbleText.setText('');
        }
      });
    }

    function createOwlContainer(scene, x, y, data) {
      const container = scene.add.container(x, y);
      let sprite;

      if (scene.has4WayOwl) {
        sprite = scene.add.sprite(0, 0, 'owl_sheet_clean', data.dir || 0);
        sprite.setDisplaySize(54, 66);
        const tints = { brown: 0xffffff, white: 0xeef7ff, grey: 0xb2bec3, red: 0xffb899, gold: 0xffeaa7 };
        sprite.setTint(tints[data.featherColor] || 0xffffff);
      } else {
        const texKey = getFallbackOwlTexture(scene, data.featherColor, data.scarfColor, data.hatType);
        sprite = scene.add.sprite(0, 0, texKey).setScale(1.15);
      }

      const carKey = scene.has4WayCar ? 'car_sheet_clean' : 'car_clean';
      const carSprite = scene.add.sprite(0, 12, carKey, scene.has4WayCar ? (data.dir || 2) : undefined);
      carSprite.setDisplaySize(102, 58);
      carSprite.setVisible(!!data.inCar);

      container.add(sprite);
      container.add(carSprite);
      container.sprite = sprite;
      container.carSprite = carSprite;

      const nameTag = scene.add.text(0, -46, data.name, {
        fontSize: '12px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5);
      container.add(nameTag);

      const bubbleText = scene.add.text(0, -64, '', {
        fontSize: '13px', fontStyle: 'bold', color: '#f1c40f', stroke: '#000000', strokeThickness: 4
      }).setOrigin(0.5);
      container.add(bubbleText);
      container.bubbleText = bubbleText;

      return container;
    }

    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      const isTyping = (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || activeTag === 'iframe');
      const modalOpen = isAnyModalOpen();

      // Taste R dreht das aktuell ausgewählte/gezogene Möbelstück im Baumhaus um 90°
      if ((e.key === 'r' || e.key === 'R') && !isTyping && !modalOpen) {
        if (currentScene && currentScene.activeFurniture && myPlayer && myPlayer.zone.startsWith('baumhaus_')) {
          e.preventDefault();
          currentScene.rotateFurnitureItem(currentScene.activeFurniture.idx);
        }
        return;
      }

      if (e.code === 'Space' && !isTyping && !modalOpen) {
        e.preventDefault();
        if (currentScene && currentScene.toggleCar) {
          currentScene.toggleCar();
        }
        return;
      }

      if (e.key === 'Enter' && !modalOpen) {
        const input = document.getElementById('chat-input');
        if (document.activeElement === input) {
          if (input.value.trim() !== '') {
            socket.emit('chatMessage', input.value);
            input.value = '';
          }
          input.blur();
          syncKeyboardFocus();
        } else if (!isTyping && activeTag !== 'button') {
          input.focus();
          syncKeyboardFocus();
        }
      }
    });
  </script>
</body>
</html>
