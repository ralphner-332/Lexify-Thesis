import sqlite3
import json
import glob
import os

print("=== DEEP INVESTIGATION: EVALUATION SCORES ACROSS DATABASES & BACKUPS ===\n")

dbs = glob.glob("prisma/*.db*") + glob.glob("prisma/*.bak*")
for db_path in dbs:
    if os.path.isdir(db_path) or db_path.endswith('.corrupted_bak') or 'CORRUPTED' in db_path or 'BROKEN' in db_path:
        continue
    print(f"==================================================")
    print(f"INSPECTING: {db_path} ({os.path.getsize(db_path)} bytes)")
    print(f"==================================================")
    try:
        conn = sqlite3.connect(db_path)
        cur = conn.cursor()

        tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        if 'evaluations' not in tables:
            print("  No 'evaluations' table.")
            conn.close()
            continue

        eval_count = cur.execute("SELECT count(*) FROM evaluations").fetchone()[0]
        print(f"  Total evaluations: {eval_count}")

        # Columns in evaluations
        eval_cols = [c[1] for c in cur.execute("PRAGMA table_info(evaluations)").fetchall()]
        has_slot = 'modelSlot' in eval_cols
        
        # Distinct sessions in evaluations
        eval_sessions = cur.execute("SELECT DISTINCT sessionId FROM evaluations").fetchall()
        print(f"  Distinct sessionIds ({len(eval_sessions)}): {[r[0] for r in eval_sessions[:10]]}")

        # Check evaluations grouped by sessionId
        for (sess_id,) in eval_sessions:
            if not sess_id:
                continue
            rows = cur.execute("""
                SELECT id, modelSlot, numericalScore, criterionScores, createdAt, rubricVersion
                FROM evaluations
                WHERE sessionId = ?
                ORDER BY createdAt ASC
            """, (sess_id,)).fetchall()
            
            by_model = {}
            for r in rows:
                slot = r[1] or 'MODEL_A'
                by_model.setdefault(slot, []).append(r)

            # Check if this session has around 15 questions per model or 45 total
            rounded_sums = {}
            for slot, m_rows in by_model.items():
                num_scores = [r[2] for r in m_rows]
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

            print(f"  Session {sess_id} ({len(rows)} evals):")
            print(f"    Rounded sums: {rounded_sums}")
            # If 60, 62, 59 appears:
            if 60 in rounded_sums.values() or 62 in rounded_sums.values() or 59 in rounded_sums.values():
                print(f"    *** FOUND TARGET SCORE SET (60/62/59) in session {sess_id}! ***")
                for slot, m_rows in by_model.items():
                    print(f"      {slot} ({len(m_rows)} evals): numerical sum={sum(r[2] for r in m_rows)}, rounded={rounded_sums.get(slot)}")
                    print(f"        Rubric versions: {list(set(r[5] for r in m_rows))}")
                    print(f"        Dates: {m_rows[0][4]} to {m_rows[-1][4]}")

        conn.close()
    except Exception as e:
        print(f"  Error inspecting {db_path}: {e}")
    print("\n")
