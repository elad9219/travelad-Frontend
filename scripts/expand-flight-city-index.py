import argparse
import csv
import hashlib
import json
import math
import re
import unicodedata
from collections import defaultdict
from pathlib import Path


def normalize(value):
    return " ".join("".join(
        char for char in unicodedata.normalize("NFD", value)
        if not unicodedata.category(char).startswith("M")
    ).lower().split())


def qualified(*parts):
    return ", ".join(dict.fromkeys(
        normalize(p) for p in parts if p
    ))


def distance(lat, lon, city):
    phi1, phi2 = map(math.radians, (lat, city[5]))

    angle = (
        math.sin((phi2 - phi1) / 2) ** 2
        + math.cos(phi1)
        * math.cos(phi2)
        * math.sin(math.radians(city[6] - lon) / 2) ** 2
    )

    return 6371 * 2 * math.asin(min(1, math.sqrt(angle)))


def build(shards, airport_csv, airport_catalog, index_path):
    metadata = json.loads(
        (shards / "metadata.json").read_text(encoding="utf-8")
    )

    index = json.loads(
        index_path.read_text(encoding="utf-8")
    )

    if metadata["inputs"] != index["sources"]["cityInputs"]:
        raise ValueError(
            "City snapshot differs from the original index"
        )

    cities = {}

    for path in sorted(shards.glob("shard-*.json")):
        for rows in json.loads(
            path.read_text(encoding="utf-8")
        ).values():
            for city in rows:
                cities[city[0]] = city

    if len(cities) < 100000:
        raise ValueError("Incomplete city catalog")

    airports = {}
    metros = defaultdict(set)

    for line in airport_catalog.read_text(
        encoding="utf-8"
    ).splitlines():

        fields = line.split("\t")

        if fields[0] == "A":
            airports[fields[1]] = (
                float(fields[2]),
                float(fields[3]),
                fields[4],
                fields[6]
            )

        elif fields[0] == "M":
            for code in fields[2].split(","):
                metros[code].add(fields[1])

    by_name = defaultdict(set)
    by_query = defaultdict(set)

    for city_id, name, country, region, _, _, _, names in cities.values():
        country_name = metadata["countries"][country]

        for alias in set(names) | {normalize(name)}:
            by_name[country, alias].add(city_id)

            for query in {
                qualified(alias, country_name),
                qualified(alias, region, country_name)
            }:
                by_query[query].add(city_id)

    candidates = defaultdict(set)

    with airport_csv.open(
        encoding="utf-8", newline=""
    ) as source:

        for row in csv.DictReader(source):
            code = row["iata_code"]

            if (
                code not in airports
                or row["scheduled_service"] != "yes"
            ):
                continue

            lat, lon, country, _ = airports[code]

            if row["iso_country"] != country:
                continue

            municipality = row["municipality"]

            names = {
                normalize(municipality),
                normalize(
                    re.sub(
                        r"\s*\([^)]*\)\s*",
                        " ",
                        municipality
                    )
                )
            }

            ids = set().union(*(
                by_name.get((country, name), set())
                for name in names
                if name
            ))

            nearby = sorted(
                (
                    distance(lat, lon, cities[i]),
                    i
                )
                for i in ids
            )

            if not nearby or nearby[0][0] > 100:
                continue

            if (
                len(nearby) > 1
                and nearby[1][0] - nearby[0][0] < 10
            ):
                continue

            candidates[nearby[0][1]].add(code)

    existing = index["codes"]
    resolved = {}

    for city_id, codes in candidates.items():
        city = cities[city_id]
        country = metadata["countries"][city[2]]

        known = {
            existing[q]
            for q in (
                qualified(city[1], country),
                qualified(city[1], city[3], country)
            )
            if q in existing
        }

        if len(known) == 1:
            resolved[city_id] = next(iter(known))
            continue

        if known:
            continue

        common_metros = set.intersection(*(
            metros[code] for code in codes
        ))

        if len(common_metros) == 1:
            resolved[city_id] = next(iter(common_metros))

        elif len(codes) == 1:
            resolved[city_id] = next(iter(codes))

        else:
            large = {
                code for code in codes
                if airports[code][3] == "L"
            }

            if len(large) == 1:
                resolved[city_id] = next(iter(large))

    additions = {}

    for query, ids in by_query.items():
        if len(ids) == 1 and query not in existing:
            code = resolved.get(next(iter(ids)))

            if code:
                additions[query] = code

    index["codes"] = dict(
        sorted((existing | additions).items())
    )

    for query, code in {
        "astana, kazakhstan": "NQZ",
        "seoul, south korea": "SEL",
        "new delhi, delhi, india": "DEL",
        "mumbai, india": "BOM",
        "eilat, southern district, israel": "ETM",
    }.items():

        if index["codes"].get(query) != code:
            raise ValueError(
                f"Expected mapping missing: {query}"
            )

    index["sources"]["municipalityExpansion"] = {
        "airports": (
            "OurAirports (https://ourairports.com/data/), "
            "public domain"
        ),
        "airportSha256": hashlib.sha256(
            airport_csv.read_bytes()
        ).hexdigest(),
        "method": (
            "Same-country airport municipality, "
            "distance and ambiguity checks"
        ),
    }

    temp = index_path.with_suffix(".tmp")

    temp.write_text(
        json.dumps(
            index,
            ensure_ascii=False,
            separators=(",", ":")
        ),
        encoding="utf-8"
    )

    temp.replace(index_path)

    print(f"Cities indexed: {len(cities):,}")
    print(f"Added qualified names: {len(additions):,}")
    print(f"Total qualified names: {len(index['codes']):,}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    for name in (
        "shards",
        "airport_csv",
        "airport_catalog",
        "index_path"
    ):
        parser.add_argument(name, type=Path)

    args = parser.parse_args()

    build(
        args.shards,
        args.airport_csv,
        args.airport_catalog,
        args.index_path
    )