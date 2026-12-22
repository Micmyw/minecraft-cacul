"""Verify official Java release bytes, recursive tags and anvil bytecode.

This reads ZIP entries and invokes javap only; it never launches Minecraft.
JARs stay in a caller-selected cache outside the source tree by default.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile


MANIFEST_URL = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"
VERSIONS = ("26.2", "26.3")
# The 26.4 slot and clamp changes were reviewed against 26.3. Fail closed on
# any other disassembly, even if the JSON fields and tags still match.
REVIEWED_ANVIL = {
    "26.3": "6e2babfa417c0f1763daa58b2b8e86478b6b158088eb41dca1eb7a5c9a74a7f1",
    "26.4": "4eadd7fa5ad3db6e580fd715a04799096e8e36ae2c259f0746f5174d89debb2f",
    "26.4.1": "4eadd7fa5ad3db6e580fd715a04799096e8e36ae2c259f0746f5174d89debb2f",
}
FIELDS = (
    "anvil_cost", "max_level", "weight", "supported_items", "primary_items",
    "exclusive_set", "slots", "min_cost", "max_cost",
)
ITEM_IDS = {
    "helmet", "turtle_helmet", "chestplate", "leggings", "boots", "elytra",
    "sword", "axe", "mace", "spear", "trident", "bow", "crossbow", "pickaxe",
    "shovel", "hoe", "shield", "brush", "fishing_rod", "shears",
    "flint_and_steel", "carrot_on_a_stick", "warped_fungus_on_a_stick",
    "carved_pumpkin", "head", "compass",
}


def digest(data: bytes, algorithm: str = "sha256") -> str:
    return hashlib.new(algorithm, data).hexdigest()


def normalized(value: object) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":")).encode()


def fetch(url: str) -> bytes:
    with urlopen(url, timeout=60) as response:
        return response.read()


def verified_download(url: str, sha1: str, path: Path) -> bytes:
    if path.exists():
        data = path.read_bytes()
        if digest(data, "sha1") == sha1:
            return data
    data = fetch(url)
    if digest(data, "sha1") != sha1:
        raise ValueError(f"SHA-1 mismatch for {url}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return data


def catalog_item(concrete_id: str) -> str:
    name = concrete_id.removeprefix("minecraft:")
    if name in ITEM_IDS:
        return name
    if name.endswith("_head") or name.endswith("_skull"):
        return "head"
    for category in ("helmet", "chestplate", "leggings", "boots", "sword", "pickaxe", "shovel", "hoe", "axe", "spear"):
        if name.endswith("_" + category):
            return category
    raise ValueError(f"Unmapped supported item: {concrete_id}")


class Tags:
    def __init__(self, jar: ZipFile, registry: str):
        self.jar = jar
        self.registry = registry
        self.records: dict[str, dict] = {}
        self.resolved: dict[str, set[str]] = {}

    def values(self, value: object, stack: tuple[str, ...] = ()) -> set[str]:
        if isinstance(value, list):
            return set().union(*(self.values(entry, stack) for entry in value))
        if isinstance(value, dict):
            return self.values(value["id"], stack)
        if not isinstance(value, str):
            raise ValueError(f"Invalid {self.registry} tag reference: {value}")
        if not value.startswith("#"):
            return {value}
        identifier = value[1:]
        if identifier in stack:
            raise ValueError(f"Tag cycle: {stack + (identifier,)}")
        if identifier in self.resolved:
            return self.resolved[identifier]
        namespace, name = identifier.split(":", 1)
        path = f"data/{namespace}/tags/{self.registry}/{name}.json"
        raw = self.jar.read(path)  # Missing references fail closed, including optional ones.
        definition = json.loads(raw)
        resolved = self.values(definition["values"], stack + (identifier,))
        references = sorted(
            entry if isinstance(entry, str) else entry["id"]
            for entry in definition["values"]
            if (entry if isinstance(entry, str) else entry["id"]).startswith("#")
        )
        self.records[identifier] = {
            "path": path,
            "sha256": digest(raw),
            "references": references,
            "resolvedCount": len(resolved),
            "resolvedSha256": digest(normalized(sorted(resolved))),
        }
        self.resolved[identifier] = resolved
        return resolved


def analyze(jar_path: Path, javap: str) -> dict:
    with ZipFile(jar_path) as jar:
        names = sorted(jar.namelist())
        enchantments = {
            path.removeprefix("data/minecraft/enchantment/").removesuffix(".json"): json.loads(jar.read(path))
            for path in names
            if path.startswith("data/minecraft/enchantment/") and path.endswith(".json")
        }
        item_tags = Tags(jar, "item")
        enchantment_tags = Tags(jar, "enchantment")
        item_roots = [
            "#minecraft:" + path.removeprefix("data/minecraft/tags/item/").removesuffix(".json")
            for path in names
            if path.startswith("data/minecraft/tags/item/enchantable/") and path.endswith(".json")
        ]
        for root in item_roots:
            item_tags.values(root)
        for path in names:
            if path.startswith("data/minecraft/tags/enchantment/") and path.endswith(".json"):
                enchantment_tags.values("#minecraft:" + path.removeprefix("data/minecraft/tags/enchantment/").removesuffix(".json"))
        exclusive_sets = {
            identifier: enchantment_tags.values(definition.get("exclusive_set", []))
            for identifier, definition in enchantments.items()
        }
        facts = []
        for identifier, definition in enchantments.items():
            supported = item_tags.values(definition["supported_items"])
            if "primary_items" in definition:
                item_tags.values(definition["primary_items"])
            exclusive = exclusive_sets[identifier]
            # Vanilla checks both sides. Some JSONs (Mending, Channeling,
            # Loyalty) omit a set and are excluded only by their counterpart.
            incompatible = {
                other for other, other_set in exclusive_sets.items()
                if other != identifier and (
                    "minecraft:" + other in exclusive or "minecraft:" + identifier in other_set
                )
            }
            facts.append({
                "id": identifier,
                "maxLevel": definition["max_level"],
                "anvilCost": definition["anvil_cost"],
                "bookCost": max(1, definition["anvil_cost"] // 2),
                "weight": definition["weight"],
                "primaryItemsRef": definition.get("primary_items"),
                "supportedItemIds": sorted({catalog_item(item) for item in supported}),
                "exclusiveSet": sorted(item.removeprefix("minecraft:") for item in exclusive),
                "incompatibleWith": sorted(incompatible),
                "treasure": "minecraft:" + identifier in enchantment_tags.values("#minecraft:treasure"),
                "curse": "minecraft:" + identifier in enchantment_tags.values("#minecraft:curse"),
                "tradeable": "minecraft:" + identifier in enchantment_tags.values("#minecraft:tradeable"),
                "inEnchantingTable": "minecraft:" + identifier in enchantment_tags.values("#minecraft:in_enchanting_table"),
            })
        anvil_class = "net/minecraft/world/inventory/AnvilMenu.class"
        version = json.loads(jar.read("version.json"))
        result = {
            "dataPackVersion": f"{version['pack_version']['data_major']}.{version['pack_version']['data_minor']}",
            "enchantmentCount": len(enchantments),
            "relevantFields": {identifier: {field: definition.get(field) for field in FIELDS} for identifier, definition in enchantments.items()},
            "enchantmentJsonSha256": {identifier: digest(jar.read(f"data/minecraft/enchantment/{identifier}.json")) for identifier in enchantments},
            "itemTagRoots": item_roots,
            "itemTags": dict(sorted(item_tags.records.items())),
            "enchantmentTags": dict(sorted(enchantment_tags.records.items())),
            "catalogFacts": facts,
            "anvilClassSha256": digest(jar.read(anvil_class)),
            "hasPackedIceBricksRecipe": "data/minecraft/recipe/packed_ice_bricks.json" in names,
        }
    disassembly = subprocess.run(
        [javap, "-J-Dfile.encoding=UTF-8", "-J-Duser.language=en", "-p", "-c", "-classpath", str(jar_path), "net.minecraft.world.inventory.AnvilMenu"],
        capture_output=True, check=True, text=True, encoding="utf-8", timeout=60,
    ).stdout
    # Strip only constant-pool reference numbers, preserving bytecode/operands/comments.
    result["anvilJavapNormalizedSha256"] = digest(re.sub(r"#\d+", "#", disassembly).replace("\r\n", "\n").encode())
    return result


def verify_deep_freeze(evidence: dict, output: Path) -> None:
    # Store aggregate facts only. Full 26.3 fields and tag records already
    # exist in the October evidence. Compare the new extractions directly.
    baseline = evidence["versions"]["26.3"]
    fields = ("relevantFields", "itemTags", "enchantmentTags", "catalogFacts")
    valid = True
    for version, record in evidence["versions"].items():
        comparison = {key: record[key] == baseline[key] for key in fields}
        reviewed = record["anvilJavapNormalizedSha256"] == REVIEWED_ANVIL[version]
        valid = valid and reviewed and all(comparison.values())
        evidence["versions"][version] = {
            **{key: record[key] for key in (
                "releaseTime", "metadataSha1", "clientJarSha1", "clientJarSize",
                "dataPackVersion", "enchantmentCount", "anvilClassSha256", "anvilJavapNormalizedSha256",
            )},
            "itemTagCount": len(record["itemTags"]),
            "enchantmentTagCount": len(record["enchantmentTags"]),
            "sha256": {key: digest(normalized(record[key])) for key in fields},
            "matchesJava263": comparison,
            "matchesReviewedAnvil": reviewed,
        }
    evidence.pop("manifestUrl")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    if not valid:
        raise SystemExit("Data or anvil review mismatch. Inspect the release before enabling support.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", type=Path, default=Path(tempfile.gettempdir()) / "anvilpilot-official-clients")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--javap", default=shutil.which("javap"))
    parser.add_argument("--checked-on", required=True, help="Actual verification date, YYYY-MM-DD")
    parser.add_argument("--deep-freeze", action="store_true", help="Verify 26.4 and 26.4.1 against 26.3")
    args = parser.parse_args()
    if not args.javap:
        parser.error("javap is required (this tool disassembles classes without executing the game)")
    javap_version = subprocess.run(
        [args.javap, "-version"], capture_output=True, check=True,
        text=True, encoding="utf-8", errors="replace", timeout=15,
    ).stdout.strip()
    major = re.match(r"\d+", javap_version)
    if major is None or int(major.group()) < 25:
        parser.error(f"Java 25+ javap is required; selected tool reports {javap_version}")
    print(json.dumps({"pid": os.getpid(), "launcherPid": os.getppid(), "cacheDir": str(args.cache_dir.resolve())}), flush=True)
    manifest_bytes = fetch(MANIFEST_URL)
    manifest = json.loads(manifest_bytes)
    evidence = {
        "checkedOn": args.checked_on,
        "manifestUrl": MANIFEST_URL,
        "manifestSha256": digest(manifest_bytes),
        "latestAtVerification": manifest["latest"],
        "method": "Official metadata/client SHA-1 verification; ZIP JSON tag closure; javap -p -c with only constant-pool indices normalized",
        "inGameRuntimeTested": False,
        "versions": {},
    }
    for identifier in (REVIEWED_ANVIL if args.deep_freeze else VERSIONS):
        entry = next(version for version in manifest["versions"] if version["id"] == identifier)
        if entry["type"] != "release":
            raise ValueError(f"Expected stable release for {identifier}")
        metadata = json.loads(verified_download(entry["url"], entry["sha1"], args.cache_dir / f"{identifier}-{entry['sha1']}.json"))
        client = metadata["downloads"]["client"]
        jar_path = args.cache_dir / f"{identifier}-{client['sha1']}.jar"
        verified_download(client["url"], client["sha1"], jar_path)
        evidence["versions"][identifier] = {
            "metadataUrl": entry["url"], "metadataSha1": entry["sha1"],
            "releaseTime": entry["releaseTime"], "clientJarUrl": client["url"],
            "clientJarSha1": client["sha1"], "clientJarSize": client["size"],
            **analyze(jar_path, args.javap),
        }
        print(f"Verified {identifier}: SHA-1, {len(evidence['versions'][identifier]['itemTags'])} recursive item tags", flush=True)
    if args.deep_freeze:
        verify_deep_freeze(evidence, args.output)
        return
    old, new = (evidence["versions"][identifier] for identifier in VERSIONS)
    comparison_keys = ("relevantFields", "itemTags", "enchantmentTags", "catalogFacts", "anvilJavapNormalizedSha256")
    evidence["comparison"] = {key + "Identical": old[key] == new[key] for key in comparison_keys}
    evidence["comparison"]["changedEnchantmentJson"] = [identifier for identifier in old["enchantmentJsonSha256"] if old["enchantmentJsonSha256"][identifier] != new["enchantmentJsonSha256"].get(identifier)]
    evidence["comparison"]["anvilClassIdentical"] = old["anvilClassSha256"] == new["anvilClassSha256"]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(evidence, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(evidence["comparison"]), flush=True)
    if not all(evidence["comparison"][key + "Identical"] for key in comparison_keys):
        raise SystemExit("Catalog equivalence not established; inspect evidence before enabling support")


if __name__ == "__main__":
    main()
