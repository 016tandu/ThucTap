import {
  WS_EVENTS,
  TileType,
  GAME_CONSTANTS,
} from './packages/shared/dist/index.js';
import { PlayerEntity } from './apps/server/dist/game/entities/player.entity.js';
import { BotEntity } from './apps/server/dist/game/entities/bot.entity.js';
import { Monster } from './apps/server/dist/game/entities/monsters.entity.js';
import {
  ForestKingBoss,
  DesertSerpentBoss,
  FrostGolemBoss,
  InfernoTitanBoss,
  VoidOverlordBoss,
} from './apps/server/dist/game/entities/boss.entity.js';
import { PvEWaveService, SHOP_ITEMS } from './apps/server/dist/game/pve-wave.service.js';
import { GameService } from './apps/server/dist/game/game.service.js';
import { AiBotService } from './apps/server/dist/game/ai-bot.service.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

console.log('======================================================');
console.log('🧪 BẮT ĐẦU CHẠY BỘ SCRIPT KIỂM THỬ BOMBARENA ONLINE');
console.log('======================================================\n');

// 0. Kiểm thử Task 0.1: Cơ chế xử lý phím & Đè phím mượt
console.log('📌 [TEST NHÓM 0.1] Kiểm thử Task 0.1 (Smooth Input & Continuous Direction):');
const testPlayer = new PlayerEntity('p_input', 'Speedy', '#3b82f6', 1, 1);
assert(testPlayer.direction === 'NONE', 'Hướng ban đầu của người chơi là NONE');
assert(testPlayer.lastMoveTime === 0, 'lastMoveTime khởi tạo chuẩn 0');
testPlayer.direction = 'RIGHT';
assert(testPlayer.direction === 'RIGHT', 'Nhận diện đè phím sang phải (direction: RIGHT)');
testPlayer.lastMoveTime = Date.now();
assert(testPlayer.lastMoveTime > 0, 'Cập nhật mốc thời gian bước di chuyển');
testPlayer.direction = 'NONE';
assert(testPlayer.direction === 'NONE', 'Nhận diện nhả phím dừng lại ngay lập tức (direction: NONE)');

// 0.2 Kiểm thử Task 0.2: AI Bot Thông Minh (Danger Map, Né bom BFS & Khử tự sát)
console.log('\n📌 [TEST NHÓM 0.2] Kiểm thử Task 0.2 (Smart Danger-Aware AI Bot):');
// Tạo map 7x7 trống viền tường
const testMap = Array.from({ length: 7 }, (_, y) =>
  Array.from({ length: 7 }, (_, x) =>
    x === 0 || x === 6 || y === 0 || y === 6 ? TileType.HARD_WALL : TileType.EMPTY
  )
);
const testBombs = [
  { id: 'b1', ownerId: 'p1', x: 3, y: 3, range: 2, plantedAt: Date.now(), explodeAt: Date.now() + 2000 }
];

// 1. Kiểm thử Danger Map
const dangerMap = AiBotService.getDangerMap(testMap, testBombs);
assert(dangerMap[3][3] === true, 'Ô đặt bom (3,3) là ô nguy hiểm');
assert(dangerMap[1][3] === true && dangerMap[2][3] === true, 'Ô nổ dọc (UP) là nguy hiểm');
assert(dangerMap[4][3] === true && dangerMap[5][3] === true, 'Ô nổ dọc (DOWN) là nguy hiểm');
assert(dangerMap[3][1] === true && dangerMap[3][2] === true, 'Ô nổ ngang (LEFT) là nguy hiểm');
assert(dangerMap[3][4] === true && dangerMap[3][5] === true, 'Ô nổ ngang (RIGHT) là nguy hiểm');
assert(dangerMap[1][1] === false && dangerMap[5][5] === false, 'Ô góc chéo (1,1) và (5,5) là ô an toàn');

// 2. Kiểm thử Ưu tiên 1: Né bom khi Bot đứng trong vùng nguy hiểm
const botInDanger = new BotEntity('bot_danger', 'BotDodge', '#ef4444', 3, 3);
const dodgeDecision = botInDanger.makeSmartDecision(testMap, testBombs, [], 10);
assert(dodgeDecision.placeBomb === false, 'Né bom (Ưu tiên 1): CẤM ĐẶT BOM khi đang ở ô nguy hiểm');
assert(dodgeDecision.direction !== 'NONE', `Né bom (Ưu tiên 1): Lập tức di chuyển né bom (hướng: ${dodgeDecision.direction})`);

