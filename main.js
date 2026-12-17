// --- SAVE STATE ---
const defaultSave = {
  hearts: 3,
  maxHearts: 3,
  coins: 0,
  inventory: ["Traveler's Sword"],
  quests: {
    samuraiScroll: "not_started" // "not_started" -> "active" -> "done"
  },
  storyFlags: {
    japanBossDefeated: false
  }
};

let saveData = JSON.parse(localStorage.getItem("timeEchoSave")) || structuredClone(defaultSave);
function saveGame() {
  localStorage.setItem("timeEchoSave", JSON.stringify(saveData));
}

// --- SHARED PLAYER HELPER ---
function setupPlayer(scene, x, y) {
  scene.player = scene.add.rectangle(x, y, 28, 28, 0x3399ff);
  scene.physics.add.existing(scene.player);
  scene.player.body.setCollideWorldBounds(true);

  scene.facing = "down";
  scene.isAttacking = false;
  scene.invulnerable = false;

  scene.cursors = scene.input.keyboard.createCursorKeys();
  scene.spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  scene.attackKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
  scene.invKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);

  // Top HUD Bar
  scene.add.rectangle(400, 22, 800, 44, 0x000000, 0.75).setDepth(10);
  scene.hudHearts = scene.add.text(16, 10, "", { fontSize: "20px", fill: "#ff4444" }).setDepth(11);
  scene.hudCoins = scene.add.text(200, 12, "", { fontSize: "16px", fill: "#ffdd55" }).setDepth(11);
  scene.hudHint = scene.add.text(360, 14, "Arrows: Move | X: Slash | Space: Talk | I: Menu", {
    fontSize: "13px", fill: "#cccccc"
  }).setDepth(11);
  updateHUD(scene);
}

function updateHUD(scene) {
  const full = "♥".repeat(saveData.hearts);
  const empty = "♡".repeat(Math.max(0, saveData.maxHearts - saveData.hearts));
  scene.hudHearts.setText(full + empty);
  scene.hudCoins.setText(`Coins: ${saveData.coins}`);
}

function handlePlayerMovement(scene, speed = 200) {
  if (scene.isAttacking) {
    scene.player.body.setVelocity(0);
    return;
  }
  scene.player.body.setVelocity(0);
  if (scene.cursors.left.isDown) { scene.player.body.setVelocityX(-speed); scene.facing = "left"; }
  else if (scene.cursors.right.isDown) { scene.player.body.setVelocityX(speed); scene.facing = "right"; }
  if (scene.cursors.up.isDown) { scene.player.body.setVelocityY(-speed); scene.facing = "up"; }
  else if (scene.cursors.down.isDown) { scene.player.body.setVelocityY(speed); scene.facing = "down"; }

  // Open Inventory / Pause Menu
  if (Phaser.Input.Keyboard.JustDown(scene.invKey)) {
    scene.scene.launch("InventoryScene", { from: scene.scene.key });
    scene.scene.pause();
  }
}

function handleSwordAttack(scene, targetsGroup) {
  if (Phaser.Input.Keyboard.JustDown(scene.attackKey) && !scene.isAttacking) {
    scene.isAttacking = true;

    const hasKatana = saveData.inventory.includes("Katana");
    const swordColor = hasKatana ? 0xff4444 : 0xeeeeee;
    const reach = hasKatana ? 38 : 28;

    let ox = 0, oy = 0, w = 14, h = 14;
    if (scene.facing === "up")    { oy = -reach; w = 14; h = 32; }
    if (scene.facing === "down")  { oy = reach;  w = 14; h = 32; }
    if (scene.facing === "left")  { ox = -reach; w = 32; h = 14; }
    if (scene.facing === "right") { ox = reach;  w = 32; h = 14; }

    const slash = scene.add.rectangle(scene.player.x + ox, scene.player.y + oy, w, h, swordColor);
    scene.physics.add.existing(slash, true);

    // Check hits against enemies or breakables
    if (targetsGroup) {
      scene.physics.overlap(slash, targetsGroup, (_, enemy) => {
        if (enemy.active) {
          enemy.hp -= hasKatana ? 2 : 1;
          enemy.fillColor = 0xffffff;
          scene.time.delayedCall(100, () => { if (enemy.active) enemy.fillColor = 0xaa2222; });

          if (enemy.hp <= 0) {
            spawnDrop(scene, enemy.x, enemy.y);
            enemy.destroy();
          }
        }
      });
    }

    scene.time.delayedCall(160, () => {
      slash.destroy();
      scene.isAttacking = false;
    });
  }
}

