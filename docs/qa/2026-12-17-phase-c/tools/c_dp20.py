from dev import *
start("DP20")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
p("  before:", [(a[0], a[1], a[5]) for a in listing(dev, "2027-01-27", "2027-01-27")])
top(); m = mark(); tap("Plan my day", wait=4); x = shot("01-preview")
for i in range(4):
    if find("Use this plan"): break
    sh("input", "swipe", "540", "1700", "540", "800", "300"); time.sleep(0.8)
rules([{"method": "POST", "path": "/api/plan/adopt", "action": "drop_after", "times": 1}])
tap("Use this plan", wait=4); shot("02-after-adopt-dropped"); time.sleep(6); x = shot("03-after-10s"); since(m)
p("  server after:", [(a[0], a[1], a[5]) for a in listing(dev, "2027-01-27", "2027-01-27")])
p("  django adopt lines:", [l.strip() for l in open(DJ, encoding="utf-8", errors="replace").readlines()[-8:] if "adopt" in l])
rules([])
