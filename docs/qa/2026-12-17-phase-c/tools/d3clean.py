"""DEF-003 clean-launch retest. d3clean.py seed | run | cleanup
seed: POSTs F,X,Y,Z (acceptance/seeds.ts values) under the app's device ID; saves IDs to $EV/d3-ids.json.
run: per zone (Asia/Singapore, Etc/UTC): cold@15:59Z, background/resume to 16:00Z, already-open Plan crossing
     16:00Z, cold@16:00Z. Checks Plan and Home, logs server requests. Always restores clock, zone and server clock.
cleanup: DELETEs exactly the saved IDs."""
import json, os, re, subprocess, sys, time, urllib.request as u
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
DJ = r"C:\Users\lukel\AppData\Local\Temp\claude\a6b4733983529f97\a9ade35b-45e9-43a6-a65b-7bc02fd950a5\tasks\bc61f76eu.output"
CLOCK = r"C:\Users\lukel\AppData\Local\Temp\claude\s\426412095482\scratchpad\qa\qa-clock.txt"
DEV = "3f0a947b-b9ff-4519-9f00-26f4514c7c0f"
EV = os.environ["EV"]; IDS = EV + "/d3-ids.json"; LOG = open(EV + "/d3-run.log", "a", encoding="utf-8")
SEEDS = {
 "F": dict(name="CS2113 T5 COM1-0210", date="2027-01-27", startTime="10:00", endTime="11:00", demand="MEDIUM", energy=3, sensory=4),
 "X": dict(name="Debug CG3207", date="2027-01-27", startTime="08:00", endTime="10:00", durationMin=25, demand="HIGH", energy=4, sensory=2, urgency=5, importance=5, commitment=4),
 "Y": dict(name="Team demo", date="2027-01-27", startTime="11:00", endTime="13:00", durationMin=25, demand="MEDIUM", energy=3, sensory=5, urgency=4, importance=3, commitment=3),
 "Z": dict(name="PRIVATE-73 review", date="2027-01-27", startTime="14:00", endTime="16:00", durationMin=50, demand="LOW", energy=2, sensory=1, urgency=2, importance=3, commitment=None),
}
NAMES = [s["name"] for s in SEEDS.values()]
def p(*a):
    s = " ".join(str(x) for x in a); print(s, flush=True); LOG.write(s + "\n"); LOG.flush()
def api(method, path, body=None):
    r = u.Request("http://127.0.0.1:3001/api/activities" + path, json.dumps(body).encode() if body else None,
                  {"X-Device-Id": DEV, "Content-Type": "application/json"}, method=method)
    return json.load(u.urlopen(r, timeout=8))
def sh(*a): return subprocess.run([ADB, "shell", *a], capture_output=True).stdout.decode("utf-8", "replace").strip()
def xml():
    for _ in range(5):
        sh("uiautomator", "dump", "/sdcard/ui.xml")
        x = subprocess.run([ADB, "exec-out", "cat", "/sdcard/ui.xml"], capture_output=True).stdout.decode("utf-8", "replace")
        if "<node" in x and "UniEnable-Duplicate" not in x: return x
        time.sleep(2)
    return x
def shot(n, x):
    open(f"{EV}/d3-{n}.xml", "w", encoding="utf-8").write(x)
    open(f"{EV}/d3-{n}.png", "wb").write(subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True).stdout)
