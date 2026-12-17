from dev import *
start("DP01")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
p("  remove DP02 row:", api("DELETE", "/activities/95b614df-2c7a-4af8-af41-edd2d6c38b6e", dev=dev, raw=True))
ids = seed(["F", "X", "Y", "Z", "L"], dev)
p("  api scores:", listing(dev))
rules([]); launch(); tab("Plan")
m = mark(); tap("Refresh", wait=3); shot("01-today")
tap("Tomorrow", wait=3); shot("02-tomorrow")
tap("7 days", wait=3); shot("03-week"); since(m)
# stale race: delay the next Today GET 6 s, then switch to Tomorrow immediately
rules([{"method": "GET", "path": "from=2027-01-27&to=2027-01-27", "action": "delay", "seconds": 6, "times": 1}])
m = mark(); tap("Today", exact=True, wait=0.3); tap("Tomorrow", wait=0.5); shot("04-tomorrow-while-today-delayed")
time.sleep(8); shot("05-after-delayed-today-arrived"); since(m)
# reverse: delay Tomorrow, switch to Today
rules([{"method": "GET", "path": "from=2027-01-28&to=2027-01-28", "action": "delay", "seconds": 6, "times": 1}])
m = mark(); tap("Tomorrow", wait=0.3); tap("Today", exact=True, wait=0.5); time.sleep(2); shot("06-today-while-tomorrow-delayed")
time.sleep(7); shot("07-after-delayed-tomorrow-arrived"); since(m); rules([])
