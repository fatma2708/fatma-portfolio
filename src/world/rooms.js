/* The three rooms, as plain data. Coordinates are pixels in a 320x224 world;
 * (x, y) is the bottom-centre of a sprite, which is also what it is depth-sorted by. */

const modal = (id) => ({type: "modal", id});

export const ROOMS = {
  office: {
    theme: "office",
    floor: "floorWood",
    wall: "wallOffice",
    wallH: 48,
    spawns: {default: {x: 150, y: 156}, fromLiving: {x: 288, y: 78}},
    doors: [{x: 288, y: 56, w: 18, h: 12, to: "living", spawn: "fromOffice", label: "Living room"}],
    cats: [{id: "luna", x: 62, y: 201, state: "sleep", depth: 215}],
    objects: [
      {tex: "bookshelf", x: 32, y: 58, solid: {w: 34, h: 12}, interact: {at: [32, 72], r: 26, hint: "Browse the bookshelf", action: modal("skills")}},
      {tex: "window", x: 82, y: 42},
      {tex: "corkboard", x: 130, y: 44, interact: {at: [130, 60], r: 28, hint: "Check the project board", action: modal("projects")}},
      {tex: "calendar", x: 174, y: 42, interact: {at: [174, 60], r: 26, hint: "Book a call with Fatma", action: modal("booking")}},
      {tex: "window", x: 214, y: 42},
      {tex: "door", x: 288, y: 48},
      {tex: "lamp", x: 246, y: 76, solid: {w: 8, h: 5}, glow: {x: 246, y: 62}},
      {tex: "rugOffice", x: 94, y: 180, depth: 1},
      {tex: "chair", x: 150, y: 124, depth: 101},
      {tex: "deskSetup", x: 150, y: 102, solid: {w: 48, h: 26}, interact: {at: [150, 116], r: 30, hint: "Sit at Fatma's desk", action: modal("cv")}},
      {tex: "npc_down_0", x: 208, y: 108, npc: true, solid: {w: 8, h: 5}, shadow: true, interact: {at: [208, 108], r: 26, hint: "Talk to F.A.I.", action: modal("npc")}},
      {tex: "plant", x: 18, y: 208, solid: {w: 10, h: 6}, shadow: true},
      {tex: "plantBig", x: 300, y: 208, solid: {w: 12, h: 6}, shadow: true},
      {tex: "catBed", x: 62, y: 206, depth: 2},
      {tex: "sparkle0", x: 268, y: 186, secret: "office", interact: {at: [268, 186], r: 20, hint: "Something is sparkling…"}}
    ]
  },

  living: {
    theme: "living",
    floor: "floorChecker",
    wall: "wallLiving",
    wallH: 48,
    spawns: {default: {x: 150, y: 196}, fromOffice: {x: 36, y: 78}, fromGarden: {x: 160, y: 192}},
    doors: [
      {x: 36, y: 56, w: 18, h: 12, to: "office", spawn: "fromLiving", label: "Office"},
      {x: 160, y: 216, w: 32, h: 8, to: "garden", spawn: "fromLiving", label: "Garden"}
    ],
    cats: [{id: "biscuit", x: 100, y: 172, state: "sit"}],
    objects: [
      {tex: "door", x: 36, y: 48},
      {tex: "window", x: 90, y: 42},
      {tex: "certWall", x: 144, y: 46, interact: {at: [144, 62], r: 36, hint: "See the certifications", action: modal("certificates")}},
      {tex: "photoFrames", x: 214, y: 46, interact: {at: [214, 62], r: 30, hint: "Look at the photo wall", action: modal("photos")}},
      {tex: "window", x: 268, y: 42},
      {tex: "lamp", x: 238, y: 98, solid: {w: 8, h: 5}, glow: {x: 238, y: 84}},
      {tex: "recordTable", x: 286, y: 94, solid: {w: 22, h: 10}, interact: {at: [286, 106], r: 26, hint: "Spin a record", action: {type: "record"}}},
      {tex: "rugLiving", x: 150, y: 182, depth: 1},
      {tex: "sofa", x: 150, y: 122, solid: {w: 56, h: 16}, shadow: true},
      {tex: "coffeeTable", x: 150, y: 160, solid: {w: 28, h: 8}},
      {tex: "plant", x: 18, y: 208, solid: {w: 10, h: 6}, shadow: true},
      {tex: "plantBig", x: 300, y: 208, solid: {w: 12, h: 6}, shadow: true},
      {tex: "doormat", x: 160, y: 218, depth: 1},
      {tex: "sparkle0", x: 38, y: 150, secret: "living", interact: {at: [38, 150], r: 20, hint: "Something is sparkling…"}}
    ]
  },

  garden: {
    theme: "garden",
    floor: "floorGrass",
    wall: "hedge",
    wallH: 40,
    spawns: {default: {x: 160, y: 78}, fromLiving: {x: 160, y: 78}},
    doors: [{x: 160, y: 46, w: 22, h: 10, to: "living", spawn: "fromGarden", label: "Living room"}],
    cats: [{id: "mochi", x: 132, y: 152, state: "sit"}],
    objects: [
      {tex: "gate", x: 160, y: 40},
      {tex: "treeCherry", x: 56, y: 126, solid: {w: 10, h: 6}, shadow: true},
      {tex: "treeGreen", x: 268, y: 134, solid: {w: 10, h: 6}, shadow: true},
      {tex: "bench", x: 228, y: 102, solid: {w: 36, h: 10}, shadow: true},
      {tex: "mailbox", x: 108, y: 106, solid: {w: 8, h: 6}, shadow: true, interact: {at: [108, 118], r: 28, hint: "Leave a note or a gift", action: modal("mailbox")}},
      {tex: "bush", x: 22, y: 76, solid: {w: 16, h: 6}},
      {tex: "bush", x: 300, y: 74, solid: {w: 16, h: 6}},
      {tex: "bush", x: 252, y: 66, solid: {w: 16, h: 6}},
      {tex: "flowers1", x: 132, y: 168},
      {tex: "flowers2", x: 206, y: 178},
      {tex: "flowers2", x: 92, y: 198},
      {tex: "flowers1", x: 246, y: 202},
      {tex: "flowers1", x: 40, y: 186},
      {tex: "flowers2", x: 178, y: 148},
      {tex: "sparkle0", x: 76, y: 158, secret: "garden", interact: {at: [76, 158], r: 20, hint: "Something is sparkling…"}}
    ]
  }
};