// 3. Kiểm thử Ưu tiên 2: Khử tự sát (Không đặt bom nếu bị nhốt trong ngõ cụt)
// Tạo ngõ cụt tại (1,1) bao quanh bởi tường và thùng gỗ
const deadEndMap = Array.from({ length: 7 }, (_, y) =>
  Array.from({ length: 7 }, (_, x) =>
    x === 0 || x === 6 || y === 0 || y === 6 ? TileType.HARD_WALL : TileType.EMPTY
  )
);
deadEndMap[1][2] = TileType.HARD_WALL;
deadEndMap[2][1] = TileType.HARD_WALL; // (1,1) bị bao vây 4 phía không có lối thoát
const canEscapeTrapped = AiBotService.canSafelyEscapeAfterBomb(1, 1, 2, deadEndMap, []);
assert(canEscapeTrapped === false, 'Khử tự sát (Ưu tiên 2): Phát hiện góc kẹt không lối thoát, canSafelyEscape = false');

// Trong hành lang mở có lối thoát
const canEscapeOpen = AiBotService.canSafelyEscapeAfterBomb(2, 2, 1, testMap, []);
assert(canEscapeOpen === true, 'Khử tự sát (Ưu tiên 2): Vị trí có lối thoát an toàn, canSafelyEscape = true');

// 4. Kiểm thử Ưu tiên 3: Tấn công mục tiêu (Thùng gỗ / Đối thủ)
// Đặt thùng gỗ cạnh Bot tại (1,2)
testMap[1][2] = TileType.SOFT_BOX;
const botAtTarget = new BotEntity('bot_atk', 'BotAtk', '#3b82f6', 1, 1);
const atkDecision = botAtTarget.makeSmartDecision(testMap, [], [], 12);
assert(atkDecision.placeBomb === true, 'Tấn công (Ưu tiên 3): Đứng cạnh thùng gỗ và có đường lui an toàn -> Đặt bom tấn công!');

// 1. Kiểm thử Shared Protocol
console.log('📌 [TEST NHÓM 1] Kiểm thử Shared Protocol & WS Events:');
assert(WS_EVENTS.PVE !== undefined, 'Namespace WS_EVENTS.PVE tồn tại');
assert(WS_EVENTS.PVE.WAVE_START === 'pve:wave-start', 'Event PVE:WAVE_START chuẩn');
assert(WS_EVENTS.PVE.WAVE_COMPLETE === 'pve:wave-complete', 'Event PVE:WAVE_COMPLETE chuẩn');
assert(WS_EVENTS.PVE.SHOP_BUY === 'pve:shop-buy', 'Event PVE:SHOP_BUY chuẩn');
assert(WS_EVENTS.PVE.SHOP_UPDATE === 'pve:shop-update', 'Event PVE:SHOP_UPDATE chuẩn');
assert(WS_EVENTS.PVE.BOSS_SKILL === 'pve:boss-skill', 'Event PVE:BOSS_SKILL chuẩn');
assert(TileType.BUSH === 3, 'TileType BUSH (Làng mạc) = 3');
assert(TileType.QUICKSAND === 4, 'TileType QUICKSAND (Sa mạc) = 4');
assert(TileType.ICE_SLIDE === 5, 'TileType ICE_SLIDE (Băng giá) = 5');

// 2. Kiểm thử Player Stats & Hệ thống Sát thương / Giáp
console.log('\n📌 [TEST NHÓM 2] Kiểm thử Chỉ số Player & Công thức Sát Thương (PvP vs PvE):');
const p1 = new PlayerEntity('p1', 'Alice', '#3b82f6', 1, 1);
assert(p1.hp === 100 && p1.maxHp === 100, 'Khởi tạo máu ban đầu 100/100');
assert(p1.defense === 0, 'Giáp ban đầu 0%');

// Test Giáp giảm sát thương PvE
p1.defense = 40; // 40% giảm sát thương
const survived = p1.takeDamage(50, false);
// 50 * (1 - 0.4) = 30 dmg => hp = 100 - 30 = 70
assert(survived === true && p1.hp === 70, `Sát thương PvE được giảm bởi 40% giáp (HP còn 70, thực tế: ${p1.hp})`);

