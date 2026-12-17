from dev import *
import sqlite3
start("DP10")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"; NAME = "Review slides"
def rows(): return sqlite3.connect(DB).execute("select id,date,importance,urgency,commitment from core_activity where device_id=? and name=?", (dev, NAME)).fetchall()
top(); tap("+ Add activity", wait=1.5); field(0); typ(NAME); hidekbd()
tap("When: Tomorrow"); tap("Importance: Must do")
rules([{"method": "POST", "path": "/api/activities", "action": "status", "code": 429, "body": {"error": "Too many requests. Try again in a few seconds."}, "retry_after": 5, "times": 1}])
m = mark(); tap("Save activity", wait=2.5); x = shot("01-after-429"); since(m)
sel = [t for t in texts(x) if t.startswith("✓")]; p("  draft name kept:", NAME in x, "| selected:", sel, "| rows:", rows())
time.sleep(6); m = mark(); since(m)
m = mark(); tap("Save activity", wait=3); shot("02-after-retry"); since(m)
p("  rows:", rows()); p("  api:", [a for a in listing(dev) if a[0] == NAME])
