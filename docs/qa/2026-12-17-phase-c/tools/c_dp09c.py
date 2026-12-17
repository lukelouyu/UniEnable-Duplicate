from dev import *
start("DP09")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"; Y = "67a334ec-0b2a-471d-8299-97de27af9bb2"
rules([{"method": "DELETE", "path": Y, "action": "status", "code": 500, "times": 1}])
m = mark(); tap("Team demo", wait=2); tap("Delete activity", wait=1.5)
x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'(?:text|content-desc)="Delete activity"[^>]*bounds="([^"]*)"', x)]
b = bs[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2)
shot("07-y-pending-for-done"); tap("Done", exact=True, wait=3); x = shot("08-done-rejected"); since(m)
p("  server Y alive:", any(a[1] == Y[:8] for a in listing(dev)), "| Y shown:", "Team demo" in x)
top(); tap("Refresh", wait=3); x = shot("09-refresh-after-rejected"); p("  Y shown after refresh:", "Team demo" in x); rules([])