def tab(name):
    x = xml(); m = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'<node [^>]*content-desc="' + name + r'"[^>]*class="android.view.View"[^>]*bounds="([^"]*)"', x)]
    if not m: m = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'content-desc="' + name + r'"[^>]*bounds="([^"]*)"', x)][-1:]
    b = m[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(3)
def loglen(): return len(open(DJ, encoding="utf-8", errors="replace").readlines())
def reqs(n): return [re.sub(r"^\[[^]]*\] ", "", l.strip()) for l in open(DJ, encoding="utf-8", errors="replace").readlines()[n:] if "Broken pipe" not in l]
def setclock(zone, utc_hms, server_iso):
    open(CLOCK, "w").write(server_iso)
    sh("cmd", "alarm", "set-timezone", zone)
    sh("date", "-u", "0126" + utc_hms[:2] + utc_hms[3:5] + "2027." + utc_hms[6:8])
    p("  clock:", sh("date"), "| utc", sh("date", "-u"), "| server", server_iso)
def check(label, after):
    """Plan then Home. after=True expects Jan 27 (four tasks, Up next CS2113)."""
    tab("Plan"); x = xml(); shot(label + "-plan", x)
    empty = "Nothing planned for today." in x; seen = [n for n in NAMES if n in x]
    ok_plan = (not empty and len(seen) == 4) if after else (empty and not seen)
    tab("Home"); x = xml(); shot(label + "-home", x)
    up = re.findall(r'text="([^"]*)"', x[x.find("Up next"):] if "Up next" in x else "")[:4]
    ok_home = ("CS2113 T5 COM1-0210" in x) == after
    p(f"  {label}: PLAN {'OK' if ok_plan else 'FAIL'} empty={empty} seen={len(seen)} | HOME {'OK' if ok_home else 'FAIL'} upnext={up}")
    return ok_plan and ok_home
def launch():
    sh("am", "force-stop", "host.exp.exponent"); time.sleep(1)
    sh("am", "start", "-a", "android.intent.action.VIEW", "-d", "exp://10.0.2.2:8081", "host.exp.exponent"); time.sleep(28)
BEFORE = ("15:59:00", "2027-01-26T23:59:00+08:00")
AFTER = ("16:00:30", "2027-01-27T00:00:30+08:00")
def run():
    results = {}
    try:
        for zone in ["Asia/Singapore", "Etc/UTC"]:
            z = "sgt" if "Singapore" in zone else "utc"; p(f"== zone {zone}")
            # 1 cold launch before midnight
            setclock(zone, *BEFORE); n = loglen(); launch()
            results[z + "-cold-1559"] = check(z + "-cold-1559", False); p("  requests:", reqs(n))
            # 2 background, cross midnight, resume
            sh("am", "start", "-W", "-a", "android.settings.DATE_SETTINGS"); time.sleep(2)
            setclock(zone, *AFTER); n = loglen()
            sh("input", "keyevent", "4"); time.sleep(4)
            results[z + "-resume-1600"] = check(z + "-resume-1600", True); p("  requests:", reqs(n))
            # 3 already-open Plan crossing midnight, no touches
            setclock(zone, *BEFORE); launch(); tab("Plan"); x = xml(); shot(z + "-open-1559-plan", x)
            p("  open plan before:", "empty" if "Nothing planned for today." in x else "NOT EMPTY")
            open(CLOCK, "w").write("2027-01-27T00:00:05+08:00")
            sh("date", "-u", "012615595027.50".replace("5027", "2027")); n = loglen()
            p("  clock set to 15:59:50Z, waiting 25 s with Plan open:", sh("date"))
            time.sleep(25); x = xml(); shot(z + "-open-1600-plan", x)
            seen = [m for m in NAMES if m in x]; ok = len(seen) == 4 and "Nothing planned for today." not in x
            p(f"  {z}-open-1600: PLAN {'OK' if ok else 'FAIL'} seen={len(seen)}"); p("  requests:", reqs(n))
            tab("Home"); x = xml(); shot(z + "-open-1600-home", x); okh = "CS2113 T5 COM1-0210" in x
            p(f"  {z}-open-1600: HOME {'OK' if okh else 'FAIL'}"); results[z + "-open-1600"] = ok and okh
            # 4 cold launch after midnight
            setclock(zone, *AFTER); n = loglen(); launch()
            results[z + "-cold-1600"] = check(z + "-cold-1600", True); p("  requests:", reqs(n))
    finally:
        open(CLOCK, "w").write("2027-01-27T07:30:00+08:00")
        sh("cmd", "alarm", "set-timezone", "Asia/Singapore"); sh("date", "-u", "012623302027.00")
        p("restored:", sh("date"), sh("getprop", "persist.sys.timezone"), "| server", open(CLOCK).read())
    p("RESULTS", json.dumps(results))
cmd = sys.argv[1]
if cmd == "seed":
    assert not os.path.exists(IDS), "ids file exists; clean up first"
    ids = {k: api("POST", "", v)["item"]["id"] for k, v in SEEDS.items()}
    json.dump(ids, open(IDS, "w"), indent=1); p("seeded", ids)
elif cmd == "run": run()
elif cmd == "cleanup":
    ids = json.load(open(IDS))
    for k, i in ids.items(): p("delete", k, i, api("DELETE", "/" + i))
    p("remaining Jan 20-Feb 3:", api("GET", "?from=2027-01-20&to=2027-02-03"))
