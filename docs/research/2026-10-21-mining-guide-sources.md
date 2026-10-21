# Mining guide sources and calculation checks — 2026-10-21

Scope: the two P3 intent pages from [the upgrade review](../audits/2026-10-21-site-upgrade-review.md): `/minecraft-silk-touch-vs-fortune` and `/minecraft-pickaxe-enchantments`. Review dates are fixed at 2026-10-21. No rolling month, search-volume estimate, income forecast, ranking promise, or FAQ rich-result promise is used.

## Primary data and provenance

- [Mojang Java 26.3 release notes](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-3), published 2026-09-15; opened on the review date. This establishes the stable release, rather than treating a snapshot as the calculator default.
- [Official Java 26.3 metadata](https://piston-meta.mojang.com/v1/packages/61fff1316bd50312624a858bbb5eb18fa45208ed/26.3.json), metadata SHA-1 `61fff1316bd50312624a858bbb5eb18fa45208ed`.
- [Official Java 26.3 client](https://piston-data.mojang.com/v1/objects/e877b6a07acd633fb3bb475002175cec036e7b87/client.jar), independently rehashed for this guide: SHA-1 `e877b6a07acd633fb3bb475002175cec036e7b87`.
- The version-support work's [machine-readable evidence](2026-10-21-java-26.3-support.json) records the metadata/client checksums, all 43 enchantments, recursive item-tag closure, and normalized `AnvilMenu` comparison with 26.2. The JARs are temporary verification material and are not committed.

The guides are based on ZIP JSON reads and the existing Java anvil model. No game client was executed. Bedrock loot tables, Bedrock anvil costs, and snapshots were not independently verified by this mining-guide work. The Packed Ice Bricks article retains its own snapshot/preview coverage.

## Facts read directly from the verified 26.3 client

Paths below are inside the official client JAR, under `data/minecraft/`.

| Claim used in the guides | Inspected primary data |
| --- | --- |
| Efficiency V; Unbreaking III; Mending I; Fortune III; Silk Touch I | `enchantment/{efficiency,unbreaking,mending,fortune,silk_touch}.json`, respective `max_level` values 5, 3, 1, 3, 1 |
| Fortune and Silk Touch conflict | Both definitions have `exclusive_set: #minecraft:exclusive_set/mining`; `tags/enchantment/exclusive_set/mining.json` contains exactly `minecraft:fortune` and `minecraft:silk_touch` |
| Efficiency affects mining efficiency; Unbreaking reduces durability consumption; Mending uses collected experience for repairs | Respective `minecraft:attributes`, `minecraft:item_damage`, and `minecraft:repair_with_xp` effects in the five enchantment definitions |
| Silk Touch mining does not supply normal block experience | `silk_touch.json` sets `minecraft:block_experience` to 0 |
| Mending is not offered by the standard enchanting table | `tags/enchantment/in_enchanting_table.json` references `#minecraft:non_treasure`; the expanded `non_treasure` set omits Mending; `treasure.json` includes it |
| Diamond, coal, emerald, iron, gold, copper, lapis, redstone, and nether quartz ore preserve the ore with Silk Touch and apply Fortune to the ordinary resource branch | `loot_table/blocks/{diamond_ore,coal_ore,emerald_ore,iron_ore,gold_ore,copper_ore,lapis_ore,redstone_ore,nether_quartz_ore}.json`, `minecraft:alternatives` with `minecraft:tool/can_silk_touch` followed by the resource entry and `minecraft:apply_bonus` |
| Redstone is not the same fixed multiplier as diamond | Redstone uses `minecraft:uniform_bonus_count` with `bonusMultiplier: 1`; diamond uses `minecraft:ore_drops`. The guides do not advertise a guaranteed multiplier or a probabilistic yield calculation. |
| Smelting is separate from a Fortune block drop | `recipe/{iron,gold,copper}_ingot_from_smelting_{iron,gold,copper}_ore.json` and the corresponding `raw_{iron,gold,copper}` recipes each have one fixed ingot result, without an enchantment modifier. These are six individually inspected recipes, pairing each metal with its own ore/raw ingredient. |
| Stone and Deepslate become their cobbled variants without Silk Touch; Fortune adds no quantity | `loot_table/blocks/{stone,deepslate}.json`: Silk Touch alternative, then one cobbled-block entry without a Fortune modifier |
| Ice, Packed Ice, and Blue Ice need Silk Touch for a block drop | `loot_table/blocks/{ice,packed_ice,blue_ice}.json`: the only pool requires `minecraft:tool/can_silk_touch`; `predicate/tool/can_silk_touch.json` tests Silk Touch level at least 1 |
| Ancient Debris drops itself once; Fortune does not multiply it | `loot_table/blocks/ancient_debris.json`: one `minecraft:ancient_debris` entry, one roll, no Fortune modifier |
| Ancient Debris requires diamond/netherite; Fortune or Silk Touch does not bypass tool tiers | `tags/block/needs_diamond_tool.json` includes Ancient Debris; `incorrect_for_iron_tool.json` includes that tag. `needs_iron_tool.json` includes diamond ore, and `incorrect_for_gold_tool.json` includes that requirement. |

The comparison assumes ordinary player mining with the correct tool and tier. It does not describe explosion drops, commands, modded data packs, every possible block, or all snapshot changes. It does not treat raw ore smelting as a Fortune operation.

## Official explanatory articles

All three article URLs were opened on 2026-10-21. Only the stated topic is used; historical mining-height or smithing advice is not imported into the pages.

| Source | Used for |
| --- | --- |
| [Mojang: Block of the Week — Diamond Ore](https://www.minecraft.net/en-us/article/block-week-diamond-ore), 2017-10-20 | Explains that Fortune gives a chance of additional diamonds. Its historical Y-level advice is explicitly excluded. Current block drops come from 26.3 data. |
| [Mojang: Block of the Week — Ice](https://www.minecraft.net/en-us/article/block-week-ice), 2017-03-17 | Explains Silk Touch collection of ice and Packed Ice. Blue Ice's rule is independently read from the 26.3 loot table. |
| [Mojang: Taking Inventory — Anvil](https://www.minecraft.net/en-us/article/taking-inventory--anvil), 2020-11-26 | Introduces enchanted books and the effect of prior work. Exact costs and the Survival threshold come from verified Java data/model and bytecode evidence, not from this overview. |

The Minecraft Help enchantment overview appeared in search, but opening its URL returned only the current support shell. It is not used as a page citation. Community feedback suggestions are not used as evidence of shipped mechanics.

## Reproduced book costs and anvil orders

The official `anvil_cost` values are Efficiency 1, Unbreaking 2, Mending 4, Fortune 4, and Silk Touch 8. `AnvilMenu` discounts a book multiplier to `max(1, floor(anvil_cost / 2))` before multiplying by the applied level. For one fresh maximum-level book and a fresh compatible tool, the respective charges are 5, 3, 2, 6, and 4 **levels**. Previous-work penalties and other operations can add to those charges.

The verified `AnvilMenu` bytecode retains the ordinary Survival enchantment-combining block at cost 40 or greater, with the rename-only branch separate. The page therefore scopes 39/40 to its enchantment-combining plans. It does not claim every anvil operation has identical treatment.

Both presets use one unenchanted pickaxe plus four separate maximum-level books, all with prior work 0, no rename, no durability repair. Existing `fortune_pickaxe` and `silk_touch_pickaxe` IDs are reused. The default is Java 26.3; explicit 26.2 links remain supported by the version work.

| Preset | Left / right order | Step charges | Total level charges | Highest step | Final prior-work count |
| --- | --- | --- | --- | --- | --- |
| Fortune Pickaxe | Pickaxe / Fortune III; Unbreaking III / Mending I; pickaxe / combined book; pickaxe / Efficiency V | 6, 2, 7, 8 | 23 | 8 | 3 |
| Silk Touch Pickaxe | Pickaxe / Efficiency V; Unbreaking III / Mending I; pickaxe / combined book; pickaxe / Silk Touch I | 5, 2, 7, 7 | 21 | 7 | 3 |

Work count 3 corresponds to penalty `2^3 - 1 = 7` on a subsequent anvil operation, before other charges. The guides distinguish these level-charge totals from XP points and warn that maximum-level books built from lower-level books have prior work. Inventory Plan is the appropriate input for already-worked items and multi-enchantment books.

`tests/integration/mining-guides.test.tsx` reproduces both step arrays and book directions using the real solver. It also renders each page, follows the real anchor href to decode each existing preset, checks all four enchantments and default version, and verifies successful exact Survival-legal results. A fixed review date, unique canonical/social metadata, matching Article/Breadcrumb data, source links, and working contents anchors are checked.

## Demand evidence and its limit

The audit proposed two distinct search intents, not a bulk set of keyword pages. The parent task reviewed the site's private Search Console data, but that evidence is insufficient to establish strong demand for these new guides. Private query rows, counts, traffic, and rankings are kept locally and are not published in this repository.

The guides are a modest extension of the calculator's existing mining presets. This does **not** prove strong demand, keyword volume, or priority for the comparison page. No search-volume or revenue claims appear on the product pages. The audit's earlier `NOT_RUN` entry remains a historical record of its earlier phase.

## Local verification boundary

- Focused integration run: `pnpm exec vitest run tests/integration/mining-guides.test.tsx` — PASS, 10 tests on 2026-10-21.
- Focused ESLint check of the seven new TypeScript / TSX files — PASS on 2026-10-21.
- Source checks: PASS, independent official-client SHA-1 and the listed enchantment/loot/tag reads.
- Browser, build, global typecheck, sitemap integration, and live analytics reception are coordinated by the parent task and are not implied by this focused test run.
- This guide implementation did not start a web server, run the game, commit, push, deploy, or create external messages. It did not create a worktree or a long-running process.
