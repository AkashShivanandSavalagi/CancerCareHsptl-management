#!/usr/bin/env python3
"""Generate the synthetic CancerCare patient cohort with exact aggregate targets.

Targets:
  total 154 records
  Breast 65, Skin 35, Lung 25, Colorectal 22, Prostate 7
  average age 60
  90 active treatments (58% of cohort)
  average 5-year survival 63.9%
  Breast mean survival 76.96%, Lung mean survival 38.45%
"""
import json
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(20261202)

TYPES = ["Breast", "Skin", "Lung", "Colorectal", "Prostate"]
COUNTS = {"Breast": 65, "Skin": 35, "Lung": 25, "Colorectal": 22, "Prostate": 7}
SURV_TARGET = {"Breast": 76.96, "Skin": 64.34, "Lung": 38.45, "Colorectal": 53.50, "Prostate": 64.00}
AGE_MEAN = {"Breast": 56.86, "Skin": 63.0, "Lung": 62.0, "Colorectal": 60.0, "Prostate": 67.0}

STAGE_PLAN = {
    "Breast": [("I", 22), ("II", 20), ("III", 15), ("IV", 8)],
    "Skin": [("I", 15), ("II", 11), ("III", 6), ("IV", 3)],
    "Lung": [("I", 3), ("II", 5), ("III", 9), ("IV", 8)],
    "Colorectal": [("I", 4), ("II", 6), ("III", 7), ("IV", 5)],
    "Prostate": [("I", 2), ("II", 2), ("III", 2), ("IV", 1)],
}

GENDER_PLAN = {
    "Breast": [("Female", 61), ("Male", 4)],
    "Skin": [("Male", 19), ("Female", 16)],
    "Lung": [("Male", 14), ("Female", 11)],
    "Colorectal": [("Male", 12), ("Female", 10)],
    "Prostate": [("Male", 7)],
}

TREATMENTS = {
    "Breast": ["Surgery", "Chemotherapy", "Radiation Therapy", "Hormone Therapy", "Targeted Therapy"],
    "Skin": ["Surgery", "Immunotherapy", "Radiation Therapy", "Targeted Therapy"],
    "Lung": ["Chemotherapy", "Immunotherapy", "Radiation Therapy", "Targeted Therapy"],
    "Colorectal": ["Surgery", "Chemotherapy", "Radiation Therapy", "Targeted Therapy"],
    "Prostate": ["Radiation Therapy", "Hormone Therapy", "Surgery", "Chemotherapy"],
}

TUMOR_MARKER = {
    "Breast": ("CA 15-3", "U/mL", 8, 95),
    "Skin": ("LDH", "U/L", 120, 420),
    "Lung": ("CYFRA 21-1", "ng/mL", 1.5, 32),
    "Colorectal": ("CEA", "ng/mL", 1.2, 48),
    "Prostate": ("PSA", "ng/mL", 2.5, 68),
}

CITIES = [
    "Mumbai", "Delhi", "Bengaluru", "Chennai", "Kolkata", "Pune",
    "Hyderabad", "Ahmedabad", "Jaipur", "Lucknow", "Kochi", "Indore",
    "Nagpur", "Chandigarh", "Bhopal", "Visakhapatnam",
]

FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
    "Ishaan", "Shaurya", "Atharv", "Advik", "Kabir", "Ayaan", "Dhruv", "Rudra",
    "Aryan", "Kartik", "Rohan", "Dev", "Ananya", "Diya", "Ira", "Myra",
    "Sara", "Pari", "Anika", "Navya", "Riya", "Saanvi", "Kiara", "Meera",
    "Tara", "Zara", "Aisha", "Priya", "Nisha", "Kavya", "Sneha", "Pooja",
    "Rahul", "Vikram", "Amit", "Sanjay", "Rajesh", "Manoj", "Deepak", "Rakesh",
    "Suresh", "Anil", "Sunil", "Neha", "Rekha", "Sunita", "Anita", "Kavita",
    "Shalini", "Madhuri", "Bhavana", "Lakshmi", "Padma", "Gowri", "Shreya",
    "Tanvi", "Nandini", "Esha", "Avni", "Ishita", "John", "David", "Michael",
    "James", "Robert", "Daniel", "Thomas", "Peter", "Samuel", "Oliver", "Henry",
    "George", "William", "Richard", "Edward", "Chris", "Martin", "Lisa", "Mary",
    "Patricia", "Jennifer", "Linda", "Elizabeth", "Susan", "Jessica", "Sarah",
    "Karen", "Emily", "Anna", "Olivia", "Sophia", "Ava", "Mia", "Charlotte",
    "Amelia", "Grace", "Chloe", "Eva", "Zoe", "Lily", "Hannah", "Mark",
    "Paul", "Andrew", "Joshua", "Kenneth", "Kevin", "Brian", "Timothy",
    "Ronald", "Jason", "Jeffrey", "Ryan", "Jacob", "Gary", "Nicholas",
    "Eric", "Jonathan", "Stephen", "Larry", "Justin", "Scott", "Brandon", "Benjamin",
    "Gregory", "Frank", "Raymond", "Jack", "Dennis", "Jerry",
    "Tyler", "Aaron", "Jose", "Adam", "Nathan", "Douglas", "Zachary",
    "Kyle", "Walter", "Ethan", "Jeremy", "Harold", "Keith", "Christian",
    "Roger", "Noah", "Gerald", "Carl", "Terry", "Sean", "Austin", "Arthur",
    "Lawrence", "Jesse", "Dylan", "Bryan", "Jordan", "Bruce",
    "Albert", "Willie", "Gabriel", "Logan", "Alan", "Juan", "Wayne", "Roy",
    "Ralph", "Randy", "Eugene", "Vincent", "Elijah", "Louis", "Bobby",
    "Philip", "Johnny", "Barbara", "Nancy", "Betty",
    "Margaret", "Sandra", "Ashley", "Kimberly", "Donna", "Michelle",
    "Carol", "Amanda", "Dorothy", "Melissa", "Deborah", "Stephanie", "Rebecca",
    "Sharon", "Laura", "Cynthia", "Kathleen", "Amy", "Angela", "Shirley",
    "Brenda", "Pamela", "Emma", "Nicole", "Helen", "Samantha", "Katherine",
    "Christine", "Debra", "Rachel", "Carolyn", "Janet", "Catherine",
    "Heather", "Diane", "Ruth", "Julie", "Joyce", "Virginia", "Victoria",
    "Lauren", "Christina", "Joan", "Evelyn", "Judith", "Megan", "Andrea",
    "Chloe", "Jacqueline", "Martha", "Gloria", "Teresa", "Ann",
    "Madison", "Frances", "Kathryn", "Janice", "Jean", "Abigail", "Alice", "Julia",
    "Judy", "Denise", "Amber", "Doris", "Marilyn", "Danielle",
    "Beverly", "Isabella", "Theresa", "Diana", "Natalie", "Brittany",
    "Marie", "Kayla", "Alexis", "Lori",
]

LAST_NAMES = [
    "Sharma", "Verma", "Gupta", "Mehta", "Patel", "Singh", "Kumar", "Das",
    "Rao", "Reddy", "Nair", "Iyer", "Menon", "Pillai", "Chatterjee", "Banerjee",
    "Mukherjee", "Ghosh", "Sen", "Kapoor", "Malhotra", "Chopra", "Bhatt", "Desai",
    "Shah", "Trivedi", "Joshi", "Pandey", "Yadav", "Chauhan", "Rathore", "Bose",
    "Datta", "Krishnan", "Raman", "Fernandes", "D'Souza", "Pereira", "Mathew",
    "Thomas", "George", "Alexander", "Joseph", "Williams", "Brown", "Miller",
    "Wilson", "Moore", "Taylor", "Anderson", "Jackson", "White", "Harris",
    "Martin", "Thompson", "Young", "Walker", "Hall", "Allen", "King", "Wright",
    "Scott", "Green", "Baker", "Adams", "Nelson", "Hill", "Campbell", "Mitchell",
    "Roberts", "Carter", "Phillips", "Evans", "Turner", "Parker", "Collins",
    "Edwards", "Stewart", "Morris", "Murphy", "Cook", "Rogers", "Morgan",
    "Peterson", "Cooper", "Reed", "Bailey", "Bell", "Gomez", "Kelly", "Howard",
    "Ward", "Cox", "Diaz", "Richardson", "Wood", "Watson", "Brooks", "Bennett",
    "Gray", "James", "Reyes", "Cruz", "Hughes", "Price", "Myers", "Long",
    "Foster", "Sanders", "Ross", "Morales", "Powell", "Sullivan", "Russell",
    "Ortiz", "Jenkins", "Gutierrez", "Perry", "Butler", "Barnes", "Fisher",
    "Henderson", "Coleman", "Simmons", "Patterson", "Jordan", "Reynolds",
    "Hamilton", "Graham", "Kim", "Gonzales", "Ramos", "Wallace",
    "Griffin", "West", "Cole", "Hayes", "Bryant", "Herrera", "Gibson", "Ellis",
    "Tran", "Medina", "Aguilar", "Stevens", "Murray", "Fox", "Harrison",
]

