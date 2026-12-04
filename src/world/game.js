import Phaser from "phaser";
import {W, H} from "./art";
import {BootScene, RoomScene} from "./scenes";

/* Creates the Phaser game inside `parent`. `bridge` is the small object React
 * and the game use to talk to each other (input flags, modal/hint callbacks, audio). */
export function createGame(parent, bridge) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: W,
    height: H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#fbe3ee",
    banner: false,
    audio: {noAudio: true},
    scale: {mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH},
    physics: {default: "arcade", arcade: {gravity: {y: 0}, debug: false}},
    callbacks: {preBoot: (g) => g.registry.set("bridge", bridge)},
    scene: [BootScene, RoomScene]
  });
  return game;
}
