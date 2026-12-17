// --- SAVE STATE ---
const defaultSave = {
  hearts: 3,
  maxHearts: 3,
  coins: 0,
  inventory: ["Traveler's Sword"],
  quests: {
    samuraiScroll: "not_started"
  },
  storyFlags: {
    japanBossDefeated: false
  }
};

let saveData = JSON.parse(localStorage.getItem("timeEchoSave")) || structuredClone(defaultSave);
function saveGame() {
  localStorage.setItem("timeEchoSave", JSON.stringify(saveData));
}

// --- 8-BIT PIXEL ART GENERATOR (16x16 Sprites) ---
function createPixelTextures(scene) {
  const make = (key, grid, palette) => {
    const size = 2; // 16x16 art scaled to 32x32 pixels
    const canvas = document.createElement("canvas");
    canvas.width = grid[0].length * size;
    canvas.height = grid.length * size;
    const ctx = canvas.getContext("2d");
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const ch = grid[y][x];
        if (palette[ch]) {
          ctx.fillStyle = palette[ch];
          ctx.fillRect(x * size, y * size, size, size);
        }
      }
    }
    scene.textures.addCanvas(key, canvas);
  };

  // Hero (Classic green/blue tunic adventurer)
  make("hero", [
    "....GGGGGGGG....",
    "...GGGGGGGGGG...",
    "...GSSSSSSSSG...",
    "...GSBSSSSBSG...",
    "...GSSSSSSSSG...",
    "....BBBBBBBB....",
    "...BBBBYYBBBB...",
    "..BB.BBBBBB.BB..",
    "..SS.BBBBBB.SS..",
    ".....BBBBBB.....",
    ".....BYYYYB.....",
    "....GGG..GGG....",
    "....GGG..GGG....",
    "....MMM..MMM....",
    "....MMM..MMM...."
  ], { G: "#2e8b57", S: "#f5cba7", B: "#2980b9", Y: "#f1c40f", M: "#6e2c00" });

  // Samurai NPC
  make("samurai", [
    "...RRRRRRRRRR...",
    "..RRRRYYYYRRRR..",
    "...GGSSSSSSGG...",
    "...GSBSSSSBSG...",
    "...GSSSSSSSSG...",
    "..RRRRRRRRRRRR..",
    "..RRYYYYYYYYRR..",
    "..SSRRRRRRRRSS..",
    "....RRRRRRRR....",
    "....RRYYYYRR....",
    "...RRRR..RRRR...",
    "...RRRR..RRRR...",
    "...MMMM..MMMM..."
  ], { R: "#c0392b", Y: "#f1c40f", G: "#2c3e50", S: "#f5cba7", B: "#111111", M: "#4a235a" });

  // Red Oni Enemy
  make("oni", [
    "..Y...RRRR...Y..",
    "..YYRRRRRRRRYY..",
    "...RRRRRRRRRR...",
    "...RWWWRRWWWR...",
    "...RBBWRRWBBR...",
    "...RRRRRRRRRR...",
    "...RWWYYYYWWR...",
    "..RRRRRRRRRRRR..",
    "..RR.RRRRRR.RR..",
    "..RR.RYYYYR.RR..",
    ".....RRRRRR.....",
    "....RRR..RRR....",
    "....BBB..BBB...."
  ], { R: "#e74c3c", Y: "#f1c40f", W: "#ffffff", B: "#111111" });

  // Scroll Item
  make("scroll", [
    "..YYYYYYYYYYYY..",
    "..YWWWWWWWWWWY..",
    "..YWWBBBBBBWWY..",
    "..YWWWWWWWWWWY..",
    "..YWWBBBBBBWWY..",
    "..YWWWWWWWWWWY..",
    "..YWWBBBBBBWWY..",
    "..YWWWWWWWWWWY..",
    "..YYYYYYYYYYYY.."
  ], { Y: "#d4ac0d", W: "#fdfefe", B: "#5d6d7e" });

  // Gold Coin
  make("coin", [
    "...YYYYYY...",
    "..YOOOOOOY..",
    ".YOYYYYYYOY.",
    ".YOYOYYOYOY.",
    ".YOYOYYOYOY.",
    ".YOYYYYYYOY.",
    "..YOOOOOOY..",
    "...YYYYYY..."
  ], { Y: "#f1c40f", O: "#f39c12" });

  // Grass Tile (Hub background)
  make("grass", [
    "GGGGGGGGGGGGGGGG",
    "GGgGGGGGGGGGGGGG",
    "GGGGGGGGGGgGGGGG",
    "GGGGGGGGGGGGGGGG",
    "GGGGGGGGGGGGgGGG",
    "GGGGgGGGGGGGGGGG",
    "GGGGGGGGGGGGGGGG",
    "GGGGGGGGgGGGGGGG",
    "GGGGGGGGGGGGGGGG",
    "GgGGGGGGGGGGGGGG",
    "GGGGGGGGGGGGGgGG",
    "GGGGGGGGGGGGGGGG",
    "GGGGGGgGGGGGGGGG",
    "GGGGGGGGGGGGGGGG",
    "GGGGGGGGGGGgGGGG",
    "GGGGGGGGGGGGGGGG"
  ], { G: "#2e6b34", g: "#3c8c44" });

  // Shrine Stone Tile (Japan background)
  make("shrine", [
    "SSSSSSSSSSSSSSSS",
    "sSSSSSSSSSSSSSSs",
    "sSSSsSSSSSSsSSSs",
    "SSSSSSSSSSSSSSSS",
    "dddddddddddddddd",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSsSSSSSSS",
    "SSsSSSSSSSSSSSsS",
    "dddddddddddddddd",
    "SSSSSSSSSSSSSSSS",
    "sSSSSSsSSSSSSSSs",
    "SSSSSSSSSSSSSSSS",
    "dddddddddddddddd",
    "SSSSSSSSsSSSSSSS",
    "SSSSsSSSSSSSSsSS",
    "dddddddddddddddd"
  ], { S: "#6d5b52", s: "#7d6b61", d: "#4a3c35" });
}

