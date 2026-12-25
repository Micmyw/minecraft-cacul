import { enchantments } from "@/data/java/catalog";

const effects: Record<string, string> = {
  aqua_affinity: "Removes the underwater mining speed penalty.",
  bane_of_arthropods: "Slows spiders and other arthropods and deals extra damage to them.",
  binding_curse: "Stops you from taking off equipped gear in Survival.",
  blast_protection: "Reduces explosion damage and knockback.",
  breach: "Makes armor less effective against mace hits.",
  channeling: "Calls lightning on exposed targets hit by a thrown trident in a thunderstorm.",
  density: "Adds mace smash damage for each block you fall.",
  depth_strider: "Lets you move faster underwater.",
  efficiency: "Mines blocks faster with the right tool.",
  feather_falling: "Reduces fall damage.",
  fire_aspect: "Sets enemies on fire when you hit them.",
  fire_protection: "Reduces fire damage and time spent burning.",
  flame: "Sets arrows on fire.",
  fortune: "Can increase drops such as diamonds and raw iron.",
  frost_walker: "Temporarily freezes water as you walk over it.",
  impaling: "Deals extra trident damage to aquatic mobs such as guardians.",
  infinity: "Lets you keep firing with one regular arrow.",
  knockback: "Pushes enemies farther away on hit.",
  looting: "Improves drops from eligible mob kills.",
  loyalty: "Returns a thrown trident to you.",
  luck_of_the_sea: "Improves your chance of fishing up treasure.",
  lunge: "Propels you forward when you jab with a spear.",
  lure: "Shortens the wait for a bite when fishing.",
  mending: "Uses collected XP orbs to repair held or worn gear.",
  multishot: "Fires three projectiles for one piece of ammunition.",
  piercing: "Lets crossbow arrows pass through multiple targets.",
  power: "Increases the damage of arrows fired from a bow.",
  projectile_protection: "Reduces damage from projectiles such as arrows.",
  protection: "Reduces damage from most sources.",
  punch: "Increases knockback from bow shots.",
  quick_charge: "Shortens crossbow reload time.",
  respiration: "Lets you breathe longer underwater.",
  riptide: "Launches you with your trident in water or rain.",
  sharpness: "Adds melee damage against a wide range of targets.",
  silk_touch: "Collects blocks such as ice and ore intact.",
  smite: "Deals extra damage to undead mobs.",
  soul_speed: "Speeds up travel on soul sand and soul soil.",
  sweeping_edge: "Increases damage to nearby enemies hit by a sword sweep.",
  swift_sneak: "Lets you move faster while crouching.",
  thorns: "Can hurt attackers when they hit you.",
  unbreaking: "Reduces how often an item loses durability.",
  vanishing_curse: "Makes the item disappear on death under default Survival rules.",
  wind_burst: "Launches you upward after a mace smash.",
};

// The catalog uses registry IDs. Sort display names only in the public list
// so both curses sit under C without changing solver or saved-plan order.
export const enchantmentList = enchantments
  .map(entry => ({ ...entry, effect: effects[entry.id] }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));