// Test Khiên đỡ đòn
p1.hasShield = true;
const shieldSurvived = p1.takeDamage(100, false);
assert(shieldSurvived === true && p1.hasShield === false && p1.hp === 70, 'Khiên đỡ hoàn toàn 1 đòn đánh và tự hủy');

// Test Chế độ PvP (One-shot)
const pvpPlayer = new PlayerEntity('pvp1', 'Bob', '#ef4444', 2, 2);
const pvpSurvived = pvpPlayer.takeDamage(50, true);
assert(pvpSurvived === false && pvpPlayer.isAlive === false, 'Chế độ PvP: Bom nổ 1 phát tử vong ngay lập tức');

// Test Status effects: Stun & Freeze
p1.applyStun(500);
assert(p1.isStunned === true, 'Trạng thái Stun kích hoạt chuẩn');
p1.applyFreeze(500);
assert(p1.isFrozen === true, 'Trạng thái Freeze kích hoạt chuẩn');

// 3. Kiểm thử PvE Wave Service (20 Waves & Biomes)
console.log('\n📌 [TEST NHÓM 3] Kiểm thử PvE Wave Engine (20 Waves & Biomes):');
const waveService = new PvEWaveService();

for (let w = 1; w <= 20; w++) {
  const cfg = waveService.getWaveConfig(w);
  assert(cfg.waveNumber === w, `Wave ${w} được cấu hình đúng số thứ tự`);
  if (w <= 5) assert(cfg.biome === 'VILLAGE', `Wave ${w} thuộc Biome VILLAGE`);
  else if (w <= 10) assert(cfg.biome === 'DESERT', `Wave ${w} thuộc Biome DESERT`);
  else if (w <= 15) assert(cfg.biome === 'ICE', `Wave ${w} thuộc Biome ICE`);
}

const w5 = waveService.getWaveConfig(5);
assert(w5.boss === 'FOREST_KING', 'Wave 5 spawn Boss 1: Forest King');

const w10 = waveService.getWaveConfig(10);
assert(w10.boss === 'DESERT_SERPENT', 'Wave 10 spawn Boss 2: Desert Serpent');

const w15 = waveService.getWaveConfig(15);
assert(w15.boss === 'FROST_GOLEM', 'Wave 15 spawn Boss 3: Frost Golem');

const w18 = waveService.getWaveConfig(18);
assert(w18.boss === 'INFERNO_TITAN', 'Wave 18 spawn Boss 4: Inferno Titan');

const w20 = waveService.getWaveConfig(20);
assert(w20.boss === 'VOID_OVERLORD', 'Wave 20 spawn Final Boss: Void Overlord');

// 4. Kiểm thử 5 Boss Entities & Kỹ năng đặc biệt
console.log('\n📌 [TEST NHÓM 4] Kiểm thử 5 Chủng Boss & Kỹ năng đặc thù:');
const boss1 = new ForestKingBoss(7, 6);
assert(boss1.type === 'FOREST_KING' && boss1.hp === 500, 'ForestKing khởi tạo 500 HP');
const b1Skill = boss1.executeSkill('SUMMON_MINIONS', []);
assert(b1Skill.action === 'SPAWN_MINIONS', 'ForestKing Skill 1: Triệu hồi quái nhỏ');
const b1Stun = boss1.executeSkill('EARTH_STOMP', [{ id: 'p1', x: 7, y: 7, isAlive: true }]);
assert(b1Stun.action === 'STUN_PLAYERS', 'ForestKing Skill 2: Giậm đất gây choáng');

const boss2 = new DesertSerpentBoss(7, 6);
assert(boss2.type === 'DESERT_SERPENT', 'DesertSerpent khởi tạo chuẩn');
const b2Skill = boss2.executeSkill('SANDSTORM', []);
assert(b2Skill.action === 'TRIGGER_SANDSTORM', 'DesertSerpent Skill 1: Bão cát cuộn trào');
const b2Dash = boss2.executeSkill('SERPENT_DASH', [{ id: 'p1', x: 9, y: 6, isAlive: true }]);
assert(b2Dash.action === 'DASH', 'DesertSerpent Skill 2: Dash tử thần');

