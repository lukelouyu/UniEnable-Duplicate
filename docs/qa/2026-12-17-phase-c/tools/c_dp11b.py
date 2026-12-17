from dev import *
import dev as _d, sqlite3
_d.DJ = "C:/Users/lukel/AppData/Local/Temp/claude/s/750309294049/scratchpad/django2.log"
start("DP11-rerun")
NAME = "Review slides DP11b"
def rows(): return sqlite3.connect(DB).execute("select id,device_id,idempotency_key,created_at from core_activity where name=?", (NAME,)).fetchall()
p("  rows before:", rows())
launch(); tab("Plan"); time.sleep(2); top(); tap("+ Add activity", wait=1.5); field(0); typ(NAME); hidekbd()
rules([{"method": "POST", "path": "/api/activities", "action": "drop_after", "times": 1}])
m = mark(); tap("Save activity", wait=1); shot("01-just-after-save")
time.sleep(9); shot("02-after-9s"); since(m)
r = rows(); p("  server rows now:", len(r), r)
p("  django log tail:"); [p("   ", l.strip()) for l in open(_d.DJ, encoding="utf-8", errors="replace").readlines()[-8:] if "Broken" not in l]
rules([])
x = xml(); p("  screen texts:", [t for t in texts(x) if NAME in t or t in ("Added", "Save activity", "Try again")])
p("  times listed:", x.count(NAME))
