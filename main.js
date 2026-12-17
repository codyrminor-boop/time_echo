// --- SAVE STATE (Remembers progress automatically in the browser) ---
const defaultSave = {
  hearts: 3,
  maxHearts: 3,
  inventory: [],
  quests: {
    samuraiScroll: "not_started" // "not_started" -> "active" -> "done"
  }
};

let saveData = JSON.parse(localStorage.getItem("timeEchoSave")) || defaultSave;
function saveGame() {
  localStorage.setItem("timeEchoSave", JSON.stringify(saveData));
}

// --- SCENE 1: CENTRAL TIME HUB ---
class HubScene extends Phaser.Scene {
  constructor() {
    super("HubScene");
  }

  create() {
    this.cameras.main.setBackgroundColor("#2d5a27"); // Classic grass green

    // UI Text
    this.add.text(16, 16, "CENTRAL HUB - Arrow Keys to Move | SPACE to Interact", {
      fontSize: "16px", fill: "#ffffff", backgroundColor: "#000000aa"
    });
    this.statusText = this.add.text(16, 44, this.getStatusLine(), {
      fontSize: "14px", fill: "#ffdd55", backgroundColor: "#000000aa"
    });

    // Player (Blue square hero)
    this.player = this.add.rectangle(400, 400, 28, 28, 0x3399ff);
    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);

    // Feudal Japan Portal (Red/Gold glowing pad)
    this.japanPortal = this.add.rectangle(200, 200, 60, 60, 0xcc3333);
    this.add.text(152, 145, "FEUDAL JAPAN", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.japanPortal, true);

    // Icy Viking Portal (Light Blue pad - locked placeholder for now)
    this.vikingPortal = this.add.rectangle(600, 200, 60, 60, 0x66ccff);
    this.add.text(558, 145, "VIKING FJORD", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.vikingPortal, true);

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Enter Japan Portal
    this.physics.add.overlap(this.player, this.japanPortal, () => {
      this.scene.start("JapanScene");
    });

    // Check Viking Portal
    this.physics.add.overlap(this.player, this.vikingPortal, () => {
      if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
        this.statusText.setText("Portal locked! Defeat the Feudal Japan region first.");
      }
    });
  }

  getStatusLine() {
    const items = saveData.inventory.length ? saveData.inventory.join(", ") : "None";
    return `Items: ${items} | Samurai Quest: ${saveData.quests.samuraiScroll}`;
  }

  update() {
    const speed = 200;
    this.player.body.setVelocity(0);
    if (this.cursors.left.isDown) this.player.body.setVelocityX(-speed);
    if (this.cursors.right.isDown) this.player.body.setVelocityX(speed);
    if (this.cursors.up.isDown) this.player.body.setVelocityY(-speed);
    if (this.cursors.down.isDown) this.player.body.setVelocityY(speed);
  }
}

// --- SCENE 2: FEUDAL JAPAN ERA ---
class JapanScene extends Phaser.Scene {
  constructor() {
    super("JapanScene");
  }

  create() {
    this.cameras.main.setBackgroundColor("#6b4f4f"); // Bamboo shrine tone

    this.add.text(16, 16, "FEUDAL JAPAN ERA - Press SPACE near NPC/Items", {
      fontSize: "16px", fill: "#ffffff", backgroundColor: "#000000aa"
    });
    this.dialog = this.add.text(16, 520, "Walk to the Samurai (Yellow) to get a sidequest!", {
      fontSize: "15px", fill: "#fff", backgroundColor: "#000000cc", padding: { x: 10, y: 10 }
    });

    // Player
    this.player = this.add.rectangle(400, 460, 28, 28, 0x3399ff);
    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);

    // Return Portal to Hub
    this.backPortal = this.add.rectangle(400, 560, 80, 20, 0x2d5a27);
    this.physics.add.existing(this.backPortal, true);
    this.physics.add.overlap(this.player, this.backPortal, () => {
      this.scene.start("HubScene");
    });

    // Samurai NPC (Yellow)
    this.npc = this.add.rectangle(220, 240, 30, 30, 0xffcc00);
    this.add.text(185, 205, "Samurai NPC", { fontSize: "12px", fill: "#fff" });
    this.physics.add.existing(this.npc, true);

    // Lost Scroll (White pickup - spawns if not yet collected)
    if (!saveData.inventory.includes("Katana")) {
      this.scroll = this.add.rectangle(620, 220, 20, 20, 0xffffff);
      this.add.text(590, 195, "Scroll", { fontSize: "12px", fill: "#fff" });
      this.physics.add.existing(this.scroll, true);
    }

    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  update() {
    const speed = 200;
    this.player.body.setVelocity(0);
    if (this.cursors.left.isDown) this.player.body.setVelocityX(-speed);
    if (this.cursors.right.isDown) this.player.body.setVelocityX(speed);
    if (this.cursors.up.isDown) this.player.body.setVelocityY(-speed);
    if (this.cursors.down.isDown) this.player.body.setVelocityY(speed);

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
        this.dialog.setText("Samurai: You found it! Take this KATANA as your reward!");
      } else if (saveData.quests.samuraiScroll === "done") {
        this.dialog.setText("Samurai: The Katana will help you clear the Bamboo Dungeon!");
      } else {
        this.dialog.setText("Samurai: Bring me the white Scroll over there.");
      }
    }

    // Pick up Scroll
    if (this.scroll && this.physics.overlap(this.player, this.scroll) && Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      saveData.inventory.push("Scroll");
      saveGame();
      this.scroll.destroy();
      this.scroll = null;
      this.dialog.setText("You found the Lost Scroll! Bring it back to the Samurai.");
    }
  }
}

// --- GAME CONFIG ---
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  physics: { default: "arcade" },
  scene: [HubScene, JapanScene]
};

new Phaser.Game(config);
