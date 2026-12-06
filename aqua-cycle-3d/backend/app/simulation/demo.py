"""Demo-mode sample generator.

Values are realistic-looking but invented. Every generated record is flagged
``is_demo=True`` in the database and labelled in the UI. Demo mode exists only
for users who have no measured samples; the default workflow is manual entry.
"""

import random
from datetime import datetime, timedelta, timezone

SOURCE_PROFILES = {
    "Bathroom": {"ph": (6.4, 7.6), "tds": (180, 480), "turbidity": (40, 160), "volume": (35, 90)},
    "Wash basin": {"ph": (6.6, 7.8), "tds": (150, 380), "turbidity": (25, 110), "volume": (12, 40)},
    "Laundry": {"ph": (7.4, 9.2), "tds": (320, 900), "turbidity": (35, 220), "volume": (45, 120)},
    "Kitchen": {"ph": (5.6, 7.2), "tds": (380, 1100), "turbidity": (90, 420), "volume": (18, 60)},
}


def generate_demo_sample(seed: int | None = None) -> dict:
    rng = random.Random(seed)
    source = rng.choice(list(SOURCE_PROFILES.keys()))
    profile = SOURCE_PROFILES[source]
    return {
        "source": source,
        "volume_l": round(rng.uniform(*profile["volume"]), 1),
        "ph": round(rng.uniform(*profile["ph"]), 2),
        "tds_ppm": round(rng.uniform(*profile["tds"])),
        "turbidity_ntu": round(rng.uniform(*profile["turbidity"]), 1),
        "collected_at": (datetime.now(timezone.utc) - timedelta(hours=rng.randint(1, 40))).replace(
            tzinfo=None
        ),
        "notes": "DEMO DATA — generated for demonstration, not a measured sample.",
        "is_demo": True,
    }