const boss3 = new FrostGolemBoss(7, 6);
assert(boss3.type === 'FROST_GOLEM', 'FrostGolem khởi tạo chuẩn');
const b3Freeze = boss3.executeSkill('FREEZE_BOMBS', []);
assert(b3Freeze.action === 'FREEZE_NEARBY_BOMBS', 'FrostGolem Skill 1: Đóng băng hoãn nổ bom xung quanh');

const boss4 = new InfernoTitanBoss(7, 6);
assert(boss4.type === 'INFERNO_TITAN', 'InfernoTitan khởi tạo chuẩn');
const b4Skill = boss4.executeSkill('CROSS_FLAME', []);
assert(b4Skill.action === 'INFERNO_SPECIAL', 'InfernoTitan Skill: Lửa chữ thập 5x5');

const boss5 = new VoidOverlordBoss(7, 6);
assert(boss5.type === 'VOID_OVERLORD', 'VoidOverlord khởi tạo chuẩn');
const b5Teleport = boss5.executeSkill('TELEPORT', [{ id: 'p1', x: 2, y: 2, isAlive: true }]);
assert(b5Teleport.action === 'TELEPORT_TO_PLAYER', 'VoidOverlord Skill 1: Dịch chuyển tức thời');
const b5Nuke = boss5.executeSkill('NUCLEAR_BOMB', []);
assert(b5Nuke.action === 'TRIGGER_NUCLEAR_WARNING', 'VoidOverlord Skill 2: Bom Nguyên Tử');

// 5. Kiểm thử Cửa Hàng Inter-Wave & Giao Dịch
console.log('\n📌 [TEST NHÓM 5] Kiểm thử Cửa Hàng Inter-Wave & Mua sắm:');
assert(SHOP_ITEMS.length === 6, 'Cửa hàng có đủ 6 danh mục nâng cấp');
const buyer = new PlayerEntity('buyer1', 'Char', '#10b981', 1, 1);
buyer.coins = 20;
buyer.takeDamage(60);

// Mua khi thiếu tiền
const failBuy = waveService.processShopPurchase(buyer, 'heal_50');
assert(failBuy.success === false, 'Từ chối mua khi không đủ xu');

// Thêm tiền và mua thành công
buyer.coins = 100;
const successBuy = waveService.processShopPurchase(buyer, 'heal_50');
assert(successBuy.success === true && buyer.coins === 70, 'Mua thành công hồi máu, trừ 30 xu (còn 70)');

const armorBuy = waveService.processShopPurchase(buyer, 'armor_alloy');
assert(armorBuy.success === true && buyer.defense === 5 && buyer.coins === 30, 'Mua giáp hợp kim +5% defense, trừ 40 xu (còn 30)');

// 6. Kiểm thử Quái Thường & Cơ chế Rớt Xu / Luck
console.log('\n📌 [TEST NHÓM 6] Kiểm thử Quái thường & Cơ chế rớt xu / luck:');
const minion = new Monster('m1', 'MELEE', 4, 4);
assert(minion.isAlive === true && minion.damage === 15, 'Quái Melee có sát thương 15');
const drops = minion.generateDrops(50);
assert(drops.length > 0 && drops[0].amount >= 5, 'Quái bị hạ rớt xu vàng thành công');

