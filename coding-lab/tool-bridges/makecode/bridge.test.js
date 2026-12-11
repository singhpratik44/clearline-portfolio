const assert = require("node:assert/strict");
const { decodeShare, makeCodeSource } = require("./makecode-bridge.js");

function share(title, tiles) {
  const payload = Buffer.from(JSON.stringify({ v: 1, title, tiles }), "utf8")
    .toString("base64url");
  return "https://singhpratik44.github.io/clearline-portfolio/coding-lab/game-creator/#level=" + payload;
}

const relaxed = "0".repeat(98) + "30";
const trapped = Array(100).fill("0");
trapped[22] = "2";
trapped[12] = trapped[21] = trapped[23] = trapped[32] = "1";
trapped[99] = "3";

const relaxedPayload = decodeShare(share("Quiet Walk", relaxed));
assert.equal(relaxedPayload.title, "Quiet Walk");
assert.equal(relaxedPayload.tiles, relaxed);
const relaxedCode = makeCodeSource(relaxedPayload);
assert.match(relaxedCode, /Level: Quiet Walk/);
assert.match(relaxedCode, /hex`0a000a00/);
assert.match(relaxedCode, /const REQUIRE_ALL_COINS = true/);
assert.equal((relaxedCode.match(/03/g) || []).length >= 1, true);

const trappedCode = makeCodeSource(share("Trapped Treasure", trapped.join("")));
assert.match(trappedCode, /Level: Trapped Treasure/);
assert.match(trappedCode, /scene\.onOverlapTile\(SpriteKind\.Player, myTiles\.coin/);
assert.match(trappedCode, /2 2 2/);

assert.throws(() => decodeShare("not-a-level"), /readable/);
assert.throws(() => decodeShare(share("Bad", "0".repeat(99))), /exactly 100/);
console.log("MakeCode bridge tests passed: relaxed maze, trapped treasure, and invalid inputs.");
