import json
import glob
import os

print("=== INSPECTING EXPORT JSON FILES ===\n")

json_files = glob.glob("exports/*.json")
for jf in json_files:
    print(f"==================================================")
    print(f"FILE: {jf} ({os.path.getsize(jf)} bytes)")
    print(f"==================================================")
    try:
        with open(jf, 'r', encoding='utf-8') as f:
            data = json.load(f)

        evals = []
        if isinstance(data, list):
            evals = data
        elif isinstance(data, dict):
            if 'evaluations' in data:
                evals = data['evaluations']
            elif 'results' in data:
                evals = data['results']
            elif 'records' in data:
                evals = data['records']
            else:
                evals = [data]

        print(f"  Entries count: {len(evals)}")
        if not evals:
            continue

        sample = evals[0]
        print(f"  Sample keys: {list(sample.keys())[:10]}")

        by_model = {}
        for e in evals:
            slot = e.get('modelSlot') or e.get('model') or e.get('slot') or 'UNKNOWN'
            by_model.setdefault(slot, []).append(e)

        for slot, rows in by_model.items():
            num_scores = [r.get('numericalScore', r.get('score', 0)) for r in rows]
            rounded_scores = []
            for r in rows:
                crit = r.get('criterionScores') or r.get('criteria') or []
                if isinstance(crit, str):
                    try:
                        crit = json.loads(crit)
                    except:
                        crit = []
                form = next((c['score'] for c in crit if 'form' in c.get('criterionName', c.get('name', '')).lower()), 0)
                ans = next((c['score'] for c in crit if 'answer' in c.get('criterionName', c.get('name', '')).lower()), 0)
                rule = next((c['score'] for c in crit if 'rule' in c.get('criterionName', c.get('name', '')).lower()), 0)
                app = next((c['score'] for c in crit if 'app' in c.get('criterionName', c.get('name', '')).lower()), 0)
                conc = next((c['score'] for c in crit if 'conc' in c.get('criterionName', c.get('name', '')).lower()), 0)
                raw_pct = form + ans + rule + app + conc
                out_of_5 = (raw_pct / 100.0) * 5.0
                rem = out_of_5 - int(out_of_5)
                rnd = int(out_of_5) + 1 if rem > 0.50 else int(out_of_5)
                rounded_scores.append(rnd)

            print(f"  Slot '{slot}' ({len(rows)} items):")
            print(f"    Numerical sum: {sum(num_scores)}")
            print(f"    Rounded sum (/75): {sum(rounded_scores)}/75 (list: {rounded_scores})")
            if 'rubricVersion' in rows[0]:
                print(f"    Rubric versions: {list(set(r.get('rubricVersion') for r in rows))}")
            if 'createdAt' in rows[0]:
                print(f"    Dates: {rows[0].get('createdAt')} to {rows[-1].get('createdAt')}")

    except Exception as err:
        print(f"  Error reading {jf}: {err}")
    print("\n")