function spawnDrop(scene, x, y) {
  const drop = scene.add.rectangle(x, y, 14, 14, 0xffdd55); // Gold Coin
  scene.physics.add.existing(drop, true);
  scene.physics.add.overlap(scene.player, drop, () => {
    saveData.coins += 5;
    saveGame();
    updateHUD(scene);
    drop.destroy();
  });
}

function damagePlayer(scene, amount = 1) {
  if (scene.invulnerable) return;
  saveData.hearts = Math.max(0, saveData.hearts - amount);
  saveGame();
  updateHUD(scene);
  scene.invulnerable = true;
  scene.player.alpha = 0.4;

  if (saveData.hearts <= 0) {
    saveData.hearts = saveData.maxHearts;
    saveGame();
    scene.scene.start("HubScene");
    return;
  }

  scene.time.delayedCall(900, () => {
    scene.invulnerable = false;
    scene.player.alpha = 1;
  });
}

// --- SCENE 1: CENTRAL TIME HUB ---
class HubScene extends Phaser.Scene {
  constructor() { super("HubScene"); }

  create() {
    this.cameras.main.setBackgroundColor("#2d5a27");
    setupPlayer(this, 400, 420);

    // Solid Walls around the Grand Sundial
    this.walls = this.physics.add.staticGroup();
    const w1 = this.add.rectangle(400, 120, 260, 28, 0x555555);
    this.walls.add(w1);
    this.physics.add.collider(this.player, this.walls);

    // Dialog Box
    this.dialog = this.add.text(16, 540, "Welcome to the Grand Sundial Hub. Walk into a portal!", {
      fontSize: "15px", fill: "#fff", backgroundColor: "#000000cc", padding: { x: 10, y: 8 }
    });

    // Feudal Japan Portal
    this.japanPortal = this.add.rectangle(200, 240, 60, 60, 0xcc3333);
    this.add.text(152, 185, "FEUDAL JAPAN", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.japanPortal, true);

    // Viking Fjord Portal
    this.vikingPortal = this.add.rectangle(600, 240, 60, 60, 0x66ccff);
    this.add.text(558, 185, "VIKING FJORD", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.vikingPortal, true);

    this.physics.add.overlap(this.player, this.japanPortal, () => {
      this.scene.start("JapanScene");
    });

    this.physics.add.overlap(this.player, this.vikingPortal, () => {
      if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.dialog.setText(saveData.storyFlags.japanBossDefeated
          ? "Viking Fjord unlocked! (Coming in Phase 4)"
          : "Portal locked! Clear Feudal Japan first.");
      }
    });
  }

  update() {
    handlePlayerMovement(this);
    handleSwordAttack(this, null);
  }
}

// --- SCENE 2: FEUDAL JAPAN ERA ---
class JapanScene extends Phaser.Scene {
  constructor() { super("JapanScene"); }

