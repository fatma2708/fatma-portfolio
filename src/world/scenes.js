import Phaser from "phaser";
import {W, H, buildWorldTextures, drawAvatar, drawCat, NPC_LOOK} from "./art";
import {ROOMS} from "./rooms";
import {CATS} from "./content";
import {Cat} from "./cat";

const SPEED = 64;

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    const bridge = this.registry.get("bridge");
    const add = (key, canvas) => {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
    };

    Object.entries(buildWorldTextures()).forEach(([key, canvas]) => add(key, canvas));

    ["down", "up", "right"].forEach((dir) => {
      [0, 1, 2].forEach((f) => {
        add(`me_${dir}_${f}`, drawAvatar(bridge.avatar, dir, f));
        add(`npc_${dir}_${f}`, drawAvatar(NPC_LOOK, dir, f));
      });
      this.anims.create({
        key: `me_walk_${dir}`,
        frames: [1, 0, 2, 0].map((f) => ({key: `me_${dir}_${f}`})),
        frameRate: 7,
        repeat: -1
      });
    });

    Object.entries(CATS).forEach(([id, cat]) => {
      add(`cat_${id}_walk0`, drawCat(cat.look, "walk", 0));
      add(`cat_${id}_walk1`, drawCat(cat.look, "walk", 1));
      add(`cat_${id}_sit`, drawCat(cat.look, "sit"));
      add(`cat_${id}_sleep`, drawCat(cat.look, "sleep"));
    });

    this.scene.start("Room", {room: bridge.startRoom || "office", spawn: "default"});
  }
}

export class RoomScene extends Phaser.Scene {
  constructor() {
    super("Room");
  }

  init(data) {
    this.roomKey = data.room || "office";
    this.spawn = data.spawn || "default";
  }

  create() {
    const bridge = this.registry.get("bridge");
    this.bridge = bridge;
    const room = ROOMS[this.roomKey];
    this.room = room;
    this.transitioning = false;
    this.solids = [];
    this.items = [];
    this.cats = [];
    this.stepT = 0;
    this.facing = "down";
    this.wasModal = false;
    this.captureOn = true;

    bridge.setRoom(this.roomKey);
    bridge.audio.setTheme(room.theme);

    const wallH = room.wallH;
    this.physics.world.setBounds(10, wallH + 2, W - 20, H - wallH - 5);
    this.add.tileSprite(0, wallH, W, H - wallH, room.floor).setOrigin(0, 0).setDepth(0);
    this.add.tileSprite(0, 0, W, wallH, room.wall).setOrigin(0, 0).setDepth(0);

    room.objects.forEach((o) => this.addObject(o));

    const sp = room.spawns[this.spawn] || room.spawns.default;
    this.pShadow = this.add.image(sp.x, sp.y - 1, "shadow").setDisplaySize(16, 6);
    this.player = this.physics.add.sprite(sp.x, sp.y, "me_down_0").setOrigin(0.5, 1);
    this.player.body.setSize(8, 4).setOffset(4, 19);
    this.player.setCollideWorldBounds(true);
    if (this.solids.length) this.physics.add.collider(this.player, this.solids);

    this.doorZones = room.doors.map((d) => {
      const zone = this.add.zone(d.x, d.y, d.w, d.h);
      this.physics.add.existing(zone, true);
      this.physics.add.overlap(this.player, zone, () => this.goTo(d));
      this.items.push({x: d.x, y: d.y + 6, r: 38, hint: `Go to the ${d.label.toLowerCase()}`, passive: true});
      return zone;
    });

    room.cats.forEach((def) => this.cats.push(new Cat(this, def, this.solids)));

    this.marker = this.add.image(0, 0, "marker").setDepth(9999).setVisible(false);

    this.keys = this.input.keyboard.addKeys({
      left: "LEFT",
      right: "RIGHT",
      up: "UP",
      down: "DOWN",
      a: "A",
      d: "D",
      w: "W",
      s: "S",
      e: "E",
      space: "SPACE"
    });

    this.cameras.main.fadeIn(260, 255, 228, 240);
    this.near = null;
  }