// --- SHARED PLAYER HELPER ---
function setupPlayer(scene, x, y) {
  scene.player = scene.physics.add.sprite(x, y, "hero");
  scene.player.setCollideWorldBounds(true);

  scene.facing = "down";
  scene.isAttacking = false;
  scene.invulnerable = false;

  scene.cursors = scene.input.keyboard.createCursorKeys();
  scene.spaceKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  scene.attackKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
  scene.invKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);

  // Top HUD Bar
  scene.add.rectangle(400, 22, 800, 44, 0x000000, 0.8).setDepth(10);
  scene.hudHearts = scene.add.text(16, 10, "", { fontSize: "20px", fill: "#ff4444" }).setDepth(11);
  scene.hudCoins = scene.add.text(180, 13, "", { fontSize: "16px", fill: "#ffdd55", fontFamily: "monospace" }).setDepth(11);
  scene.hudHint = scene.add.text(350, 14, "Arrows: Move | X: Slash | Space: Talk | I: Menu", {
    fontSize: "13px", fill: "#cccccc", fontFamily: "monospace"
  }).setDepth(11);
  updateHUD(scene);
}

function updateHUD(scene) {
  const full = "♥".repeat(saveData.hearts);
  const empty = "♡".repeat(Math.max(0, saveData.maxHearts - saveData.hearts));
  scene.hudHearts.setText(full + empty);
  scene.hudCoins.setText(`COINS: ${saveData.coins}`);
}

function handlePlayerMovement(scene, speed = 200) {
  if (scene.isAttacking) {
    scene.player.body.setVelocity(0);
    return;
  }
  scene.player.body.setVelocity(0);
  if (scene.cursors.left.isDown) { scene.player.body.setVelocityX(-speed); scene.facing = "left"; scene.player.setFlipX(true); }
  else if (scene.cursors.right.isDown) { scene.player.body.setVelocityX(speed); scene.facing = "right"; scene.player.setFlipX(false); }
  if (scene.cursors.up.isDown) { scene.player.body.setVelocityY(-speed); scene.facing = "up"; }
  else if (scene.cursors.down.isDown) { scene.player.body.setVelocityY(speed); scene.facing = "down"; }

  if (Phaser.Input.Keyboard.JustDown(scene.invKey)) {
    scene.scene.launch("InventoryScene", { from: scene.scene.key });
    scene.scene.pause();
  }
}

