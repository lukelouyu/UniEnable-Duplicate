from dev import *
import sqlite3
start("DP11")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
NAME = "Review slides DP11"
def rows(): return sqlite3.connect(DB).execute("select id,created_at from core_activity where device_id=? and name=?", (dev, NAME)).fetchall()
p("  rows before:", rows())
top(); tap("+ Add activity", wait=1.5); field(0); typ(NAME); hidekbd()
rules([{"method": "POST", "path": "/api/activities", "action": "drop_after", "times": 1}])
m = mark(); b = tap("Save activity", wait=1); shot("01-just-after-save")
time.sleep(9); shot("02-after-9s"); since(m)
p("  server rows now:", rows())
p("  django log tail:"); [p("   ", l.strip()) for l in open(DJ, encoding="utf-8", errors="replace").readlines()[-6:] if "Broken" not in l]
rules([])
# check list before retry
x = xml(); p("  draft retained:", NAME in x, "| buttons:", [t for t in texts(x) if t in ("Save activity", "Back", "Try again", "Check your list")])