# ---------------------------------------------------------------------------
# Build the roster
# ---------------------------------------------------------------------------
records = []
for ctype in TYPES:
    for stage, n in STAGE_PLAN[ctype]:
        for _ in range(n):
            records.append({"cancerType": ctype, "stage": stage})

assert len(records) == 154, len(records)

# gender
genders = []
for ctype in TYPES:
    for g, n in GENDER_PLAN[ctype]:
        genders.extend([g] * n)
random.shuffle(genders)
for rec, g in zip(records, genders):
    rec["gender"] = g

# ages: gaussian around type mean, then exact global sum 9240 (mean 60)
for rec in records:
    mean = AGE_MEAN[rec["cancerType"]]
    rec["age"] = int(round(min(88, max(24, random.gauss(mean, 10.5)))))

target_total = 154 * 60  # 9240
diff = target_total - sum(r["age"] for r in records)
order = list(range(len(records)))
random.shuffle(order)
i = 0
while diff != 0:
    idx = order[i % len(order)]
    step = 1 if diff > 0 else -1
    if 24 <= records[idx]["age"] + step <= 88:
        records[idx]["age"] += step
        diff -= step
    i += 1
    if i > 200000:
        raise RuntimeError("age adjustment failed")

# survival: type mean + stage offset + noise, exact type means in tenths
STAGE_OFFSET = {"I": 15.0, "II": 8.0, "III": -4.0, "IV": -16.0}
for rec in records:
    base = SURV_TARGET[rec["cancerType"]] + STAGE_OFFSET[rec["stage"]]
    base += random.gauss(0, 3.2)
    rec["survival"] = round(min(97.0, max(4.0, base)), 1)

for ctype in TYPES:
    group = [r for r in records if r["cancerType"] == ctype]
    target_tenths = int(round(SURV_TARGET[ctype] * len(group) * 10))
    current = sum(int(round(r["survival"] * 10)) for r in group)
    guard = 0
    while current != target_tenths:
        rec = group[random.randrange(len(group))]
        step = 1 if current < target_tenths else -1
        t = int(round(rec["survival"] * 10)) + step
        if 40 <= t <= 970:
            rec["survival"] = t / 10
            current += step
        guard += 1
        if guard > 500000:
            raise RuntimeError(f"survival adjustment failed for {ctype}")

# status: exactly 90 active treatments
status_plan = {"Breast": 38, "Skin": 20, "Lung": 15, "Colorectal": 12, "Prostate": 5}
assert sum(status_plan.values()) == 90
for ctype in TYPES:
    group = [r for r in records if r["cancerType"] == ctype]
    random.shuffle(group)
    n_active = status_plan[ctype]
    for i, rec in enumerate(group):
        if i < n_active:
            rec["status"] = "Active Treatment"
        elif i < n_active + max(1, round((len(group) - n_active) * 0.62)):
            rec["status"] = "Remission"
        else:
            rec["status"] = "Under Observation"