function handleSwordAttack(scene, targetsGroup) {
  if (Phaser.Input.Keyboard.JustDown(scene.attackKey) && !scene.isAttacking) {
    scene.isAttacking = true;

    const hasKatana = saveData.inventory.includes("Katana");
    const swordColor = hasKatana ? 0xff4444 : 0xe8f8f5;
    const reach = hasKatana ? 34 : 26;

    let ox = 0, oy = 0, w = 10, h = 10;
    if (scene.facing === "up")    { oy = -reach; w = 8; h = 32; }
    if (scene.facing === "down")  { oy = reach;  w = 8; h = 32; }
    if (scene.facing === "left")  { ox = -reach; w = 32; h = 8; }
    if (scene.facing === "right") { ox = reach;  w = 32; h = 8; }

    const slash = scene.add.rectangle(scene.player.x + ox, scene.player.y + oy, w, h, swordColor);
    scene.physics.add.existing(slash, true);

    if (targetsGroup) {
      scene.physics.overlap(slash, targetsGroup, (_, enemy) => {
        if (enemy.active) {
          enemy.hp -= hasKatana ? 2 : 1;
          enemy.setTint(0xffffff);
          scene.time.delayedCall(100, () => { if (enemy.active) enemy.clearTint(); });

          if (enemy.hp <= 0) {
            spawnDrop(scene, enemy.x, enemy.y);
            enemy.destroy();
          }
        }
      });
    }

    scene.time.delayedCall(150, () => {
      slash.destroy();
      scene.isAttacking = false;
    });
  }
}

