"""Quick add with keyboard open: qadd.py <tag> <name>. Starts on the Quick add form.
Focus name, type, scroll until Save is visible with the keyboard still open, tap once, report server log lines."""
import os, re, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
DJ = r"C:\Users\lukel\AppData\Local\Temp\claude\a6b4733983529f97\a9ade35b-45e9-43a6-a65b-7bc02fd950a5\tasks\bc61f76eu.output"
EV = os.environ["EV"]; TAG, NAME = sys.argv[1:3]
def sh(*a): return subprocess.run([ADB, "shell", *a], capture_output=True).stdout.decode("utf-8", "replace")
def xml():
    for _ in range(4):
        sh("uiautomator", "dump", "/sdcard/ui.xml")
        x = subprocess.run([ADB, "exec-out", "cat", "/sdcard/ui.xml"], capture_output=True).stdout.decode("utf-8", "replace")
        if "<node" in x: return x
        time.sleep(1)
def bounds(x, pat):
    m = re.search(r'<node [^>]*' + pat + r'[^>]*bounds="([^"]*)"', x)
    return list(map(int, re.findall(r"\d+", m.group(1)))) if m else None
def tap(b): sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(1.2)
def kbd(): return "mInputShown=true" in sh("dumpsys", "input_method")
def shot(n): open(f"{EV}/{TAG}-{n}.png", "wb").write(subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True).stdout)
tap(bounds(xml(), 'class="android.widget.EditText"'))
sh("input", "keyevent", "KEYCODE_MOVE_END"); sh("input", "keyevent", *["KEYCODE_DEL"] * 60); sh("input", "text", NAME); time.sleep(0.8)
for i in range(6):
    x = xml(); b = bounds(x, 'content-desc="Save activity"')
    if b and b[3] - b[1] > 100: break
    sh("input", "swipe", "540", "1460", "540", "500", "300"); time.sleep(1)
shot("before")
print(f"scrolls={i} save={b} kbd={kbd()} tabs_hidden={'content-desc=\"Home\"' not in x} name_typed={NAME in x}")
n = len(open(DJ, encoding="utf-8", errors="replace").readlines())
tap(b); time.sleep(2.5)
print("server:", [l.strip() for l in open(DJ, encoding="utf-8", errors="replace").readlines()[n:] if "Broken pipe" not in l])
x = xml(); shot("after"); print("ui:", re.findall(r'text="(Added[^"]*)"', x), "kbd_after=", kbd())
