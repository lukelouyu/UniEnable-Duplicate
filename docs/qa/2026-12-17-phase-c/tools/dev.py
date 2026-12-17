"""Shared helpers for Phase C device checks (outside Git). Evidence goes to $EV/<check>/."""
import json, os, re, subprocess, sys, time, urllib.request as u, urllib.error
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
HERE = os.path.dirname(os.path.abspath(__file__))
RULES, PLOG = os.path.join(HERE, "rules.json"), os.path.join(HERE, "proxy.log")
DJ = r"C:\Users\lukel\AppData\Local\Temp\claude\a6b4733983529f97\a9ade35b-45e9-43a6-a65b-7bc02fd950a5\tasks\bc61f76eu.output"
DB = r"C:\Users\lukel\AppData\Local\Temp\claude\s\426412095482\scratchpad\qa\qa-api.sqlite3"
EV = os.environ.get("EV", HERE); CHECK = "misc"; LOGF = None
SEEDS = {
 "F": dict(name="CS2113 T5 COM1-0210", date="2027-01-27", startTime="10:00", endTime="11:00", demand="MEDIUM", energy=3, sensory=4),
 "X": dict(name="Debug CG3207", date="2027-01-27", startTime="08:00", endTime="10:00", durationMin=25, demand="HIGH", energy=4, sensory=2, urgency=5, importance=5, commitment=4),
 "Y": dict(name="Team demo", date="2027-01-27", startTime="11:00", endTime="13:00", durationMin=25, demand="MEDIUM", energy=3, sensory=5, urgency=4, importance=3, commitment=3),
 "Z": dict(name="PRIVATE-73 review", date="2027-01-27", startTime="14:00", endTime="16:00", durationMin=50, demand="LOW", energy=2, sensory=1, urgency=2, importance=3, commitment=None),
 "L": dict(name="CS2113 L1 LT19", date="2027-01-29", startTime="16:00", endTime="18:00", demand="HIGH"),
}

def start(check):
    global CHECK, LOGF
    CHECK = check; os.makedirs(f"{EV}/{check}", exist_ok=True); LOGF = open(f"{EV}/{check}/run.log", "a", encoding="utf-8")
    p(f"===== {check} {time.strftime('%Y-%m-%d %H:%M:%S')} host | phone {sh('date')}")
def p(*a):
    s = " ".join(str(x) for x in a); print(s, flush=True)
    if LOGF: LOGF.write(s + "\n"); LOGF.flush()
def sh(*a): return subprocess.run([ADB, "shell", *a], capture_output=True).stdout.decode("utf-8", "replace").strip()
def xml():
    for _ in range(6):
        sh("uiautomator", "dump", "/sdcard/ui.xml")
        x = subprocess.run([ADB, "exec-out", "cat", "/sdcard/ui.xml"], capture_output=True).stdout.decode("utf-8", "replace")
        if "<node" in x and "UniEnable-Duplicate" not in x: return x
        time.sleep(1.5)
    return x
def texts(x=None):
    x = x or xml(); out = []
    for m in re.finditer(r'<node [^>]*>', x):
        t = re.search(r' text="([^"]*)"', m.group(0)).group(1); d = re.search(r'content-desc="([^"]*)"', m.group(0)).group(1)
        if t or d: out.append(t or d)
    return out
def out(name): import dev as _d; return f"{EV}/{_d.CHECK}/{name}"
def shot(name, x=None):
    x = x or xml(); open(f"{EV}/{CHECK}/{name}.xml", "w", encoding="utf-8").write(x)
    open(f"{EV}/{CHECK}/{name}.png", "wb").write(subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True).stdout)
    seen = [t for t in dict.fromkeys(texts(x)) if t not in ("Guest", "Account", "Tools")]
    p(f"  [{name}]", " | ".join(seen)[:900]); return x