// Start two rounds through the service and advance the first deadline without waiting three minutes.
const matchService = new GameService(waveService);
matchService.createRoom('verify-pvp', 'Verification', 'host', 'Host');
matchService.addPlayerToRoom('verify-pvp', 'guest', 'Guest');
matchService.addBot('verify-pvp');
let matchSnapshot;
try {
  assert(matchService.startGame('verify-pvp', (snapshot) => { matchSnapshot = snapshot; }), 'PvP starts');
  const room = matchService.getRoom('verify-pvp');
  assert(matchSnapshot.timeRemainingSec === GAME_CONSTANTS.MATCH_DURATION_SEC, 'PvP clock starts at full duration');
  const { map } = matchSnapshot;
  assert(map.every((row, y) => row.every((tile, x) =>
    tile === row[row.length - 1 - x] && tile === map[map.length - 1 - y][x]
  )), 'PvP map tiles mirror both axes');
  assert([[1, 1], [map[0].length - 2, 1], [1, map.length - 2], [map[0].length - 2, map.length - 2]]
    .every(([x, y]) => map[y][x] === TileType.EMPTY), 'All four spawn tiles are clear');
  assert(!matchService.returnToWaiting('verify-pvp', 'host'), 'Rematch cannot reset a live game');
  room.matchEndsAt = Date.now() + 1340;
  matchService.updateRoomGameLoop(room);
  assert(room.timeRemainingSec === 2 && room.status === 'PLAYING', 'PvP clock reflects the deadline');
  room.matchEndsAt = Date.now() - 1;
  await new Promise((resolve) => setTimeout(resolve, GAME_CONSTANTS.TICK_INTERVAL_MS * 3));
  assert(matchSnapshot.isGameOver && matchSnapshot.timeRemainingSec === 0 && !matchSnapshot.winnerId,
    'Timeout broadcasts a draw');
  assert(!matchService.returnToWaiting('verify-pvp', 'outside'), 'Outsider cannot reset the room');
  const player = room.players.get('host');
  player.direction = 'RIGHT';
  player.speed = 8;
  player.coins = 99;
  assert(matchService.returnToWaiting('verify-pvp', 'guest'), 'A participant can reopen the ended room');
  const participants = matchService.getRoomInfo('verify-pvp').participants;
  assert(participants.length === 3 && participants.every((entry) => entry.isReady === entry.id.startsWith('bot_')),
    'Rematch retains participants and resets human readiness');
  assert(matchService.startGame('verify-pvp', (snapshot) => { matchSnapshot = snapshot; }), 'Same room starts a second round');
  const reset = matchSnapshot.players.host;
  assert(reset.direction === 'NONE' && reset.speed === GAME_CONSTANTS.DEFAULT_SPEED && reset.coins === 0 &&
    matchSnapshot.bombs.length === 0 && matchSnapshot.tick === 0, 'Second round starts with fresh state');
} finally {
  clearInterval(matchService.getRoom('verify-pvp')?.gameLoopInterval);
}

const coOp = new GameService(waveService);
coOp.createRoom('verify-wave', 'Wave transition', 'co-op', 'Player', 'PVE');
try {
  let state;
  assert(coOp.startGame('verify-wave', (snapshot) => { state = snapshot; }), 'PvE opens Wave 1');
  const room = coOp.getRoom('verify-wave');
  const player = room.players.get('co-op');
  assert(state.monsters.length === 2 && state.monsters.every((m) => m.hp === 50), 'Wave 1 starts with two enemies that take one bomb hit');
  assert(room.map[1][3] === TileType.EMPTY && room.map[3][1] === TileType.EMPTY, 'Wave 1 opens two escape corridors at spawn');
  coOp.handlePlayerInput('verify-wave', 'co-op', { direction: 'NONE', placeBomb: true });
  for (const monster of room.monsters) monster.isAlive = false;
  coOp.updateRoomGameLoop(room);
  assert(room.pvePhase === 'SHOP_PHASE', 'Clearing Wave 1 opens the shop');
  assert(player.coins === GAME_CONSTANTS.FIRST_WAVE_REWARD, 'The first shop has a guaranteed wave reward');
  coOp.updateRoomGameLoop(room);
  assert(player.coins === GAME_CONSTANTS.FIRST_WAVE_REWARD, 'The reward is granted only once');
  player.coins = 55;
  assert(coOp.buyShopItem('verify-wave', 'co-op', 'armor_alloy').success, 'Upgrade can be bought during the shop');
  assert(room.bombs.length === 0 && player.bombCount === 0, 'The shop clears armed bombs');
  player.maxBombs = 2;
  player.x = 1;
  player.y = 2;
  coOp.handlePlayerInput('verify-wave', 'co-op', { direction: 'NONE', placeBomb: true });
  assert(room.bombs.length === 0, 'Shop phase blocks new bombs');
  player.isAlive = false;
  assert(!coOp.buyShopItem('verify-wave', 'co-op', 'armor_alloy').success, 'Defeated player cannot buy upgrades');
  player.isAlive = true;
  player.x = 2;
  player.y = 2;
  assert(!coOp.setShopReady('verify-wave', 'co-op', 0, true), 'Stale ready messages cannot close a later shop');
  assert(coOp.setShopReady('verify-wave', 'co-op', 1, true), 'Solo player can continue from the shop');
  coOp.updateRoomGameLoop(room);
  state = coOp.getCurrentSnapshot('verify-wave');
  assert(state.wave === 2 && state.pvePhase === 'WAVE_ACTIVE', 'Wave 2 starts after the player chooses to continue');
  assert(state.bombs.length === 0 && player.bombCount === 0, 'New wave clears bombs and restores capacity');
  assert(room.map[player.y][player.x] === TileType.EMPTY, 'Player starts the new wave on a walkable tile');
  assert(player.defense === 5 && player.coins === 15, 'Purchased defense and coin balance survive the transition');
} finally {
  coOp.removePlayer('co-op');
}

