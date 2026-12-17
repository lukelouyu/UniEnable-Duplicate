from dev import *
start("DP09")
dev = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
X, Y = "018f2b92-d41f-4ede-a3b2-f351aa5db801", "67a334ec-0b2a-471d-8299-97de27af9bb2"
def alive(): return [a[0] for a in listing(dev) if a[1] in (X[:8], Y[:8])]
# confirm the dialog already open (X)
m = mark(); x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'(?:text|content-desc)="Delete activity"[^>]*bounds="([^"]*)"', x)]
b = bs[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2)
shot("01-x-pending"); since(m); p("  server X,Y alive:", alive())
# run A: delete Y while X pending
m = mark(); tap("Team demo", wait=2); tap("Delete activity", wait=1.5)
x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'(?:text|content-desc)="Delete activity"[^>]*bounds="([^"]*)"', x)]
b = bs[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2.5)
x = shot("02-y-pending-x-committed"); since(m); p("  server alive:", alive(), "| undo offers:", [t for t in texts(x) if "Undo" in t or "deleted" in t.lower() or "removed" in t.lower()])
# undo Y
m = mark(); tap("Undo", wait=2); shot("03-y-undone"); since(m); p("  server alive:", alive())
# run B: rejected DELETE. Delete Y, then leave the tab (commits) with DELETE rejected 500
rules([{"method": "DELETE", "path": Y, "action": "status", "code": 500, "times": 1}])
m = mark(); tap("Team demo", wait=2); tap("Delete activity", wait=1.5)
x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'(?:text|content-desc)="Delete activity"[^>]*bounds="([^"]*)"', x)]
b = bs[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2)
shot("04-y-pending"); tab("Home"); time.sleep(2); tab("Plan"); time.sleep(3); x = shot("05-after-leave-rejected"); since(m)
p("  server alive:", alive(), "| Y shown:", "Team demo" in x)
top(); tap("Refresh", wait=3); x = shot("06-refresh"); p("  Y shown after refresh:", "Team demo" in x); rules([])