function spawnDrop(scene, x, y) {
  const drop = scene.physics.add.sprite(x, y, "coin");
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
    if (!this.textures.exists("hero")) createPixelTextures(this);

    // Tiled Grass Background
    this.add.tileSprite(400, 300, 800, 600, "grass");
    setupPlayer(this, 400, 420);

    // Grand Sundial Pillar (Stone Wall)
    this.walls = this.physics.add.staticGroup();
    this.walls.add(this.add.rectangle(400, 120, 260, 28, 0x7f8c8d).setStrokeStyle(3, 0x2c3e50));
    this.add.text(320, 112, "GRAND SUNDIAL", { fontSize: "14px", fill: "#111", fontFamily: "monospace" });
    this.physics.add.collider(this.player, this.walls);

    // Dialog Box
    this.dialog = this.add.text(16, 540, "Welcome to the Grand Sundial Hub. Walk into a portal!", {
      fontSize: "15px", fill: "#fff", backgroundColor: "#000000dd", padding: { x: 10, y: 8 }, fontFamily: "monospace"
    });

    // Portals with glowing borders
    this.japanPortal = this.add.rectangle(200, 250, 56, 56, 0xc0392b).setStrokeStyle(4, 0xf1c40f);
    this.add.text(146, 198, "FEUDAL JAPAN", { fontSize: "13px", fill: "#fff", backgroundColor: "#00000099", fontFamily: "monospace" });
    this.physics.add.existing(this.japanPortal, true);

    this.vikingPortal = this.add.rectangle(600, 250, 56, 56, 0x3498db).setStrokeStyle(4, 0xaed6f1);
    this.add.text(552, 198, "VIKING FJORD", { fontSize: "13px", fill: "#fff", backgroundColor: "#00000099", fontFamily: "monospace" });
    this.physics.add.existing(this.vikingPortal, true);

    this.physics.add.overlap(this.player, this.japanPortal, () => {
      this.scene.start("JapanScene");
    });

    this.physics.add.overlap(this.player, this.vikingPortal, () => {
      if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.dialog.setText(saveData.storyFlags.japanBossDefeated
          ? "Viking Fjord unlocked!"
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
    // Tiled Shrine Stone Background
    this.add.tileSprite(400, 300, 800, 600, "shrine");
    setupPlayer(this, 400, 480);

    // Shrine Walls
    this.walls = this.physics.add.staticGroup();
    this.walls.add(this.add.rectangle(160, 320, 200, 24, 0x3b2a22).setStrokeStyle(3, 0x1c120d));
    this.walls.add(this.add.rectangle(640, 320, 200, 24, 0x3b2a22).setStrokeStyle(3, 0x1c120d));
    this.physics.add.collider(this.player, this.walls);

    this.dialog = this.add.text(16, 535, "Talk to the Samurai or press X to fight the Oni!", {
      fontSize: "15px", fill: "#fff", backgroundColor: "#000000dd", padding: { x: 10, y: 8 }, fontFamily: "monospace"
    });

    // Return Portal
    this.backPortal = this.add.rectangle(400, 580, 96, 20, 0x2e6b34).setStrokeStyle(2, 0xf1c40f);
    this.physics.add.existing(this.backPortal, true);
    this.physics.add.overlap(this.player, this.backPortal, () => {
      this.scene.start("HubScene");
    });

    // Samurai NPC Sprite
    this.npc = this.physics.add.sprite(150, 180, "samurai").setImmovable(true);
    this.add.text(118, 142, "SAMURAI", { fontSize: "12px", fill: "#ffdd55", backgroundColor: "#00000099", fontFamily: "monospace" });

    // Scroll Pickup Sprite
    if (!saveData.inventory.includes("Katana") && !saveData.inventory.includes("Scroll")) {
      this.scroll = this.physics.add.sprite(680, 180, "scroll").setImmovable(true);
      this.add.text(656, 148, "SCROLL", { fontSize: "12px", fill: "#fff", backgroundColor: "#00000099", fontFamily: "monospace" });
    }

    // Patrolling Oni Enemy Sprite
    this.enemies = this.physics.add.group();
    const oni = this.physics.add.sprite(420, 220, "oni");
    oni.hp = 2;
    oni.body.setVelocityX(95);
    oni.body.setBounce(1, 1);
    oni.body.setCollideWorldBounds(true);
    this.enemies.add(oni);

    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.overlap(this.player, this.enemies, () => damagePlayer(this, 1));
  }

  update() {
    handlePlayerMovement(this);
    handleSwordAttack(this, this.enemies);

    if (this.physics.overlap(this.player, this.npc) && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      if (saveData.quests.samuraiScroll === "not_started") {
        saveData.quests.samuraiScroll = "active";
        saveGame();
        this.dialog.setText("Samurai: Find my lost Scroll on the right!");
      } else if (saveData.quests.samuraiScroll === "active" && saveData.inventory.includes("Scroll")) {
        saveData.quests.samuraiScroll = "done";
        saveData.inventory = saveData.inventory.filter(i => i !== "Scroll");
        saveData.inventory.push("Katana");
        saveGame();
        this.dialog.setText("Samurai: Take the KATANA! It hits twice as hard.");
      } else if (saveData.quests.samuraiScroll === "done") {
        this.dialog.setText("Samurai: Your Katana can cut bamboo in the Pagoda!");
      } else {
        this.dialog.setText("Samurai: Bring me the Scroll over on the right.");
      }
    }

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
    this.add.rectangle(400, 300, 520, 340, 0x111111, 0.95).setStrokeStyle(4, 0xf1c40f);
    this.add.text(285, 155, "INVENTORY & QUESTS", { fontSize: "20px", fill: "#ffdd55", fontFamily: "monospace" });

    this.add.text(180, 210, `ITEMS:\n- ${saveData.inventory.join("\n- ")}`, { fontSize: "16px", fill: "#fff", fontFamily: "monospace" });
    this.add.text(180, 340, `QUESTS:\n- Samurai Scroll: ${saveData.quests.samuraiScroll}`, { fontSize: "16px", fill: "#88ff88", fontFamily: "monospace" });
    this.add.text(295, 420, "Press I to Close", { fontSize: "15px", fill: "#aaaaaa", fontFamily: "monospace" });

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
  pixelArt: true,
  physics: { default: "arcade" },
  scene: [HubScene, JapanScene, InventoryScene]
};

new Phaser.Game(config);