const lobby = new GameService(waveService);
lobby.createRoom('verify-lobby', 'Lobby', 'owner', 'Owner');
assert(!lobby.addPlayerToRoom('verify-lobby', 'owner', 'Another name'), 'Joining twice keeps the existing player');
assert(!lobby.toggleReady('verify-lobby', 'outsider'), 'Only a member can change ready status');
assert(lobby.canStartGame('verify-lobby'), 'An outsider cannot block a ready room');

const navigation = new GameService(waveService);
navigation.createRoom('verify-route', 'Route test', 'runner', 'Runner', 'PVE');
const routeRoom = navigation.getRoom('verify-route');
routeRoom.map = routeRoom.map.map((row) => row.map(() => TileType.HARD_WALL));
for (const [x, y] of [[1, 1], [1, 2], [2, 2], [3, 2], [3, 1]]) {
  routeRoom.map[y][x] = TileType.EMPTY;
}
const runner = routeRoom.players.get('runner');
const walker = new Monster('route-monster', 'MELEE', 3, 1);
routeRoom.monsters = [walker];
navigation.updateMonstersAI(routeRoom, [runner], Date.now());
assert(walker.x === 3 && walker.y === 2, 'PvE monster takes the open path around a wall');
navigation.updateMonstersAI(routeRoom, [runner], walker.nextMoveAt - 1);
assert(walker.x === 3 && walker.y === 2, 'PvE monster waits between steps');
navigation.updateMonstersAI(routeRoom, [runner], walker.nextMoveAt);
assert(walker.x === 2 && walker.y === 2, 'PvE monster follows the route toward the player');

const lane = Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_, x) =>
  x === 0 || y === 0 || x === 8 || y === 8 ? TileType.HARD_WALL : TileType.EMPTY));
const firingPosition = AiBotService.makeDecision(2, 4, 0, 1, 4, lane, [], [{ x: 5, y: 4 }], 0);
assert(firingPosition.placeBomb, 'PvP bot attacks a target in blast range before reaching the adjacent tile');
lane[4][3] = TileType.HARD_WALL;
const blockedShot = AiBotService.makeDecision(2, 4, 0, 1, 4, lane, [], [{ x: 5, y: 4 }], 0);
assert(!blockedShot.placeBomb, 'A wall blocks the PvP bot from treating an opponent as a bomb target');

const archer = new Monster('route-archer', 'RANGED', 3, 1);
routeRoom.map[1][2] = TileType.EMPTY;
routeRoom.monsters = [archer];
const aimTime = Date.now();
navigation.updateMonstersAI(routeRoom, [runner], aimTime);
assert(archer.attackCue?.x === 1 && archer.attackCue?.resolvesAt > aimTime,
  'Ranged monsters warn the aimed tile before firing');
const hpBeforeDodge = runner.hp;
runner.y = 2;
navigation.updateMonstersAI(routeRoom, [runner], aimTime + 1000);
assert(runner.hp === hpBeforeDodge && !archer.attackCue, 'A player can dodge the ranged attack by leaving the marked tile');
const beginnerMelee = new Monster('beginner-melee', 'MELEE', 2, 1);
routeRoom.wave = 1;
routeRoom.monsters = [beginnerMelee];
runner.y = 1;
navigation.updateMonstersAI(routeRoom, [runner], aimTime);
assert(beginnerMelee.attackCue && runner.hp === hpBeforeDodge, 'An early melee hit gives the player a reaction window');

