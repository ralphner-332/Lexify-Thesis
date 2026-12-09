import sqlite3
import json
import glob
import os

print("=== DEEP INVESTIGATION PART 2: INSPECTING OLDER BACKUPS ===\n")

dbs = glob.glob("prisma/*.db*") + glob.glob("prisma/*.bak*")
for db_path in dbs:
    if os.path.isdir(db_path) or db_path.endswith('.corrupted_bak') or 'CORRUPTED' in db_path or 'BROKEN' in db_path:
        continue
    try:
        conn = sqlite3.connect(db_path)
        cur = conn.cursor()

        tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        if 'evaluations' not in tables:
            conn.close()
            continue

        eval_count = cur.execute("SELECT count(*) FROM evaluations").fetchone()[0]
        eval_cols = [c[1] for c in cur.execute("PRAGMA table_info(evaluations)").fetchall()]

        # Distinct sessions in evaluations
        eval_sessions = cur.execute("SELECT DISTINCT sessionId FROM evaluations").fetchall()
        
        has_targets = False
        target_info = []

        for (sess_id,) in eval_sessions:
            if not sess_id:
                continue
            
            # Select what exists
            query_cols = ["id", "modelSlot" if "modelSlot" in eval_cols else "''", "numericalScore", "criterionScores"]
            rows = cur.execute(f"SELECT {', '.join(query_cols)} FROM evaluations WHERE sessionId = ?", (sess_id,)).fetchall()
            
            by_model = {}
            for r in rows:
                slot = r[1] or 'MODEL_A'
                by_model.setdefault(slot, []).append(r)

            rounded_sums = {}
            for slot, m_rows in by_model.items():
                rounded_scores = []
                for r in m_rows:
                    try:
                        crit = json.loads(r[3])
                        form = next((c['score'] for c in crit if 'form' in c.get('criterionName', '').lower()), 0)
                        ans = next((c['score'] for c in crit if 'answer' in c.get('criterionName', '').lower()), 0)
                        rule = next((c['score'] for c in crit if 'rule' in c.get('criterionName', '').lower()), 0)
                        app = next((c['score'] for c in crit if 'app' in c.get('criterionName', '').lower()), 0)
                        conc = next((c['score'] for c in crit if 'conc' in c.get('criterionName', '').lower()), 0)
                        raw_pct = form + ans + rule + app + conc
                        out_of_5 = (raw_pct / 100.0) * 5.0
                        rem = out_of_5 - int(out_of_5)
                        rnd = int(out_of_5) + 1 if rem > 0.50 else int(out_of_5)
                        rounded_scores.append(rnd)
                    except Exception as e:
                        rounded_scores.append(0)
                rounded_sums[slot] = sum(rounded_scores)

            if 60 in rounded_sums.values() or 62 in rounded_sums.values() or 59 in rounded_sums.values():
                has_targets = True
                target_info.append(f"Session {sess_id}: rounded_sums = {rounded_sums}")
            elif len(rows) >= 15:
                target_info.append(f"Session {sess_id} ({len(rows)} evals): rounded_sums = {rounded_sums}")

        print(f"DB: {db_path} | Total evals: {eval_count} | Target match: {has_targets}")
        for t in target_info:
            print(f"  {t}")
        conn.close()
    except Exception as e:
        print(f"Error {db_path}: {e}")
