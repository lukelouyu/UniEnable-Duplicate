from dev import *
start("DP12")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
TODAY = "from=2027-01-27&to=2027-01-27"
faults = [("offline", {"action": "offline"}), ("delay10s", {"action": "delay", "seconds": 10}),
          ("500", {"action": "status", "code": 500}), ("malformed", {"action": "malformed"})]
tab("Plan"); top(); tap("Today", exact=True, wait=2)
for name, f in faults:
    rules([{"method": "GET", "path": TODAY, "times": 1, **f}])
    top(); m = mark(); tap("Refresh", wait=0.5); shot(f"get-{name}-0.5s")
    time.sleep(10 if name == "delay10s" else 3); shot(f"get-{name}-after")
    since(m)
    m = mark(); r = find("Try again") and tap("Try again", wait=3) or tap("Refresh", wait=3)
    shot(f"get-{name}-retry"); since(m)
# preview faults: POST /api/plan
for name, f in faults:
    rules([{"method": "POST", "path": "/api/plan", "times": 1, **f}])
    top(); m = mark(); tap("Plan my day", wait=0.5); shot(f"plan-{name}-0.5s")
    time.sleep(10 if name == "delay10s" else 3); shot(f"plan-{name}-after"); since(m)
    m = mark()
    if find("Try again"): tap("Try again", wait=3)
    shot(f"plan-{name}-retry"); since(m)
    tap("Back", wait=2)
rules([])
p("  api after:", listing(dev))
