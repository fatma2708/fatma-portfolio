import Phaser from "phaser";
import {CATS, CAT_LINES} from "./content";
import {W, H} from "./art";

const dist = Phaser.Math.Distance.Between;

/* A cat is a tiny state machine: sleep | sit | walk | follow. */
export class Cat {
  constructor(scene, def, solids) {
    this.scene = scene;
    this.id = def.id;
    this.info = CATS[def.id];
    this.depthOverride = def.depth;
    this.roamTop = scene.room.wallH + 14;

    const sp = scene.physics.add.sprite(def.x, def.y, `cat_${def.id}_sit`).setOrigin(0.5, 1);
    sp.body.setSize(8, 4).setOffset(7, 11);
    sp.setCollideWorldBounds(true);
    if (solids.length) scene.physics.add.collider(sp, solids);
    this.sprite = sp;
    this.shadow = scene.add.image(def.x, def.y - 1, "shadow").setDisplaySize(18, 6);

    this.frame = 0;
    this.frameT = 0;
    this.moveCheckT = 0;
    this.lastPos = {x: def.x, y: def.y};
    this.stuck = 0;
    this.lastMeow = 0;
    this.zzz = null;
    this.setState(def.state || "sit");
  }

  get name() {
    return this.info.name;
  }

  setState(state) {
    const sp = this.sprite;
    this.state = state;
    this.t = 0;
    this.stuck = 0;
    if (this.zzz && state !== "sleep") {
      this.zzz.destroy();
      this.zzz = null;
    }
    if (state === "sleep") {
      sp.setVelocity(0, 0);
      sp.setTexture(`cat_${this.id}_sleep`);
      this.dur = Infinity;
      this.zzz = this.scene.add.image(sp.x + 8, sp.y - 14, "zzz").setDepth(9000);
      this.scene.tweens.add({targets: this.zzz, y: sp.y - 22, alpha: {from: 1, to: 0.2}, duration: 1400, repeat: -1, ease: "Sine.easeInOut"});
    } else if (state === "sit") {
      sp.setVelocity(0, 0);
      sp.setTexture(`cat_${this.id}_sit`);
      this.dur = Phaser.Math.Between(1200, 3200);
    } else if (state === "walk") {
      const tx = Phaser.Math.Clamp(sp.x + Phaser.Math.Between(-80, 80), 18, W - 18);
      const ty = Phaser.Math.Clamp(sp.y + Phaser.Math.Between(-50, 50), this.roamTop, H - 14);
      this.target = {x: tx, y: ty};
      this.dur = Phaser.Math.Between(2500, 5000);
    } else if (state === "follow") {
      this.dur = Phaser.Math.Between(4000, 7000);
    }
  }

  emote(key, dx = 0, delay = 0) {
    const s = this.scene;
    const sp = this.sprite;
    s.time.delayedCall(delay, () => {
      if (!sp.active) return;
      const img = s.add.image(sp.x + dx, sp.y - 18, key).setDepth(9500);
      s.tweens.add({targets: img, y: img.y - 12, alpha: 0, duration: 900, onComplete: () => img.destroy()});
    });
  }

  pet() {
    const bridge = this.scene.bridge;
    if (this.state !== "sleep") {
      this.setState("sit");
      this.dur = 3000;
    }
    bridge.audio.sfx("purr");
    this.emote("heart", -6);
    this.emote("heart", 6, 260);
    this.emote("heart", 0, 520);
    bridge.toast(`${this.name}: ${CAT_LINES[Phaser.Math.Between(0, CAT_LINES.length - 1)]}`);
  }

  decide(player) {
    const r = Math.random();
    const d = dist(player.x, player.y, this.sprite.x, this.sprite.y);
    if (d < 120 && r < 0.3) this.setState("follow");
    else if (r < 0.7) this.setState("walk");
    else this.setState("sit");
  }

  update(time, delta, player) {
    const sp = this.sprite;
    this.t += delta;
    const sleeping = this.state === "sleep";
    sp.setDepth(sleeping && this.depthOverride ? this.depthOverride : sp.y);
    this.shadow.setPosition(sp.x, sp.y - 1).setDepth(sleeping && this.depthOverride ? this.depthOverride - 1 : sp.y - 0.5);
    this.shadow.setVisible(!sleeping);

    const near = dist(player.x, player.y, sp.x, sp.y);
    if (!sleeping && near < 56 && time - this.lastMeow > 6000 && Math.random() < 0.004) {
      this.lastMeow = time;
      this.scene.bridge.audio.sfx("meow", this.info.pitch);
    }

    if (this.state === "sit") {
      if (this.t > this.dur) this.decide(player);
      return;
    }
    if (sleeping) return;

    let target = this.target;
    let speed = 22;
    if (this.state === "follow") {
      target = {x: player.x - Math.sign(player.x - sp.x) * 16, y: player.y};
      speed = 34;
      if (near < 24) {
        this.setState("sit");
        return;
      }
    }
    const dx = target.x - sp.x;
    const dy = target.y - sp.y;
    const d = Math.hypot(dx, dy);
    if (d < 4 || this.t > this.dur) {
      this.setState("sit");
      return;
    }
    sp.setVelocity((dx / d) * speed, (dy / d) * speed);
    sp.setFlipX(dx < 0);

    this.frameT += delta;
    if (this.frameT > 190) {
      this.frameT = 0;
      this.frame = this.frame ? 0 : 1;
      sp.setTexture(`cat_${this.id}_walk${this.frame}`);
    }

    this.moveCheckT += delta;
    if (this.moveCheckT > 500) {
      this.moveCheckT = 0;
      const moved = dist(sp.x, sp.y, this.lastPos.x, this.lastPos.y);
      this.lastPos = {x: sp.x, y: sp.y};
      this.stuck = moved < 2 ? this.stuck + 1 : 0;
      if (this.stuck >= 2) this.setState("sit");
    }
  }
}
