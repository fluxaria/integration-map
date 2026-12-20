#!/usr/bin/env python3
"""Validate an architecture map JSON with the same rules the API applies.

Usage:
    python3 validate.py map.json [more.json ...]

Standard library only. The shape comes from ../assets/architecture.schema.json,
which is generated from the API's zod schema, so it never drifts from it. On
top of the schema it checks what JSON Schema cannot express: ids unique within
each block, and every owner / from / to / via pointing at something that exists.

Errors make the map unusable (the API would reject it). Warnings do not, but
usually mean something was modelled wrong.

Exit code: 0 when every file is valid, 1 when any has errors, 2 on bad usage.
"""

import json
import re
import sys
from pathlib import Path

SCHEMA_FILE = Path(__file__).resolve().parent.parent / "assets" / "architecture.schema.json"

TYPES = {
    "object": lambda v: isinstance(v, dict),
    "array": lambda v: isinstance(v, list),
    "string": lambda v: isinstance(v, str),
    "boolean": lambda v: isinstance(v, bool),
    "integer": lambda v: isinstance(v, int) and not isinstance(v, bool),
    "number": lambda v: isinstance(v, (int, float)) and not isinstance(v, bool),
}


def fmt(path):
    return ".".join(str(p) for p in path) or "(root)"


def check_schema(value, schema, path, errors):
    """The subset of draft-07 the generated schema uses."""
    expected = schema.get("type")
    if expected and not TYPES[expected](value):
        errors.append((path, f"expected {expected}, got {type(value).__name__}"))
        return

    if "enum" in schema and value not in schema["enum"]:
        allowed = ", ".join(schema["enum"])
        errors.append((path, f"invalid value {json.dumps(value)}: expected one of {allowed}"))

    if isinstance(value, str) and "pattern" in schema and not re.search(schema["pattern"], value):
        hint = "YYYY-MM-DD" if schema.get("format") == "date" else schema.get("description", schema["pattern"])
        errors.append((path, f"invalid value {json.dumps(value)}: {hint}"))

    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in schema and value < schema["minimum"]:
            errors.append((path, f"must be >= {schema['minimum']}"))
        if "maximum" in schema and value > schema["maximum"]:
            errors.append((path, f"must be <= {schema['maximum']}"))

    if isinstance(value, dict):
        props = schema.get("properties", {})
        for key in schema.get("required", []):
            if key not in value:
                errors.append((path + [key], "required field is missing"))
        for key, item in value.items():
            if key in props:
                check_schema(item, props[key], path + [key], errors)
            elif schema.get("additionalProperties") is False:
                errors.append((path + [key], "unknown field"))

    if isinstance(value, list) and "items" in schema:
        for i, item in enumerate(value):
            check_schema(item, schema["items"], path + [i], errors)


def items_of(content, block):
    items = content.get(block) if isinstance(content, dict) else None
    return [(i, x) for i, x in enumerate(items) if isinstance(x, dict)] if isinstance(items, list) else []


def check_references(content, errors, warnings):
    def unique_ids(block):
        seen = set()
        for i, item in items_of(content, block):
            item_id = item.get("id")
            if item_id in seen:
                errors.append(([block, i, "id"], f'duplicate id "{item_id}"'))
            seen.add(item_id)
        return seen

    owners = unique_ids("owners")
    system_ids = unique_ids("systems")
    unique_ids("integrations")
    systems = {s.get("id"): s for _, s in items_of(content, "systems")}

    for i, system in items_of(content, "systems"):
        if "owner" in system and system["owner"] not in owners:
            errors.append((["systems", i, "owner"], f'unknown owner "{system["owner"]}"'))

    connected = set()
    for i, integ in items_of(content, "integrations"):
        for field in ("from", "to", "via"):
            ref = integ.get(field)
            if ref is not None and ref not in system_ids:
                errors.append((["integrations", i, field], f'unknown system "{ref}"'))
            connected.add(ref)
        if "owner" in integ and integ["owner"] not in owners:
            errors.append((["integrations", i, "owner"], f'unknown owner "{integ["owner"]}"'))

        via = systems.get(integ.get("via"))
        if via is not None and via.get("type") != "middleware":
            warnings.append((["integrations", i, "via"], f'"{integ["via"]}" is not type middleware'))
        if integ.get("from") is not None and integ.get("from") == integ.get("to"):
            warnings.append((["integrations", i], "from and to are the same system"))
        for field in ("from", "to"):
            node = systems.get(integ.get(field))
            if node is not None and node.get("type") == "middleware" and integ.get("via") is None:
                warnings.append(
                    (["integrations", i, field],
                     f'"{integ[field]}" is middleware: if the data only passes through it, '
                     "put it in via and point from/to at the real endpoints")
                )

    for i, system in items_of(content, "systems"):
        if system.get("id") not in connected:
            warnings.append((["systems", i], f'"{system.get("id")}" has no integrations'))


def validate(file, schema):
    try:
        content = json.loads(Path(file).read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        print(f"✗ {file}: {error}")
        return False

    errors, warnings = [], []
    check_schema(content, schema, [], errors)
    check_references(content, errors, warnings)

    if errors:
        print(f"✗ {file}: {len(errors)} error(s)")
        for path, message in errors:
            print(f"  {fmt(path)}: {message}")
    else:
        counts = ", ".join(f"{len(content[b])} {b}" for b in ("owners", "systems", "integrations"))
        print(f"✓ {file}: {counts}")

    if warnings:
        print(f"  {len(warnings)} warning(s):")
        for path, message in warnings:
            print(f"  ! {fmt(path)}: {message}")
    return not errors


def main(argv):
    if not argv:
        print("usage: python3 validate.py map.json [more.json ...]", file=sys.stderr)
        return 2
    schema = json.loads(SCHEMA_FILE.read_text(encoding="utf-8"))
    results = [validate(file, schema) for file in argv]
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
