# Java Edition 26.4.1 enchanting table odds

## Evidence checked on 2026-12-22

The client archive used for this check had SHA-1 `c51ee711a01fe08367403248f57ab6be85b372ac`. The release metadata is recorded in `2026-12-22-java-26.4-support.json`. The checks used ZIP entries and static `javap -p -c` output. They did not launch the game or measure in-game rolls.

- `data/minecraft/tags/enchantment/in_enchanting_table.json` resolves to `non_treasure`. All 36 entries were compared against the four cost-window fields in `src/domain/table/rules.ts`. The comparison matched every minimum and maximum base and per-level increment.
- The primary item tags, falling back to supported item tags when absent, were expanded recursively. All 77 item and material choices across 17 groups matched the 36 eligibility checks per choice, including the special plain book rule.
- `Items`, `Item$Properties`, `ToolMaterial` and `ArmorMaterials` provide enchantability. An item can be eligible for an enchanted book on an anvil while lacking the component required for direct table enchanting.
- `EnchantmentHelper.getEnchantmentCost`, `selectEnchantment` and `getAvailableEnchantmentResults` supply the three slot costs, power adjustment, highest matching level, weighted selection and continuation behavior.
- `EnchantmentMenu` rejects costs below the slot minimum, drops one random enchantment from multi-enchantment books, and chooses a displayed clue from the final list.

## What the numbers mean

These estimates apply to fresh items in vanilla Java 26.4.1. The model treats random draws as independent, with discrete uniform integer draws and a continuous triangular approximation to the sum of the two float draws. This ignores correlations from seed reuse and floating-point rounding in a particular game. It cannot predict a player's seed or the next roll.

With no displayed level selected, the calculation weights the slot's possible costs by the frequency of the underlying die pairs. A cost below the minimum or a roll with no eligible enchantments contributes to the probability of no usable offer. Choosing a displayed level fixes that cost. The model does not condition on an already observed enchantment clue.

The selection algorithm combines choices with identical effects on later draws, retains exclusions between groups, then applies the probability of stopping at each count. A book with more than one draw loses one uniformly chosen entry. For an original list of size n above one, an entry survives with probability (n − 1) / n and becomes the clue with probability 1 / n. Clue probabilities sum to the probability of a usable offer. Receipt probabilities sum to the expected number of enchantments.

## Regression cases

With 15 active bookshelves, the bottom slot requires level 30. The following values are outputs of this model, rounded for display.

| Item | Enchantment | Hint | Receive |
| --- | --- | ---: | ---: |
| Diamond pickaxe | Efficiency IV | 38.2% | 68.9% |
| Diamond pickaxe | Unbreaking III | 31.9% | 62.7% |
| Diamond pickaxe | Fortune III | 9.0% | 19.4% |
| Diamond pickaxe | Silk Touch I | 7.6% | 16.1% |
| Book | Protection III | 6.6% | 8.2% |

The diamond pickaxe receives one, two or three enchantments with estimated probabilities of 32.0%, 44.4% and 23.6%. A plain book keeps exactly one enchantment about 79.1% of the time.

`tests/unit/enchanting-table.test.ts` also compares small candidate pools against independent enumeration of draw order, conflicts and book removal. Repeat the archive and bytecode checks when updating the Java release, even when the anvil catalog remains unchanged.
