(function (root) {
  "use strict";

  function decodeBase64Url(value) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padding = "=".repeat((4 - normalized.length % 4) % 4);
    if (typeof atob === "function") return atob(normalized + padding);
    return Buffer.from(normalized + padding, "base64").toString("binary");
  }

  function decodeShare(input) {
    const raw = String(input || "").trim();
    const marker = "#level=";
    const encoded = raw.includes(marker) ? raw.slice(raw.indexOf(marker) + marker.length) : raw;
    if (!encoded) throw new Error("Paste a Game Creator share link first.");
    let payload;
    try {
      payload = JSON.parse(decodeBase64Url(encoded));
    } catch (error) {
      throw new Error("That link does not contain a readable Game Creator level.");
    }
    if (!payload || payload.v !== 1 || typeof payload.tiles !== "string" || !/^[0-3]{100}$/.test(payload.tiles)) {
      throw new Error("This bridge supports version 1 Game Creator levels with exactly 100 tiles.");
    }
    if (payload.tiles[0] !== "0") throw new Error("The start tile at row 1, column 1 must be open.");
    return { v: 1, title: String(payload.title || "My APERTURE Maze").slice(0, 60), tiles: payload.tiles };
  }

  function image(rows) {
    return "img`\n" + rows.map(row => "        " + row).join("\n") + "\n    `";
  }

  function solid(color) {
    return Array(16).fill(Array(16).fill(color).join(" "));
  }

  function makeCodeSource(payload) {
    const level = typeof payload === "string" ? decodeShare(payload) : payload;
    const tileBytes = Array.from(level.tiles, value => "0" + value).join("");
    const wallRows = [];
    for (let row = 0; row < 10; row++) {
      wallRows.push(Array.from(level.tiles.slice(row * 10, row * 10 + 10), value => value === "1" ? "2" : ".").join(" "));
    }
    const open = image(solid("1"));
    const wall = image(solid("c"));
    const coin = image(Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => {
      const dx = x - 7.5, dy = y - 7.5;
      return dx * dx + dy * dy < 35 ? "5" : ".";
    }).join(" ")));
    const finish = image(Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) =>
      x < 3 || (x > 2 && x < 13 && y > 1 && y < 9) ? (x < 3 ? "f" : "2") : "."
    ).join(" ")));
    const player = image(Array.from({ length: 12 }, (_, y) => Array.from({ length: 12 }, (_, x) =>
      x === 0 || x === 11 || y === 0 || y === 11 ? "7" : "9"
    ).join(" ")));
    const safeTitle = level.title.replace(/\*\//g, "* /").replace(/[\r\n]+/g, " ");

    return `// APERTURE Game Creator → MakeCode Arcade\n// Level: ${safeTitle}\n// Transferred: the exact 10×10 tile layout and collect-all-coins rule.\n// Rebuilt here: artwork, controls, collision, scoring, and the ending.\n\nnamespace myTiles {\n    //% blockIdentity=images._tile\n    export const open = ${open}\n    //% blockIdentity=images._tile\n    export const wall = ${wall}\n    //% blockIdentity=images._tile\n    export const coin = ${coin}\n    //% blockIdentity=images._tile\n    export const finish = ${finish}\n}\n\nconst REQUIRE_ALL_COINS = true\nlet totalCoins = 0\n\ntiles.setTilemap(tiles.createTilemap(\n    hex\`0a000a00${tileBytes}\`,\n    ${image(wallRows)},\n    [myTiles.open, myTiles.wall, myTiles.coin, myTiles.finish],\n    TileScale.Sixteen\n))\n\nlet player = sprites.create(${player}, SpriteKind.Player)\ntiles.placeOnTile(player, tiles.getTileLocation(0, 0))\ncontroller.moveSprite(player, 80, 80)\nscene.cameraFollowSprite(player)\ninfo.setScore(0)\ntotalCoins = tiles.getTilesByType(myTiles.coin).length\n\nscene.onOverlapTile(SpriteKind.Player, myTiles.coin, function (sprite, location) {\n    tiles.setTileAt(location, myTiles.open)\n    info.changeScoreBy(1)\n})\n\nscene.onOverlapTile(SpriteKind.Player, myTiles.finish, function (sprite, location) {\n    if (!REQUIRE_ALL_COINS || info.score() === totalCoins) {\n        game.over(true)\n    } else {\n        game.showLongText("Find the remaining treasure, or change REQUIRE_ALL_COINS to false.", DialogLayout.Bottom)\n    }\n})\n`;
  }

  const api = { decodeShare, makeCodeSource };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ApertureMakeCodeBridge = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
