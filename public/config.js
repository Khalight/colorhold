// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is the mine → army → tower-defense → attack loop fun against bots for a whole match?
// Date: 2026-12-06
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Units: distances in map pixels, speeds in pixels per second, times in seconds, money in gold.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  music_volume: { value: 0.35, min: 0, max: 1, step: 0.05 },   // background music, under the master volume
  music_calm_bpm: { value: 92, min: 50, max: 160, step: 2 },   // while you build
  music_battle_bpm: { value: 128, min: 70, max: 200, step: 2 },// while you fight or are under attack
  music_battle_hold: { value: 6, min: 1, max: 30, step: 1 },   // seconds the battle music lasts after the last blow

  // ---- Economy ----
  start_gold: { value: 120, min: 0, max: 1000, step: 10 },     // gold at match start
  respawn_gold: { value: 0, min: 0, max: 500, step: 10 },      // Infinity: gold after a respawn ("lose everything")
  pop_cap: { value: 50, min: 5, max: 150, step: 1 },           // units per team
  miner_carry: { value: 10, min: 1, max: 50, step: 1 },        // gold per trip at level 1
  miner_carry2: { value: 20, min: 1, max: 100, step: 1 },      // gold per trip at level 2
  miner_carry3: { value: 40, min: 1, max: 200, step: 1 },      // gold per trip at level 3
  miner_time: { value: 2.5, min: 0.5, max: 10, step: 0.1 },    // seconds of digging per trip
  mine_gold: { value: 1500, min: 50, max: 10000, step: 50 },     // gold in each mine near the castles; empty, it caves in and is gone
  big_mine_gold: { value: 5000, min: 100, max: 30000, step: 100 }, // the two big mines by random corners
  camp_speed: { value: 0.7, min: 0.2, max: 2, step: 0.05 },     // Dragon's Hoard digging time x this (it never runs dry)
  coin_value: { value: 15, min: 1, max: 100, step: 1 },        // gold in one coin pile
  coin_count: { value: 36, min: 0, max: 120, step: 1 },        // coin piles on the map
  coin_respawn: { value: 25, min: 3, max: 180, step: 1 },      // seconds before a picked pile comes back
  castle_cost: { value: 200, min: 0, max: 3000, step: 10 },     // town hall upgrades: level 2 = 3 x this, level 3 = 9 x
  castle_pop_step: { value: 15, min: 0, max: 60, step: 1 },     // army limit gained per town hall level
  castle_train_step: { value: 0.2, min: 0, max: 1, step: 0.05 }, // faster training per town hall level
  build_cells: { value: 20, min: 8, max: 30, step: 2 },          // your base is this many grid cells wide (40 px each)
  build_front: { value: 10, min: 4, max: 30, step: 2 },          // and reaches this many cells out in front of the town hall (every base: build_cells x (hall_edge/40 + build_front) cells)
  hall_edge: { value: 200, min: 120, max: 400, step: 40 },        // how far the town halls stand from the map's edge (whole cells); also how deep the base runs behind the hall

  // ---- Units: hp, damage, range, cooldown, speed, cost, train time ----
  miner_hp: { value: 40, min: 5, max: 300, step: 5 },
  miner_dmg: { value: 3, min: 0, max: 50, step: 1 },
  miner_range: { value: 18, min: 10, max: 60, step: 1 },
  miner_cd: { value: 1.0, min: 0.2, max: 4, step: 0.1 },
  miner_speed: { value: 64, min: 10, max: 200, step: 2 },
  miner_cost: { value: 50, min: 0, max: 500, step: 5 },
  miner_train: { value: 6, min: 0.5, max: 60, step: 0.5 },

  sword_hp: { value: 120, min: 10, max: 600, step: 5 },
  sword_dmg: { value: 12, min: 1, max: 100, step: 1 },
  sword_range: { value: 20, min: 10, max: 60, step: 1 },
  sword_cd: { value: 0.9, min: 0.2, max: 4, step: 0.1 },
  sword_speed: { value: 58, min: 10, max: 200, step: 2 },
  sword_cost: { value: 60, min: 0, max: 500, step: 5 },
  sword_train: { value: 7, min: 0.5, max: 60, step: 0.5 },

  archer_hp: { value: 70, min: 10, max: 600, step: 5 },
  archer_dmg: { value: 10, min: 1, max: 100, step: 1 },
  archer_range: { value: 130, min: 40, max: 300, step: 5 },
  archer_cd: { value: 1.2, min: 0.2, max: 4, step: 0.1 },
  archer_speed: { value: 60, min: 10, max: 200, step: 2 },
  archer_cost: { value: 70, min: 0, max: 500, step: 5 },
  archer_train: { value: 7, min: 0.5, max: 60, step: 0.5 },

  knight_hp: { value: 190, min: 10, max: 800, step: 5 },
  knight_dmg: { value: 16, min: 1, max: 100, step: 1 },
  knight_range: { value: 24, min: 10, max: 60, step: 1 },
  knight_cd: { value: 1.1, min: 0.2, max: 4, step: 0.1 },
  knight_speed: { value: 92, min: 10, max: 250, step: 2 },
  knight_cost: { value: 120, min: 0, max: 600, step: 5 },
  knight_train: { value: 10, min: 0.5, max: 60, step: 0.5 },

  warden_hp: { value: 85, min: 10, max: 600, step: 5 },
  warden_dmg: { value: 4, min: 0, max: 50, step: 1 },          // "a small damage too"
  warden_range: { value: 90, min: 20, max: 250, step: 5 },
  warden_cd: { value: 1.4, min: 0.2, max: 4, step: 0.1 },
  warden_speed: { value: 56, min: 10, max: 200, step: 2 },
  warden_cost: { value: 100, min: 0, max: 500, step: 5 },
  warden_train: { value: 9, min: 0.5, max: 60, step: 0.5 },
  warden_heal: { value: 9, min: 0, max: 60, step: 1 },          // hp healed per pulse
  warden_heal_every: { value: 1.0, min: 0.2, max: 5, step: 0.1 },
  warden_heal_range: { value: 110, min: 20, max: 300, step: 5 },

  orc_hp: { value: 260, min: 10, max: 1000, step: 10 },
  orc_dmg: { value: 26, min: 1, max: 150, step: 1 },
  orc_range: { value: 24, min: 10, max: 60, step: 1 },
  orc_cd: { value: 1.6, min: 0.2, max: 5, step: 0.1 },
  orc_speed: { value: 44, min: 10, max: 200, step: 2 },
  orc_cost: { value: 150, min: 0, max: 600, step: 5 },
  orc_train: { value: 12, min: 0.5, max: 60, step: 0.5 },

  golem_hp: { value: 520, min: 10, max: 2000, step: 10 },
  golem_dmg: { value: 30, min: 1, max: 200, step: 1 },
  golem_range: { value: 28, min: 10, max: 60, step: 1 },
  golem_cd: { value: 2.0, min: 0.2, max: 6, step: 0.1 },
  golem_speed: { value: 34, min: 10, max: 200, step: 2 },
  golem_cost: { value: 240, min: 0, max: 800, step: 5 },
  golem_train: { value: 16, min: 0.5, max: 60, step: 0.5 },
  golem_vs_building: { value: 3, min: 1, max: 6, step: 0.25 },  // damage multiplier against buildings

  mage_hp: { value: 60, min: 10, max: 400, step: 5 },
  mage_dmg: { value: 14, min: 1, max: 100, step: 1 },
  mage_range: { value: 120, min: 40, max: 300, step: 5 },
  mage_cd: { value: 1.7, min: 0.2, max: 5, step: 0.1 },
  mage_speed: { value: 54, min: 10, max: 200, step: 2 },
  mage_cost: { value: 110, min: 0, max: 600, step: 5 },
  mage_train: { value: 9, min: 0.5, max: 60, step: 0.5 },
  mage_splash: { value: 32, min: 0, max: 120, step: 2 },        // fireball splash radius

  troll_hp: { value: 380, min: 10, max: 1500, step: 10 },
  troll_dmg: { value: 20, min: 1, max: 150, step: 1 },
  troll_range: { value: 26, min: 10, max: 60, step: 1 },
  troll_cd: { value: 1.4, min: 0.2, max: 5, step: 0.1 },
  troll_speed: { value: 40, min: 10, max: 200, step: 2 },
  troll_cost: { value: 180, min: 0, max: 800, step: 5 },
  troll_train: { value: 13, min: 0.5, max: 60, step: 0.5 },
  troll_regen: { value: 6, min: 0, max: 40, step: 0.5 },        // hp healed per second, always

  drake_hp: { value: 300, min: 10, max: 1500, step: 10 },
  drake_dmg: { value: 18, min: 1, max: 150, step: 1 },
  drake_range: { value: 70, min: 20, max: 200, step: 5 },
  drake_cd: { value: 1.5, min: 0.2, max: 5, step: 0.1 },
  drake_speed: { value: 85, min: 10, max: 250, step: 2 },
  drake_cost: { value: 280, min: 0, max: 1000, step: 5 },
  drake_train: { value: 18, min: 0.5, max: 60, step: 0.5 },
  drake_splash: { value: 36, min: 0, max: 150, step: 2 },       // fire breath splash; drakes fly over walls
  anti_air_mult: { value: 2, min: 1, max: 4, step: 0.25 },      // archers and archer towers vs flyers

  hero_hp: { value: 900, min: 50, max: 4000, step: 10 },        // one per side; War cry: nearby allies hit 50% harder for 8 s
  hero_dmg: { value: 30, min: 1, max: 200, step: 1 },
  hero_range: { value: 26, min: 10, max: 60, step: 1 },
  hero_cd: { value: 1.0, min: 0.2, max: 4, step: 0.1 },
  hero_speed: { value: 70, min: 10, max: 200, step: 2 },
  hero_cost: { value: 400, min: 0, max: 2000, step: 10 },
  hero_train: { value: 20, min: 1, max: 90, step: 1 },
  builder_hp: { value: 160, min: 10, max: 1000, step: 10 },     // one per side; walks to damaged buildings and repairs them
  builder_dmg: { value: 4, min: 0, max: 50, step: 1 },
  builder_range: { value: 18, min: 10, max: 60, step: 1 },
  builder_cd: { value: 1.0, min: 0.2, max: 4, step: 0.1 },
  builder_speed: { value: 72, min: 10, max: 200, step: 2 },
  builder_cost: { value: 150, min: 0, max: 1000, step: 10 },
  builder_train: { value: 10, min: 1, max: 60, step: 1 },
  builder_repair: { value: 10, min: 1, max: 200, step: 1 },     // health repaired per second at level 1
  builder_repair2: { value: 20, min: 1, max: 300, step: 1 },    // at level 2
  builder_repair3: { value: 35, min: 1, max: 500, step: 1 },    // at level 3
  builder_sight: { value: 600, min: 100, max: 3000, step: 50 }, // how far it looks for damaged buildings
  giant_hp: { value: 2400, min: 100, max: 9000, step: 50 },     // one per side: huge and slow; smashes buildings and knocks back crowds
  giant_dmg: { value: 60, min: 1, max: 400, step: 1 },
  giant_range: { value: 34, min: 10, max: 80, step: 1 },
  giant_cd: { value: 2.2, min: 0.4, max: 6, step: 0.1 },
  giant_speed: { value: 30, min: 10, max: 120, step: 2 },
  giant_cost: { value: 650, min: 0, max: 3000, step: 10 },
  giant_train: { value: 30, min: 1, max: 120, step: 1 },
  giant_splash: { value: 46, min: 0, max: 150, step: 2 },        // other foes this close to its blow take 60%
  giant_vs_building: { value: 2.5, min: 1, max: 6, step: 0.25 }, // damage multiplier against buildings
  giant_vs_wall: { value: 4.5, min: 1, max: 10, step: 0.25 },     // damage multiplier against walls: a level 1 wall falls in 2 blows
  assassin_hp: { value: 95, min: 10, max: 600, step: 5 },        // hidden until it strikes; hunts miners and builders
  assassin_dmg: { value: 20, min: 1, max: 150, step: 1 },
  assassin_range: { value: 18, min: 10, max: 60, step: 1 },
  assassin_cd: { value: 0.8, min: 0.2, max: 4, step: 0.1 },
  assassin_speed: { value: 90, min: 10, max: 250, step: 2 },
  assassin_cost: { value: 140, min: 0, max: 800, step: 5 },
  assassin_train: { value: 10, min: 0.5, max: 60, step: 0.5 },
  assassin_vs_worker: { value: 3, min: 1, max: 6, step: 0.25 },  // damage multiplier against miners and builders
  assassin_reveal: { value: 3, min: 0.5, max: 15, step: 0.5 },   // seconds it stays seen after it strikes or is hit
  assassin_disguise_range: { value: 170, min: 40, max: 500, step: 10 }, // this close to a rival's miner, it dresses as one of them
  assassin_first_kill: { value: 10, min: 0, max: 120, step: 1 },         // seconds in disguise before its first kill
  assassin_kill_every: { value: 40, min: 5, max: 180, step: 1 },         // then one of their miners every this many seconds
  assassin_bot_notice: { value: 0.35, min: 0, max: 1, step: 0.05 },      // chance a bot side catches it at each kill
  sapper_hp: { value: 50, min: 10, max: 600, step: 5 },          // runs at enemy walls and buildings and blows itself up
  sapper_dmg: { value: 280, min: 10, max: 2000, step: 10 },      // the blast, to every enemy wall and building in reach
  sapper_range: { value: 12, min: 4, max: 60, step: 1 },
  sapper_cd: { value: 0.5, min: 0.1, max: 4, step: 0.1 },
  sapper_speed: { value: 82, min: 10, max: 250, step: 2 },
  sapper_cost: { value: 90, min: 0, max: 800, step: 5 },
  sapper_train: { value: 12, min: 0.5, max: 60, step: 0.5 },
  sapper_splash: { value: 70, min: 10, max: 200, step: 2 },      // blast radius
  sapper_vs_hall: { value: 0.33, min: 0, max: 2, step: 0.01 },   // share of the blast a town hall takes (walls and other buildings take it all)
  sapper_vs_unit: { value: 0.25, min: 0, max: 2, step: 0.05 },   // share of the blast that units in reach take
  paladin_hp: { value: 320, min: 10, max: 1500, step: 10 },     // Humans: heals friends nearby
  paladin_dmg: { value: 22, min: 1, max: 150, step: 1 },
  paladin_range: { value: 24, min: 10, max: 60, step: 1 },
  paladin_cd: { value: 1.2, min: 0.2, max: 4, step: 0.1 },
  paladin_speed: { value: 52, min: 10, max: 200, step: 2 },
  paladin_cost: { value: 200, min: 0, max: 900, step: 5 },
  paladin_train: { value: 14, min: 1, max: 60, step: 0.5 },
  ballista_hp: { value: 150, min: 10, max: 900, step: 10 },     // Humans: long range, wrecks buildings
  ballista_dmg: { value: 60, min: 1, max: 300, step: 1 },
  ballista_range: { value: 260, min: 40, max: 500, step: 5 },
  ballista_cd: { value: 3.2, min: 0.3, max: 8, step: 0.1 },
  ballista_speed: { value: 34, min: 10, max: 200, step: 2 },
  ballista_cost: { value: 220, min: 0, max: 900, step: 5 },
  ballista_train: { value: 16, min: 1, max: 60, step: 0.5 },
  wolfrider_hp: { value: 160, min: 10, max: 900, step: 10 },    // Orcs: the fastest raider
  wolfrider_dmg: { value: 14, min: 1, max: 150, step: 1 },
  wolfrider_range: { value: 22, min: 10, max: 60, step: 1 },
  wolfrider_cd: { value: 0.8, min: 0.2, max: 4, step: 0.1 },
  wolfrider_speed: { value: 125, min: 10, max: 300, step: 2 },
  wolfrider_cost: { value: 110, min: 0, max: 600, step: 5 },
  wolfrider_train: { value: 9, min: 1, max: 60, step: 0.5 },
  shaman_hp: { value: 90, min: 10, max: 600, step: 5 },         // Orcs: lightning that jumps to two more foes
  shaman_dmg: { value: 16, min: 1, max: 150, step: 1 },
  shaman_range: { value: 130, min: 40, max: 300, step: 5 },
  shaman_cd: { value: 1.8, min: 0.2, max: 5, step: 0.1 },
  shaman_speed: { value: 54, min: 10, max: 200, step: 2 },
  shaman_cost: { value: 140, min: 0, max: 600, step: 5 },
  shaman_train: { value: 10, min: 1, max: 60, step: 0.5 },
  skeleton_hp: { value: 55, min: 5, max: 400, step: 5 },        // Undead: cheap and quick to raise
  skeleton_dmg: { value: 8, min: 1, max: 100, step: 1 },
  skeleton_range: { value: 20, min: 10, max: 60, step: 1 },
  skeleton_cd: { value: 0.9, min: 0.2, max: 4, step: 0.1 },
  skeleton_speed: { value: 62, min: 10, max: 200, step: 2 },
  skeleton_cost: { value: 30, min: 0, max: 300, step: 5 },
  skeleton_train: { value: 3, min: 0.5, max: 60, step: 0.5 },
  necro_hp: { value: 80, min: 10, max: 600, step: 5 },          // Undead: raises a skeleton when a foe falls nearby
  necro_dmg: { value: 10, min: 1, max: 100, step: 1 },
  necro_range: { value: 120, min: 40, max: 300, step: 5 },
  necro_cd: { value: 1.6, min: 0.2, max: 5, step: 0.1 },
  necro_speed: { value: 52, min: 10, max: 200, step: 2 },
  necro_cost: { value: 160, min: 0, max: 600, step: 5 },
  necro_train: { value: 11, min: 1, max: 60, step: 0.5 },
  goblin_hp: { value: 150, min: 10, max: 3000, step: 10 },      // the goblin thief, in every game
  goblin_gold: { value: 500, min: 0, max: 3000, step: 25 },     // reward for killing it, on top of returning what it stole
  goblin_steal: { value: 0.25, min: 0, max: 1, step: 0.05 },    // share of the robbed side's gold it takes
  goblin_speed: { value: 115, min: 20, max: 300, step: 5 },     // faster than almost every unit
  goblin_escape: { value: 30, min: 5, max: 120, step: 5 },      // seconds after the theft before it gets away with the gold
  goblin_life: { value: 60, min: 10, max: 300, step: 5 },        // seconds it has to reach the castle before it gives up
  meteor_dmg: { value: 80, min: 0, max: 600, step: 5 },         // map event: a meteor shower, warned 4 s ahead

  counter_mult: { value: 2, min: 1, max: 4, step: 0.25 },       // Swordsman>Archer>Knight>Swordsman

  // ---- The ancient dragon: a boss that belongs to nobody ----
  boss_first: { value: 0, min: 0, max: 900, step: 10 },         // seconds before it appears (0: there from the start)
  boss_respawn: { value: 60, min: 5, max: 900, step: 5 },       // seconds after it is slain
  boss_hp: { value: 18000, min: 200, max: 100000, step: 500 },  // about 30 level-2 archers, with heavy losses
  boss_dmg: { value: 400, min: 5, max: 3000, step: 10 },        // per fire breath, to a tower or wall in the lair
  boss_splash: { value: 48, min: 0, max: 250, step: 2 },        // other units this close take 40% of the unit damage
  boss_cd: { value: 2.4, min: 0.3, max: 8, step: 0.1 },
  boss_speed: { value: 95, min: 10, max: 300, step: 5 },
  boss_zone: { value: 480, min: 150, max: 1200, step: 10 },     // size of its lair in the middle of the map
  boss_unit_dmg: { value: 100, min: 1, max: 1000, step: 5 },     // per fire breath, to the unit it aims at
  boss_reward: { value: 1500, min: 0, max: 10000, step: 50 },   // gold to the side that lands the last hit
  crown_gold: { value: 750, min: 0, max: 10000, step: 50 },     // the Dragon Crown: gold to the side that last slew the dragon...
  crown_every: { value: 60, min: 5, max: 300, step: 5 },        // ...every this many seconds, until someone else slays it
  unit_sight: { value: 170, min: 60, max: 400, step: 5 },       // how far idle units notice enemies

  // ---- Buildings ----
  castle_hp: { value: 2200, min: 200, max: 10000, step: 50 },
  castle_dmg: { value: 8, min: 0, max: 60, step: 1 },           // the town hall shoots a little
  castle_range: { value: 150, min: 40, max: 400, step: 5 },
  castle_cd: { value: 1.4, min: 0.2, max: 5, step: 0.1 },
  wall_cost: { value: 25, min: 0, max: 300, step: 5 },
  wall_hp: { value: 420, min: 20, max: 3000, step: 10 },
  wall_len: { value: 72, min: 30, max: 160, step: 2 },
  atower_cost: { value: 120, min: 0, max: 800, step: 5 },
  atower_hp: { value: 520, min: 50, max: 3000, step: 10 },
  atower_dmg: { value: 14, min: 1, max: 100, step: 1 },
  atower_range: { value: 175, min: 40, max: 400, step: 5 },
  atower_cd: { value: 1.0, min: 0.2, max: 5, step: 0.1 },
  mtower_cost: { value: 200, min: 0, max: 900, step: 5 },
  mtower_hp: { value: 460, min: 50, max: 3000, step: 10 },
  mtower_dmg: { value: 22, min: 1, max: 150, step: 1 },
  mtower_range: { value: 150, min: 40, max: 400, step: 5 },
  mtower_cd: { value: 2.0, min: 0.2, max: 6, step: 0.1 },
  mtower_splash: { value: 50, min: 0, max: 200, step: 5 },      // splash radius of a magic bolt
  upgrade_price_mult: { value: 3, min: 1, max: 6, step: 0.5 },  // each level costs this x the one before (level 2 = 3 x the price)
  upgrade_step: { value: 0.5, min: 0, max: 2, step: 0.05 },     // towers and units: +damage per level (0.5 = +50%)
  unit_level_hp: { value: 0.4, min: 0, max: 2, step: 0.05 },    // units: +health per level
  wall_level_hp: { value: 0.75, min: 0, max: 3, step: 0.05 },   // walls: +health per level
  unit_max_level: { value: 3, min: 1, max: 5, step: 1 },
  tower_max_level: { value: 3, min: 1, max: 5, step: 1 },

  cannon_cost: { value: 220, min: 0, max: 900, step: 5 },       // the Cannon: heavy splash on the ground, cannot hit flyers
  cannon_hp: { value: 600, min: 50, max: 3000, step: 10 },
  cannon_dmg: { value: 40, min: 1, max: 300, step: 1 },
  cannon_range: { value: 210, min: 40, max: 450, step: 5 },
  cannon_cd: { value: 3.0, min: 0.3, max: 8, step: 0.1 },
  cannon_splash: { value: 44, min: 0, max: 200, step: 2 },

  frost_cost: { value: 160, min: 0, max: 900, step: 5 },        // Frost Tower: icy bolts that slow
  frost_hp: { value: 450, min: 50, max: 3000, step: 10 },
  frost_dmg: { value: 8, min: 1, max: 150, step: 1 },          // not used: the Frost Tower only slows, it deals no damage
  frost_range: { value: 165, min: 40, max: 400, step: 5 },
  frost_cd: { value: 1.3, min: 0.2, max: 6, step: 0.1 },
  frost_splash: { value: 42, min: 0, max: 200, step: 2 },
  frost_slow: { value: 2.5, min: 0, max: 10, step: 0.5 },       // seconds a chilled foe moves at half speed (+40% each level)
  fire_cost: { value: 150, min: 0, max: 900, step: 5 },         // Fire Tower: weak, quick flames that set foes burning
  fire_hp: { value: 430, min: 50, max: 3000, step: 10 },
  fire_dmg: { value: 5, min: 1, max: 100, step: 1 },
  fire_range: { value: 150, min: 40, max: 400, step: 5 },
  fire_cd: { value: 0.4, min: 0.1, max: 4, step: 0.05 },
  fire_burn: { value: 2.5, min: 0, max: 10, step: 0.5 },         // seconds a hit foe keeps burning
  fire_burn_dmg: { value: 4, min: 0, max: 50, step: 0.5 },       // burning damage per second (more each level)
  trap_cost: { value: 40, min: 0, max: 500, step: 5 },          // Spike Trap: springs on foes on foot
  trap_hp: { value: 160, min: 10, max: 2000, step: 10 },
  trap_dmg: { value: 60, min: 1, max: 500, step: 5 },
  trap_cd: { value: 4, min: 0.5, max: 20, step: 0.5 },
  trap_r: { value: 26, min: 8, max: 80, step: 2 },
  farm_cost: { value: 150, min: 0, max: 1000, step: 5 },        // Farm: 15, 35, 50, 100, then 200 gold every few seconds
  farm_hp: { value: 350, min: 50, max: 3000, step: 10 },
  farm_gold: { value: 15, min: 0, max: 200, step: 1 },          // gold each payout at level 1
  farm_gold2: { value: 35, min: 0, max: 300, step: 1 },         // gold each payout at level 2
  farm_gold3: { value: 50, min: 0, max: 400, step: 1 },         // gold each payout at level 3
  farm_gold4: { value: 100, min: 0, max: 800, step: 1 },        // gold each payout at level 4
  farm_gold5: { value: 200, min: 0, max: 1600, step: 1 },       // gold each payout at level 5
  // ---- Unlocks: the town hall level each unit needs, and the farm levels that wait for it ----
  miner_hall: { value: 1, min: 1, max: 3, step: 1 },
  sword_hall: { value: 1, min: 1, max: 3, step: 1 },
  archer_hall: { value: 1, min: 1, max: 3, step: 1 },
  knight_hall: { value: 1, min: 1, max: 3, step: 1 },
  warden_hall: { value: 1, min: 1, max: 3, step: 1 },
  builder_hall: { value: 1, min: 1, max: 3, step: 1 },
  sapper_hall: { value: 1, min: 1, max: 3, step: 1 },
  skeleton_hall: { value: 1, min: 1, max: 3, step: 1 },
  wolfrider_hall: { value: 1, min: 1, max: 3, step: 1 },
  orc_hall: { value: 2, min: 1, max: 3, step: 1 },
  mage_hall: { value: 2, min: 1, max: 3, step: 1 },
  troll_hall: { value: 2, min: 1, max: 3, step: 1 },
  assassin_hall: { value: 2, min: 1, max: 3, step: 1 },
  hero_hall: { value: 2, min: 1, max: 3, step: 1 },
  paladin_hall: { value: 2, min: 1, max: 3, step: 1 },
  shaman_hall: { value: 2, min: 1, max: 3, step: 1 },
  necro_hall: { value: 2, min: 1, max: 3, step: 1 },
  golem_hall: { value: 3, min: 1, max: 3, step: 1 },
  drake_hall: { value: 3, min: 1, max: 3, step: 1 },
  giant_hall: { value: 3, min: 1, max: 3, step: 1 },
  ballista_hall: { value: 3, min: 1, max: 3, step: 1 },
  mtower_hall: { value: 2, min: 1, max: 3, step: 1 },          // Magic Tower needs this town hall level
  frost_hall: { value: 2, min: 1, max: 3, step: 1 },           // Frost Tower
  fire_hall: { value: 2, min: 1, max: 3, step: 1 },            // Fire Tower
  wall3_hall: { value: 3, min: 1, max: 3, step: 1 },           // wall level 3 needs this town hall level
  farm4_hall: { value: 2, min: 1, max: 3, step: 1 },           // farm level 4 needs this town hall level
  farm5_hall: { value: 3, min: 1, max: 3, step: 1 },           // farm level 5 needs this town hall level
  farm_max_level: { value: 5, min: 1, max: 5, step: 1 },        // farms grow further than towers
  farm_upgrade_mult: { value: 2, min: 1, max: 6, step: 0.5 },   // each farm upgrade costs this x the one before
  queue_max: { value: 20, min: 1, max: 40, step: 1 },           // units a town hall can have waiting to train
  farm_every: { value: 10, min: 1, max: 60, step: 1 },          // seconds between payouts
  farm_max: { value: 5, min: 1, max: 20, step: 1 },             // most farms one side can have
  clear_margin: { value: 75, min: 0, max: 200, step: 5 },       // how far around a new building trees, rocks and bushes are cleared
  camp_cost: { value: 120, min: 0, max: 1000, step: 5 },        // Miner Camp: miners drop their gold here
  camp_max: { value: 1, min: 1, max: 10, step: 1 },             // Miner Camps one side may have at once
  camp_hp: { value: 400, min: 50, max: 3000, step: 10 },

  // ---- Bots (the challenge) ----
  bot_scout_time: { value: 40, min: 5, max: 300, step: 5 },     // a nearby bot sends one scout
  bot_tower_time: { value: 70, min: 0, max: 600, step: 5 },     // first bot tower
  bot_first_attack: { value: 180, min: 30, max: 900, step: 10 },// first real push, about minute 3
  bot_attack_every: { value: 75, min: 20, max: 400, step: 5 },  // seconds between pushes
  bot_wave_base: { value: 5, min: 1, max: 40, step: 1 },        // army size needed for the first push
  bot_wave_grow: { value: 2, min: 0, max: 20, step: 1 },        // extra units per later push
  bot_income: { value: 1.0, min: 0.25, max: 3, step: 0.05 },    // bot gold per trip × this
  bot_max_miners: { value: 8, min: 1, max: 30, step: 1 },
  bot_easy_income: { value: 0.65, min: 0.1, max: 3, step: 0.05 }, // Easy bot: gold per trip × this
  bot_easy_delay: { value: 1.6, min: 0.5, max: 4, step: 0.1 },    // Easy bot: first push and time between pushes × this
  bot_easy_wave: { value: 0.6, min: 0.2, max: 3, step: 0.1 },     // Easy bot: push size × this
  rejoin_wait: { value: 120, min: 0, max: 600, step: 5 },            // online: seconds a dropped player's castle waits for them before a bot plays it
  bot_easy_speed: { value: 0.85, min: 0.3, max: 1.5, step: 0.05 }, // Easy bot: its units walk at this speed
  bot_easy_army: { value: 8, min: 2, max: 50, step: 1 },          // Easy bot: most soldiers it keeps (+3 after each push)
  bot_hard_income: { value: 1.3, min: 0.1, max: 3, step: 0.05 },  // Hard bot: gold per trip × this
  bot_hard_delay: { value: 0.7, min: 0.2, max: 4, step: 0.05 },   // Hard bot: first push and time between pushes × this
  bot_hard_wave: { value: 1.3, min: 0.2, max: 3, step: 0.1 },     // Hard bot: push size × this

  // ---- Camera ----
  pan_speed: { value: 700, min: 100, max: 2000, step: 50 },     // keyboard and edge pan, screen px/s
  start_zoom: { value: 1.1, min: 0.5, max: 1.8, step: 0.05 },
};
