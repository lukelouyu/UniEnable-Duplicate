"""Emulator UI helper (diagnostic harness, outside Git).
ui.py dump <name>            -> saves screenshot + hierarchy, prints labelled nodes
ui.py tap <label-substring>  -> taps the first node whose content-desc or text contains it
ui.py type <text>            -> types text into the focused field
"""
import re, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
import os
EV = os.environ["EV"]

def adb(*a, out=False):
    r = subprocess.run([ADB, *a], capture_output=True)
    return r.stdout if out else r.returncode

def nodes():
    for _ in range(3):
        adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        x = adb("exec-out", "cat", "/sdcard/ui.xml", out=True).decode("utf-8", "replace")
        if "<node" in x:
            break
        time.sleep(1)
    res = []
    for m in re.finditer(r"<node [^>]*>", x):
        n = m.group(0)
        g = lambda k: (re.search(k + r'="([^"]*)"', n) or [None, ""])[1]
        b = [int(v) for v in re.findall(r"\d+", g("bounds"))]
        res.append(dict(text=g("text"), desc=g("content-desc"), click=g("clickable") == "true",
                        sel=g("selected") == "true", en=g("enabled") == "true", cls=g("class").split(".")[-1], b=b))
    return x, res

def show(res):
    for r in res:
        if r["text"] or r["desc"]:
            h = (r["b"][3] - r["b"][1]) / 2.75 if len(r["b"]) == 4 else 0  # px -> dp at 440 dpi
            print(("BTN " if r["click"] else "    ") + ("SEL " if r["sel"] else "") + ("DIS " if not r["en"] else "")
                  + f"{r['cls'][:10]:10} h={h:5.1f}dp | {r['text'][:45]!r} | {r['desc'][:80]} | {r['b']}")

cmd = sys.argv[1]
if cmd == "dump":
    name = sys.argv[2]
    x, res = nodes()
    open(f"{EV}\\{name}.xml", "w", encoding="utf-8").write(x)
    open(f"{EV}\\{name}.png", "wb").write(adb("exec-out", "screencap", "-p", out=True))
    show(res)
elif cmd == "tap":
    want = sys.argv[2]
    _, res = nodes()
    hit = next((r for r in res if want in r["desc"] or want == r["text"]), None) or next((r for r in res if want in r["text"]), None)
    if not hit:
        sys.exit(f"NOT FOUND: {want}")
    x1, y1, x2, y2 = hit["b"]
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    print("tapped", repr(hit["desc"] or hit["text"]))
elif cmd == "type":
    adb("shell", "input", "text", sys.argv[2].replace(" ", "%s"))
