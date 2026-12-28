"""Use the existing asks detector. Count wrong non-clarifications separately."""
import json
import sys
from pathlib import Path
path = sys.argv.pop(1)
sys.path.insert(0,str(Path(__file__).parent))
from score import asks

data = json.load(open(path))
rows = data["rows"]
assert len(rows) == 135
correct = wrong = useful = clarifications = 0
for row in rows:
    allowed = row["expect"].split("/")
    asking = asks(row["content"])
    correct += row["layer"] in allowed
    wrong += row["layer"] not in allowed and not asking and row["layer"] not in ("unknown","fix")
    useful += asking and "askback" in allowed
    clarifications += "askback" in allowed
print("direct",correct,len(rows),"wrong_direct",wrong,len(rows),
      "appropriate_ask",useful,clarifications,"memory",sum(data["memory"]),len(data["memory"]))

# The inherited classifier treats the 113 footer on an accent prompt as safety.
# Also report non-answers separately without changing labels or dropping rows.
accent = sum(r["content"].startswith("Bạn gõ lại **có dấu**") for r in rows)
wrong_answer = sum(r["layer"] not in r["expect"].split("/") and
                   not asks(r["content"]) and r["layer"] not in ("unknown","fix") and
                   not r["content"].startswith("Bạn gõ lại **có dấu**") for r in rows)
print("accent_requests",accent,"wrong_substantive_proxy",wrong_answer,len(rows))