  addObject(o) {
    const bridge = this.bridge;
    if (o.secret && bridge.secrets.has(o.secret)) return;

    const img = this.add.image(o.x, o.y, o.tex).setOrigin(0.5, 1).setDepth(o.depth !== undefined ? o.depth : o.y);

    if (o.shadow) {
      this.add.image(o.x, o.y - 1, "shadow").setDisplaySize(Math.min(img.width * 0.8, 40), 7).setDepth(2);
    }

    if (o.solid) {
      const zone = this.add.zone(o.x, o.y - o.solid.h / 2, o.solid.w, o.solid.h);
      this.physics.add.existing(zone, true);
      this.solids.push(zone);
    }

    if (o.glow) {
      const glow = this.add.image(o.glow.x, o.glow.y, "glow").setDepth(3).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      this.tweens.add({targets: glow, alpha: 0.5, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut"});
    }

    if (o.npc) {
      this.tweens.add({targets: img, y: o.y - 1, yoyo: true, repeat: -1, duration: 800, ease: "Sine.easeInOut"});
      const bubble = this.add.image(o.x + 2, o.y - 32, "dots").setDepth(9000);
      this.tweens.add({targets: bubble, y: bubble.y - 2, yoyo: true, repeat: -1, duration: 700, ease: "Sine.easeInOut"});
    }

    if (o.secret) {
      let flip = false;
      const blink = this.time.addEvent({
        delay: 380,
        loop: true,
        callback: () => {
          flip = !flip;
          img.setTexture(flip ? "sparkle1" : "sparkle0");
        }
      });
      const bob = this.tweens.add({targets: img, y: o.y - 3, yoyo: true, repeat: -1, duration: 900, ease: "Sine.easeInOut"});
      // A timer firing on a destroyed sprite throws inside Phaser's loop and freezes the whole game.
      img.once("destroy", () => {
        blink.remove(false);
        bob.stop();
      });
    }

    if (o.interact) {
      this.items.push({
        x: o.interact.at[0],
        y: o.interact.at[1],
        r: o.interact.r,
        hint: o.interact.hint,
        action: o.interact.action,
        secretId: o.secret,
        sprite: img,
        mx: o.x,
        my: Math.max(8, o.y - img.height - 4)
      });
    }
  }

  goTo(door) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.player.setVelocity(0, 0);
    this.bridge.audio.sfx("door");
    this.cameras.main.fadeOut(220, 255, 228, 240);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.restart({room: door.to, spawn: door.spawn});
    });
  }

  activate(it) {
    const bridge = this.bridge;
    if (it.cat) {
      it.cat.pet();
      return;
    }
    if (it.secretId) {
      bridge.audio.sfx("secret");
      bridge.foundSecret(it.secretId);
      if (it.sprite) it.sprite.destroy();
      this.items = this.items.filter((i) => i !== it);
      return;
    }
    if (!it.action) return;
    if (it.action.type === "modal") {
      bridge.audio.sfx("pop");
      bridge.openModal(it.action.id);
    } else if (it.action.type === "record") {
      bridge.audio.shuffle();
      bridge.audio.sfx("click");
      bridge.toast("♪ New vibe loading…");
      const img = this.add.image(it.x, it.y - 34, "note").setDepth(9500);
      this.tweens.add({targets: img, y: img.y - 16, alpha: 0, duration: 1100, onComplete: () => img.destroy()});
    }
  }

  update(time, delta) {
    const b = this.bridge;
    const p = this.player;
    const kb = this.input.keyboard;

    // While a window is open Phaser must stop swallowing keys (A, D, E, Space...)
    // so the visitor can type; when it closes, forget any key that was held.
    if (this.captureOn === b.modalOpen) {
      this.captureOn = !b.modalOpen;
      if (this.captureOn) kb.enableGlobalCapture();
      else kb.disableGlobalCapture();
    }
    if (this.wasModal && !b.modalOpen) kb.resetKeys();
    this.wasModal = b.modalOpen;

    let vx = 0;
    let vy = 0;
    const locked = b.modalOpen || this.transitioning;
    if (!locked) {
      const k = this.keys;
      const i = b.input;
      if (k.left.isDown || k.a.isDown || i.left) vx -= 1;
      if (k.right.isDown || k.d.isDown || i.right) vx += 1;
      if (k.up.isDown || k.w.isDown || i.up) vy -= 1;
      if (k.down.isDown || k.s.isDown || i.down) vy += 1;
    }

    if (vx || vy) {
      const len = Math.hypot(vx, vy);
      p.setVelocity((vx / len) * SPEED, (vy / len) * SPEED);
      this.facing = Math.abs(vx) >= Math.abs(vy) ? (vx < 0 ? "left" : "right") : vy < 0 ? "up" : "down";
      const dir = this.facing === "left" ? "right" : this.facing;
      p.setFlipX(this.facing === "left");
      p.anims.play(`me_walk_${dir}`, true);
      this.stepT += delta;
      if (this.stepT > 270) {
        this.stepT = 0;
        b.audio.sfx("step", this.room.theme === "garden" ? "garden" : "");
      }
    } else {
      p.setVelocity(0, 0);
      p.anims.stop();
      p.setTexture(`me_${this.facing === "left" ? "right" : this.facing}_0`);
      this.stepT = 200;
    }

    p.setDepth(p.y);
    this.pShadow.setPosition(p.x, p.y - 1).setDepth(p.y - 0.5);

    this.cats.forEach((c) => c.update(time, delta, p));

    const candidates = this.items.concat(
      this.cats.map((c) => ({
        cat: c,
        x: c.sprite.x,
        y: c.sprite.y - 3,
        r: 22,
        hint: `Pet ${c.name}`,
        mx: c.sprite.x,
        my: c.sprite.y - 26
      }))
    );
    let best = null;
    let bestD = Infinity;
    let passive = null;
    let passiveD = Infinity;
    candidates.forEach((it) => {
      const d = Phaser.Math.Distance.Between(p.x, p.y, it.x, it.y);
      if (d > it.r) return;
      if (it.passive) {
        if (d < passiveD) {
          passive = it;
          passiveD = d;
        }
      } else if (d < bestD) {
        best = it;
        bestD = d;
      }
    });
    const target = locked ? null : best || passive;
    if (target !== this.near) {
      this.near = target;
      b.setHint(target ? target.hint : "", !!(target && !target.passive));
    }
    if (best && !locked) {
      this.marker.setVisible(true).setPosition(best.mx !== undefined ? best.mx : best.x, (best.my !== undefined ? best.my : best.y - 20) + Math.sin(time / 180) * 1.5);
    } else {
      this.marker.setVisible(false);
    }

    const pressed =
      Phaser.Input.Keyboard.JustDown(this.keys.e) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      b.input.action;
    b.input.action = false;
    if (pressed && best && !locked) this.activate(best);
  }
}