  create() {
    this.cameras.main.setBackgroundColor("#5c4438");
    setupPlayer(this, 400, 480);

    // Solid Walls (Simple shrine layout)
    this.walls = this.physics.add.staticGroup();
    this.walls.add(this.add.rectangle(160, 320, 200, 24, 0x3b2a22));
    this.walls.add(this.add.rectangle(640, 320, 200, 24, 0x3b2a22));
    this.physics.add.collider(this.player, this.walls);

    // Dialog Box
    this.dialog = this.add.text(16, 535, "Talk to the Samurai (Yellow) or press X to fight the Oni!", {
      fontSize: "15px", fill: "#fff", backgroundColor: "#000000cc", padding: { x: 10, y: 8 }
    });

    // Return Portal
    this.backPortal = this.add.rectangle(400, 580, 90, 20, 0x2d5a27);
    this.physics.add.existing(this.backPortal, true);
    this.physics.add.overlap(this.player, this.backPortal, () => {
      this.scene.start("HubScene");
    });

    // Samurai NPC
    this.npc = this.add.rectangle(150, 180, 30, 30, 0xffcc00);
    this.add.text(112, 145, "Samurai NPC", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.npc, true);

    // Lost Scroll Pickup
    if (!saveData.inventory.includes("Katana") && !saveData.inventory.includes("Scroll")) {
      this.scroll = this.add.rectangle(680, 180, 20, 20, 0xffffff);
      this.add.text(655, 155, "Scroll", { fontSize: "12px", fill: "#fff" });
      this.physics.add.existing(this.scroll, true);
    }

    // Patrolling Enemy (Red Oni)
    this.enemies = this.physics.add.group();
    const oni = this.add.rectangle(420, 220, 30, 30, 0xaa2222);
    this.physics.add.existing(oni);
    oni.hp = 2;
    oni.body.setVelocityX(90);
    oni.body.setBounce(1, 1);
    oni.body.setCollideWorldBounds(true);
    this.enemies.add(oni);

    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.overlap(this.player, this.enemies, () => damagePlayer(this, 1));
  }

  update() {
    handlePlayerMovement(this);
    handleSwordAttack(this, this.enemies);

    // Talk to Samurai NPC
    if (this.physics.overlap(this.player, this.npc) && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      if (saveData.quests.samuraiScroll === "not_started") {
        saveData.quests.samuraiScroll = "active";
        saveGame();
        this.dialog.setText("Samurai: Find my lost Scroll (white square) on the right!");
      } else if (saveData.quests.samuraiScroll === "active" && saveData.inventory.includes("Scroll")) {
        saveData.quests.samuraiScroll = "done";
        saveData.inventory = saveData.inventory.filter(i => i !== "Scroll");
        saveData.inventory.push("Katana");
        saveGame();
        this.dialog.setText("Samurai: Take the KATANA! It hits twice as hard (press X).");
      } else if (saveData.quests.samuraiScroll === "done") {
        this.dialog.setText("Samurai: Your Katana can cut bamboo in the Pagoda!");
      } else {
        this.dialog.setText("Samurai: Bring me the white Scroll over on the right.");
      }
    }

    // Pick up Scroll
    if (this.scroll && this.physics.overlap(this.player, this.scroll) && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      saveData.inventory.push("Scroll");
      saveGame();
      this.scroll.destroy();
      this.scroll = null;
      this.dialog.setText("Got the Lost Scroll! Bring it back to the Samurai.");
    }
  }
}

// --- SCENE 3: PAUSE / INVENTORY SCREEN ---
class InventoryScene extends Phaser.Scene {
  constructor() { super("InventoryScene"); }

  init(data) { this.fromScene = data.from; }

  create() {
    this.add.rectangle(400, 300, 520, 340, 0x111111, 0.95).setStrokeStyle(4, 0xffffff);
    this.add.text(310, 155, "INVENTORY & QUESTS", { fontSize: "20px", fill: "#ffdd55" });

    this.add.text(180, 210, `Items:\n- ${saveData.inventory.join("\n- ")}`, { fontSize: "16px", fill: "#fff" });
    this.add.text(180, 340, `Quests:\n- Samurai Scroll: ${saveData.quests.samuraiScroll}`, { fontSize: "16px", fill: "#88ff88" });
    this.add.text(280, 420, "Press I to Close", { fontSize: "15px", fill: "#aaaaaa" });

    this.input.keyboard.once("keydown-I", () => {
      this.scene.resume(this.fromScene);
      this.scene.stop();
    });
  }
}

// --- GAME CONFIG ---
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  physics: { default: "arcade" },
  scene: [HubScene, JapanScene, InventoryScene]
};

new Phaser.Game(config);
