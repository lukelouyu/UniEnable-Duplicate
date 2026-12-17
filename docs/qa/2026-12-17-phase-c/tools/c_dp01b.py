from dev import *
start("DP01")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
p("  api week range:", [a[0] for a in listing(dev, "2027-01-27", "2027-02-02")])
m = mark(); tap("7 days", wait=3)
for i in range(4):
    x = shot(f"08-week-scroll{i}")
    sh("input", "swipe", "540", "1700", "540", "700", "300"); time.sleep(1)
since(m)