def find(desc, x=None, exact=False):
    x = x or xml()
    for m in re.finditer(r'<node [^>]*>', x):
        n = m.group(0); d = re.search(r'content-desc="([^"]*)"', n).group(1); t = re.search(r' text="([^"]*)"', n).group(1)
        if (d == desc or t == desc) if exact else (desc in d or (desc == t)):
            b = list(map(int, re.findall(r"\d+", re.search(r'bounds="([^"]*)"', n).group(1))))
            if b[3] - b[1] > 40: return b
    return None
def tap(desc, exact=False, scroll=True, wait=1.2):
    for i in range(5):
        x = xml(); b = find(desc, x, exact)
        if b and 80 < b[1] and b[3] < 2010: break
        if b and b[3] >= 2010 and desc in ("Home", "Plan", "Communicate"): break
        if not scroll: break
        sh("input", "swipe", "540", "1700", "540", "900", "300"); time.sleep(0.8)
    if not b: raise RuntimeError("not found: " + desc)
    sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(wait); return b
def tab(name):
    x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'content-desc="' + name + r'"[^>]*bounds="([^"]*)"', x)]
    b = max(bs, key=lambda b: b[1]); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2.5)
def field(index=0):
    x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'class="android.widget.EditText"[^>]*bounds="([^"]*)"', x)]
    b = bs[index]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(1)
def typ(text): sh("input", "text", text.replace(" ", "%s")); time.sleep(0.6)
def clear(n=130): sh("input", "keyevent", "KEYCODE_MOVE_END"); sh("input", "keyevent", *["KEYCODE_DEL"] * n)
def back(): sh("input", "keyevent", "4"); time.sleep(1)
def kbd(): return "mInputShown=true" in sh("dumpsys", "input_method")
def hidekbd():
    if kbd(): back()
def launch(wait=28):
    sh("am", "force-stop", "host.exp.exponent"); time.sleep(1)
    sh("am", "start", "-a", "android.intent.action.VIEW", "-d", "exp://10.0.2.2:8081", "host.exp.exponent"); time.sleep(wait)
def rules(r): json.dump(r, open(RULES, "w", encoding="utf-8"), indent=1)
def mark(): return len(open(PLOG, encoding="utf-8").readlines())
def since(n):
    lines = [l.strip() for l in open(PLOG, encoding="utf-8").readlines()[n:]]
    p("  proxy:", *(["\n    " + l for l in lines] or [" (none)"])); return lines
def api(method, path, body=None, dev=None, raw=False):
    hdr = {"Content-Type": "application/json"}
    if dev: hdr["X-Device-Id"] = dev
    r = u.Request("http://127.0.0.1:3001/api" + path, json.dumps(body).encode() if body is not None else None, hdr, method=method)
    try:
        with u.urlopen(r, timeout=10) as resp: code, data = resp.status, resp.read()
    except urllib.error.HTTPError as e: code, data = e.code, e.read()
    return (code, data.decode()) if raw else json.loads(data)
def app_device():
    import sqlite3
    return sqlite3.connect(DB).execute("select device_id from core_activity order by created_at desc limit 1").fetchone()[0]
def seed(keys, dev):
    ids = {k: api("POST", "/activities", SEEDS[k], dev)["item"]["id"] for k in keys}
    json.dump({"device": dev, "ids": ids}, open(out("ids.json"), "w"), indent=1); p("  seeded", ids); return ids
def cleanup(dev, ids):
    for k, i in ids.items(): p("  delete", k, i, api("DELETE", f"/activities/{i}", dev=dev, raw=True))
def listing(dev, frm="2027-01-20", to="2027-02-10"):
    return [(a["name"], a["id"][:8], a["date"], a["completed"], a.get("priorityScore"), a.get("plannedStart")) for a in api("GET", f"/activities?from={frm}&to={to}", dev=dev)["items"]]

def top():
    for _ in range(3): sh("input", "swipe", "540", "600", "540", "1800", "250"); time.sleep(0.4)
    time.sleep(0.8)
