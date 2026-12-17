"""Chat send with scroll: chatscroll.py <tag> <role: Me|Them> <text>. Starts on chat screen.
Focus field, clear it, type, swipe up until Send is visible (keyboard kept open), tap Send, report."""
import os, re, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
EV = os.environ["EV"]; TAG, ROLE, TEXT = sys.argv[1:4]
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
x = xml(); tap(bounds(x, f'content-desc="{ROLE} is writing"'))
x = xml(); tap(bounds(x, 'class="android.widget.EditText"'))
sh("input", "keyevent", "KEYCODE_MOVE_END"); sh("input", "keyevent", *["KEYCODE_DEL"] * 30)
sh("input", "text", TEXT); time.sleep(0.8)
for i in range(4):
    x = xml(); b = bounds(x, 'content-desc="Send"')
    if b and b[3] - b[1] > 100: break
    sh("input", "swipe", "540", "1100", "540", "600", "300"); time.sleep(1)
shot("before"); k1 = kbd(); tabs = 'content-desc="Home"' in x
print(f"{ROLE}: scrolls={i} send={b} kbd_before={k1} tabs_hidden={not tabs}")
tap(b); time.sleep(0.8); x = xml(); shot("after")
print("history:", re.findall(r'content-desc="((?:Me|Them): [^"]*)"', x), "kbd_after=", kbd(),
      "send_enabled_after=", 'content-desc="Send"' in x and bool(re.search(r'content-desc="Send"[^>]*enabled="false"', x)) is False)
