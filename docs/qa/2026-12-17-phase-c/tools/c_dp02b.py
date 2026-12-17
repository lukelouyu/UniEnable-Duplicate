from dev import *
start("DP02")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"; aid = "95b614df-2c7a-4af8-af41-edd2d6c38b6e"
json.dump({"device": dev, "ids": {"R": aid}}, open(out("ids.json"), "w"))
m = mark()
tap("Read chapter 3"); shot("07-detail")
tap("Mark done", wait=2.5); shot("08-done"); p("  after done:", listing(dev))
tap("Back"); time.sleep(1.5); shot("09-list-done-group")
tap("Read chapter 3"); tap("Reopen activity", wait=2.5); shot("10-reopened"); p("  after reopen:", listing(dev))
tap("Back"); time.sleep(1.5); shot("11-list-after-reopen"); since(m)
