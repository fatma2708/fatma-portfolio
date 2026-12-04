import {drawAvatar} from "./art";

export const AVATARS = [
  {id: "strawberry", name: "Strawberry", skin: "#ffdcc4", hair: "#7a4a32", style: "long", outfit: "#f472b6", outfitDark: "#e063a2", pants: "#7f9bd6", shoes: "#ffffff", accessory: "bow"},
  {id: "cocoa", name: "Cocoa", skin: "#8a5a3c", hair: "#2f2230", style: "bun", outfit: "#c4b5fd", outfitDark: "#a78bfa", pants: "#4a4e7a", shoes: "#ffffff", accessory: "none"},
  {id: "sunny", name: "Sunny", skin: "#d9a070", hair: "#f2c94c", style: "bob", outfit: "#ffe08a", outfitDark: "#f6c453", pants: "#7f9bd6", shoes: "#ffffff", accessory: "glasses"},
  {id: "mint", name: "Mint", skin: "#f2c29b", hair: "#4fd1c5", style: "short", outfit: "#a7f3d0", outfitDark: "#6ee7b7", pants: "#5b6ca8", shoes: "#ffffff", accessory: "ears"},
  {id: "peach", name: "Peach", skin: "#ffe5d6", hair: "#e8833a", style: "long", outfit: "#fdba74", outfitDark: "#fb923c", pants: "#7f9bd6", shoes: "#ffffff", accessory: "none"},
  {id: "midnight", name: "Midnight", skin: "#c9966b", hair: "#2a2438", style: "short", outfit: "#4a4e7a", outfitDark: "#3b3f66", pants: "#2f3150", shoes: "#f9a8c9", accessory: "headphones"},
  {id: "lilac", name: "Lilac", skin: "#ffe9de", hair: "#b79cf0", style: "bob", outfit: "#ffffff", outfitDark: "#e9defe", pants: "#7f9bd6", shoes: "#ffffff", accessory: "bow"},
  {id: "cherry", name: "Cherry", skin: "#7a4a30", hair: "#8a1c3c", style: "long", outfit: "#fb7185", outfitDark: "#e11d48", pants: "#4a4e7a", shoes: "#ffffff", accessory: "ears"}
];

const cache = {};

export function avatarPreview(index) {
  if (!cache[index]) {
    cache[index] = drawAvatar(AVATARS[index], "down", 0).toDataURL();
  }
  return cache[index];
}