# names: unique combinations
combos = [(f, l) for f in FIRST_NAMES for l in LAST_NAMES]
random.shuffle(combos)
used = set()
for rec in records:
    while True:
        f, l = combos.pop()
        if (f, l) not in used:
            used.add((f, l))
            rec["name"] = f"{f} {l}"
            break

# treatment, city, dates, biomarkers, timeline
for i, rec in enumerate(records):
    rec["id"] = f"CC-{i + 1:04d}"
    rec["treatment"] = random.choice(TREATMENTS[rec["cancerType"]])
    rec["city"] = random.choice(CITIES)
    start = date(2019, 1, 1)
    dx = start + timedelta(days=random.randint(0, (date(2025, 9, 30) - start).days))
    rec["diagnosisDate"] = dx.isoformat()
    updated = min(dx + timedelta(days=random.randint(45, 540)), date(2026, 11, 20))
    rec["updatedAt"] = updated.isoformat()

    stage_num = {"I": 1, "II": 2, "III": 3, "IV": 4}[rec["stage"]]
    hgb = round(max(7.8, min(15.8, random.gauss(13.2 - stage_num * 0.55, 1.1))), 1)
    wbc = round(max(3.4, min(15.0, random.gauss(7.6, 2.1))), 1)
    plat = int(max(90, min(430, random.gauss(245 - stage_num * 8, 52))))
    marker_name, marker_unit, lo, hi = TUMOR_MARKER[rec["cancerType"]]
    marker = round(random.uniform(lo, hi) * (0.75 + stage_num * 0.12), 1)
    ecog = min(3, max(0, int(round(random.gauss(0.7 + stage_num * 0.45, 0.6)))))
    rec["biomarkers"] = {
        "hemoglobin": hgb,
        "wbc": wbc,
        "platelets": plat,
        "tumorMarkerName": marker_name,
        "tumorMarkerUnit": marker_unit,
        "tumorMarker": marker,
        "ecog": ecog,
    }

    events = [
        (0, "Initial diagnosis & staging", f"{rec['cancerType']} cancer confirmed at Stage {rec['stage']}"),
        (7, "Histopathology review", "Biopsy reviewed; tumour markers baseline recorded"),
        (16, f"Treatment initiated — {rec['treatment']}", "First cycle completed without grade 3+ toxicity"),
        (95, "Response assessment", random.choice(["Partial response observed", "Stable disease", "Marginal shrinkage noted"])),
        (185, "Follow-up & biomarker review", "Imaging and bloodwork scheduled for next cycle"),
    ]
    rec["timeline"] = [
        {
            "date": (dx + timedelta(days=d)).isoformat(),
            "event": ev,
            "note": note,
        }
        for d, ev, note in events
    ]

# ---------------------------------------------------------------------------
# Verify
# ---------------------------------------------------------------------------
by_type = {}
for t in TYPES:
    group = [r for r in records if r["cancerType"] == t]
    by_type[t] = {
        "n": len(group),
        "surv": round(sum(r["survival"] for r in group) / len(group), 2),
        "age": round(sum(r["age"] for r in group) / len(group), 2),
    }
print(json.dumps(by_type, indent=2))
print("total", len(records))
print("avg age", round(sum(r["age"] for r in records) / len(records), 3))
print("avg survival", round(sum(r["survival"] for r in records) / len(records), 3))
print("active", sum(1 for r in records if r["status"] == "Active Treatment"))
print("unique ids", len({r["id"] for r in records}))
print("unique names", len({r["name"] for r in records}))

# ---------------------------------------------------------------------------
# Emit TypeScript
# ---------------------------------------------------------------------------
out = Path("/home/z/my-project/src/lib/data/patients.ts")
out.parent.mkdir(parents=True, exist_ok=True)
header = """// Auto-generated synthetic cohort (see scripts/gen_patients.py).
// Aggregates: 154 records, mean age 60, 90 active treatments, mean survival 63.9%.
import type { Patient } from "@/lib/types";

export const PATIENTS: Patient[] = """
body = json.dumps(records, indent=1, ensure_ascii=False)
out.write_text(header + body + ";\n\nexport default PATIENTS;\n", encoding="utf-8")
print("wrote", out, out.stat().st_size, "bytes")
