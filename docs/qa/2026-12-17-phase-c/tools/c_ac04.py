from dev import *
start("AC04")
DBP = "/data/data/host.exp.exponent/databases/RKStorage-scoped-experience-%40anonymous%2Funienable-duplicate-50f1b403-3b8b-4e3a-ab0a-6a87e9cb3244"
def fill(email, pw):
    field(0); clear(80); typ(email); field(1); clear(40); typ(pw); hidekbd()
def btn(lbl):
    x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'<node [^>]*content-desc="' + re.escape(lbl) + r'"[^>]*clickable="true"[^>]*bounds="([^"]*)"', x)]
    return bs[-1]
m = mark()
fill("qa-b@example.test", "WrongPass9"); b = btn("Sign in"); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2); x1 = shot("01-wrong-password")
fill("nobody@example.test", "QaEight8"); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2); x2 = shot("02-unknown-address")
e1 = [t for t in texts(x1) if "didn't work" in t]; e2 = [t for t in texts(x2) if "didn't work" in t]; p("  same generic failure:", e1 == e2 and bool(e1), e1)
fill("qa-b@example.test", "QaEight8"); b = btn("Sign in"); c = (str((b[0]+b[2])//2), str((b[1]+b[3])//2))
sh("input", "tap", *c); sh("input", "tap", *c); time.sleep(2.5); shot("03-double-sign-in")
idb = sh("sqlite3", f"'{DBP}'", "\"select value from catalystLocalStorage where key='unienabler.deviceId'\"")
dump = sh("sqlite3", f"'{DBP}'", "\"select key, length(value) from catalystLocalStorage\""); p("  storage keys:", dump)
leak = sh("sh", "-c", f"\"sqlite3 '{DBP}' 'select value from catalystLocalStorage' | grep -c -i -e QaEight8 -e qa-b@\""); p("  credentials in storage (count):", leak)
ml = open(os.path.join(HERE, "metro2.log"), encoding="utf-8", errors="replace").read(); p("  credentials in Metro log:", "QaEight8" in ml or "qa-b@example" in ml)
launch(); 
if find("Close", exact=True): tap("Close", exact=True)
tab("Plan"); x = shot("04-after-relaunch"); p("  guest after relaunch:", "Account, using as a guest" in x)
idc = sh("sqlite3", f"'{DBP}'", "\"select value from catalystLocalStorage where key='unienabler.deviceId'\""); p("  device id survives:", idb == idc, idc)
p("  network during AC04:"); since(m)
