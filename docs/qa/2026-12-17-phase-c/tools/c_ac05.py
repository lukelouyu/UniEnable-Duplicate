from dev import *
import sqlite3
start("AC05")
A = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"; AY = "67a334ec-0b2a-471d-8299-97de27af9bb2"
top(); tap("+ Add activity", wait=1.5); field(0); typ("AC05 B task"); hidekbd(); tap("Save activity", wait=3); shot("01-b-saved")
row = sqlite3.connect(DB).execute("select id, device_id from core_activity where name='AC05 B task'").fetchall(); p("  B row:", row)
B = row[0][1]; bid = row[0][0]; bid = f"{bid[:8]}-{bid[8:12]}-{bid[12:16]}-{bid[16:20]}-{bid[20:]}"
assert B != A
json.dump({"A": A, "B": B, "b_task": bid}, open(out("ids.json"), "w"), indent=1)
p("  A list:", [a[0] for a in listing(A)]); p("  B list:", [a[0] for a in listing(B)])
# foreign operations from B against A's task, and A against B's
for who, dev_, target in (("B->A", B, AY), ("A->B", A, bid)):
    p(f"  {who} PATCH:", api("PATCH", f"/activities/{target}", {"completed": True}, dev=dev_, raw=True))
    p(f"  {who} DELETE:", api("DELETE", f"/activities/{target}", dev=dev_, raw=True))
# both still intact
p("  A Team demo intact:", [a for a in listing(A) if a[1] == AY[:8]]); p("  B task intact:", [a for a in listing(B) if a[1] == bid[:8]])
# preview and adopt for A via API; for B on the phone
pa = api("POST", "/plan", {"date": "2027-01-27"}, dev=A, raw=True); p("  A preview contains B id:", bid in pa[1], "| code", pa[0])
ad = api("POST", "/plan/adopt", {"date": "2027-01-27", "items": [{"id": s["task"]["id"] if isinstance(s.get("task"), dict) else s.get("id"), "plannedStart": s["start"], "plannedEnd": s["end"]} for s in json.loads(pa[1])["items"]]}, dev=A, raw=True)
p("  A adopt:", ad[0], "contains B id:", bid in ad[1], ad[1][:200])
m = mark(); top(); tap("Plan my day", wait=4); x = shot("02-b-preview")
for i in range(4):
    if find("Use this plan"): break
    sh("input", "swipe", "540", "1700", "540", "800", "300"); time.sleep(0.8)
tap("Use this plan", wait=4); shot("03-b-adopted"); since(m)
p("  B list after:", listing(B)); p("  A list after:", [(a[0], a[5]) for a in listing(A)])
pb = api("POST", "/plan", {"date": "2027-01-27"}, dev=B, raw=True); p("  B preview contains any A id:", any(i in pb[1] for i in [AY]))