console.log('\n======================================================');
const campaign = new GameService(waveService);
campaign.createRoom('verify-campaign', 'Team campaign', 'host', 'Host', 'PVE');
campaign.addPlayerToRoom('verify-campaign', 'guest', 'Guest');
const campaignRoom = campaign.getRoom('verify-campaign');
campaignRoom.status = 'PLAYING';
campaignRoom.pvePhase = 'WAVE_ACTIVE';
campaignRoom.tick = 1;
const checkpoints = [
  [5, 'FOREST_KING'], [10, 'DESERT_SERPENT'], [15, 'FROST_GOLEM'],
  [18, 'INFERNO_TITAN'], [20, 'VOID_OVERLORD'],
];
for (const [wave, type] of checkpoints) {
  campaignRoom.sandstormActive = true;
  campaignRoom.nuclearWarning = { x: 1, y: 1, radius: 6, explodeAt: Date.now() + 1000 };
  campaign.initWave(campaignRoom, wave);
  const boss = campaignRoom.boss;
  assert(boss?.type === type, `Wave ${wave} spawns ${type} in a co-op room`);
  const arena = campaignRoom.map.slice(boss.y, boss.y + boss.height)
    .map((row) => row.slice(boss.x, boss.x + boss.width));
  assert(arena.flat().every((tile) => tile === TileType.EMPTY), 'Boss starts on a clear footprint');
  assert(!campaignRoom.sandstormActive && !campaignRoom.nuclearWarning, 'A new wave clears previous skill warnings');
  if (wave === 5) {
    const previous = campaignRoom.monsters.length;
    boss.updateBossStateMachine = () => boss.executeSkill('SUMMON_MINIONS', []);
    campaign.updateBossAI(campaignRoom, [...campaignRoom.players.values()], Date.now());
    const minions = campaignRoom.monsters.slice(previous);
    assert(minions.length > 0 && minions.every((m) => campaign.canWalkOn(campaignRoom, m.x, m.y)),
      'Forest King summons on walkable tiles');
  }
  if (wave === 18) {
    const [host, guest] = campaignRoom.players.values();
    host.x = boss.x + 1;
    host.y = boss.y + 1;
    guest.x = boss.x;
    guest.y = boss.y - 1;
    boss.updateBossStateMachine = () => boss.executeSkill('CROSS_FLAME', []);
    campaign.updateBossAI(campaignRoom, [host, guest], Date.now());
    assert(host.hp === host.maxHp && guest.hp < guest.maxHp,
      'Cross flame hits the painted arm and leaves diagonal players unharmed');
    campaignRoom.map[guest.y][guest.x + 1] = TileType.EMPTY;
    boss.updateBossStateMachine = () => boss.executeSkill('BOMB_RAIN', []);
    campaign.updateBossAI(campaignRoom, [host, guest], Date.now());
    assert(campaignRoom.bombs.some((bomb) => bomb.ownerId === boss.id && bomb.x === guest.x + 1 && bomb.y === guest.y),
      'Inferno bomb rain places a timed hazard next to the player');
    const bossHp = boss.hp;
    campaign.triggerExplosion(campaignRoom, { ownerId: boss.id, x: boss.x, y: boss.y, range: 1 });
    assert(boss.hp === bossHp, 'Inferno Titan cannot damage itself with its bomb rain');
  }
}
campaignRoom.monsters = [];
const finalBoss = campaignRoom.boss;
finalBoss.hp = 1;
const living = campaignRoom.players.get('host');
const wounded = campaignRoom.players.get('guest');
wounded.takeDamage(wounded.hp + 1, true);
campaignRoom.bombs = [{
  id: 'final-hit', ownerId: living.id, x: finalBoss.x, y: finalBoss.y,
  range: 1, plantedAt: Date.now() - 3000, explodeAt: Date.now() - 1,
}];
campaign.updateRoomGameLoop(campaignRoom);
const finalState = campaign.getCurrentSnapshot('verify-campaign');
assert(finalState.isGameOver && finalState.winnerId === living.id && !finalState.boss.isAlive,
  'Defeating the final boss with a bomb completes the co-op campaign');
assert(Object.keys(finalState.players).length === 2,
  'The victory snapshot retains both members, including a defeated teammate');

