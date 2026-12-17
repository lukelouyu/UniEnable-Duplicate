from dev import *
import sqlite3
start("DP02")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
p("  precondition list:", listing(dev))
launch(); tab("Plan"); shot("01-plan-empty")
tap("+ Add activity"); shot("02-add")
# blank
tap("Save activity"); x = shot("03-blank-save"); hidekbd()
m = mark()
# 121 characters
tap("Activity name", scroll=False) if find("Activity name") else None
field(0); clear(); typ("A" * 121); x = shot("04-121"); hidekbd()
val = re.search(r'class="android.widget.EditText"[^>]*', x) and re.search(r' text="([^"]*)"[^>]*class="android.widget.EditText"', x)
p("  field length after typing 121:", len(val.group(1)) if val else "?")
tap("Save activity"); shot("05-121-save"); hidekbd()
since(m)
# valid name, defaults, double tap
field(0); clear(); typ("Read chapter 3"); hidekbd()
for _ in range(3):
    b = find("Save activity")
    if b and b[3] - b[1] > 100 and b[3] < 2010: break
    sh("input", "swipe", "540", "1700", "540", "900", "300"); time.sleep(0.8)
m = mark(); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2))
time.sleep(3); shot("06-saved"); posts = [l for l in since(m) if "POST" in l]; p("  POST count:", len(posts))
db = sqlite3.connect(DB)
rows = db.execute("select id,date,start_time,end_time,duration_min,demand,importance,urgency,commitment,completed from core_activity where device_id=? and name='Read chapter 3'", (dev,)).fetchall()
p("  rows:", rows)
aid = rows[0][0]; aid = f"{aid[:8]}-{aid[8:12]}-{aid[12:16]}-{aid[16:20]}-{aid[20:]}"
p("  api:", [a for a in listing(dev) if a[0] == "Read chapter 3"])
json.dump({"device": dev, "ids": {"R": aid}}, open(out("ids.json"), "w"))
# done then reopen
tap("Read chapter 3"); shot("07-detail")
m = mark(); tap("Mark done", wait=2.5); shot("08-done"); p("  after done:", [a for a in listing(dev) if a[0] == "Read chapter 3"])
tap("Back"); time.sleep(1.5); shot("09-list-done-group")
tap("Read chapter 3"); tap("Reopen activity", wait=2.5); shot("10-reopened"); p("  after reopen:", [a for a in listing(dev) if a[0] == "Read chapter 3"])
tap("Back"); time.sleep(1.5); shot("11-list-after-reopen"); since(m)
