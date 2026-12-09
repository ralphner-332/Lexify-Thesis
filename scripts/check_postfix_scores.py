import json

def analyze_json(path):
    print(f"=== ANALYZING {path} ===")
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    by_model = {}
    for item in data:
        slot = item.get('modelSlot')
        by_model.setdefault(slot, []).append(item)
        
    for slot, rows in by_model.items():
        rounded_scores = []
        raw_pcts = []
        for r in rows:
            form = float(r.get('formScore', 0))
            ans = float(r.get('answerScore', 0))
            rule = float(r.get('ruleScore', 0))
            app = float(r.get('applicationScore', 0))
            conc = float(r.get('conclusionScore', 0))
            raw_pct = form + ans + rule + app + conc
            raw_pcts.append(raw_pct)
            out_of_5 = (raw_pct / 100.0) * 5.0
            rem = out_of_5 - int(out_of_5)
            # Custom rounding: > 0.50 up, <= 0.50 down
            rnd = int(out_of_5) + 1 if rem > 0.50 else int(out_of_5)
            rounded_scores.append(rnd)
        print(f"Slot: {slot} ({len(rows)} items)")
        print(f"  Raw Mean Pct: {sum(raw_pcts)/len(raw_pcts):.2f}%")
        print(f"  Rounded Sum: {sum(rounded_scores)}/75")
        print(f"  Rounded List: {rounded_scores}")

analyze_json('exports/preliminary-test-post-fix-v2.json')
print()
analyze_json('exports/preliminary-test-post-fix.json')