const progression = new GameService(waveService);
progression.createRoom('verify-full-pve', 'Twenty waves', 'first', 'First', 'PVE');
progression.addPlayerToRoom('verify-full-pve', 'second', 'Second');
const progressionRoom = progression.getRoom('verify-full-pve');
progressionRoom.status = 'PLAYING';
progressionRoom.pvePhase = 'WAVE_ACTIVE';
progression.initWave(progressionRoom, 1);
for (let wave = 1; wave <= 20; wave++) {
  assert(progressionRoom.wave === wave && progressionRoom.pvePhase === 'WAVE_ACTIVE',
    `Co-op progression enters wave ${wave} in order`);
  const enemies = progressionRoom.monsters;
  assert(enemies.length > 0 && new Set(enemies.map(m => `${m.x},${m.y}`)).size === enemies.length &&
    enemies.every(m => [...progressionRoom.players.values()].every(p => Math.abs(m.x - p.x) + Math.abs(m.y - p.y) >= 7)),
    `Wave ${wave} starts with distinct enemy positions outside the player entrances`);
  if (progressionRoom.boss) {
    const boss = progressionRoom.boss;
    boss.hp = Math.floor(boss.maxHp * .34);
    progression.updateBossAI(progressionRoom, [...progressionRoom.players.values()], Date.now());
    assert(boss.ultimateUsed && progressionRoom.nuclearWarning,
      `Wave ${wave} signals its ultimate before damage`);
  }
  for (const monster of progressionRoom.monsters) monster.takeDamage(monster.hp);
  if (progressionRoom.boss) progressionRoom.boss.takeDamage(progressionRoom.boss.hp, true);
  progression.updatePvELoop(progressionRoom, Date.now());
  if (wave === 20) break;
  assert(progressionRoom.pvePhase === 'SHOP_PHASE', `Wave ${wave} opens the team shop`);
  progression.setShopReady('verify-full-pve', 'first', wave, true);
  progression.updatePvELoop(progressionRoom, Date.now() + 120000);
  assert(progressionRoom.pvePhase === 'SHOP_PHASE', `Shop ${wave} waits for the second player without a timer`);
  progression.setShopReady('verify-full-pve', 'second', wave, true);
  progression.updatePvELoop(progressionRoom, Date.now());
  assert(progressionRoom.wave === wave + 1, `Both players can start wave ${wave + 1}`);
}
assert(progressionRoom.status === 'ENDED' && progressionRoom.winnerId !== null,
  'Sequential campaign reaches victory after wave 20');

const regroup = new GameService(waveService);
regroup.createRoom('verify-regroup', 'Regroup', 'leader', 'Leader', 'PVE');
regroup.addPlayerToRoom('verify-regroup', 'partner', 'Partner');
const regroupRoom = regroup.getRoom('verify-regroup');
regroupRoom.status = 'PLAYING';
regroup.initWave(regroupRoom, 5);
const leader = regroupRoom.players.get('leader');
const partner = regroupRoom.players.get('partner');
partner.takeDamage(partner.hp, true);
for (const monster of regroupRoom.monsters) monster.takeDamage(monster.hp);
regroupRoom.boss.takeDamage(regroupRoom.boss.hp, true);
regroupRoom.coinsDropped.push({ id: 'loot', x: 8, y: 7, amount: 20 });
regroup.updatePvELoop(regroupRoom, Date.now());
assert(leader.coins === 60 && regroupRoom.coinsDropped.length === 0,
  'Boss clear pays the reward and partial salvage exactly once');
assert(!regroup.buyShopItem('verify-regroup', 'leader', 'heal_50').success && leader.coins === 60,
  'The shop keeps the player’s coins when healing would be wasted');
regroup.setShopReady('verify-regroup', 'leader', 5, true);
regroup.updatePvELoop(regroupRoom, Date.now());
assert(regroupRoom.wave === 6 && partner.isAlive && partner.hp > 0 && partner.hp < partner.maxHp,
  'A teammate rejoins at partial health after clearing a boss');

console.log(`📊 KẾT QUẢ KIỂM THỬ: ${passed} PASS, ${failed} FAIL`);
console.log('======================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 TẤT CẢ CÁC BÀI KIỂM THỬ ĐÃ ĐẠT 100%!');
  process.exit(0);
}
