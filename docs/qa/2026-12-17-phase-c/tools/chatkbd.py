"""DEF-002 chat keyboard sequence. Start on the chat screen (Me selected, empty). Usage: chatkbd.py <tag>
Logs, per step: keyboard shown, tabs present, Send bounds/enabled, and saves png+xml into $EV."""
import os, re, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8")
ADB = r"C:\Users\lukel\Android\Sdk\platform-tools\adb.exe"
EV = os.environ["EV"]; TAG = sys.argv[1]

def sh(*a): return subprocess.run([ADB, "shell", *a], capture_output=True).stdout.decode("utf-8", "replace")
def xml():
    for _ in range(3):
        sh("uiautomator", "dump", "/sdcard/ui.xml")
        x = subprocess.run([ADB, "exec-out", "cat", "/sdcard/ui.xml"], capture_output=True).stdout.decode("utf-8", "replace")
        if "<node" in x: return x
        time.sleep(1)
    return x
def node(x, desc):
    m = re.search(r'<node [^>]*content-desc="' + re.escape(desc) + r'"[^>]*>', x)
    if not m: return None
    n = m.group(0); b = list(map(int, re.findall(r"\d+", re.search(r'bounds="([^"]*)"', n).group(1))))
    return dict(b=b, en='enabled="true"' in n, vis=b[3] > b[1])
def state(step):
    x = xml(); ime = "mInputShown=true" in sh("dumpsys", "input_method")
    open(f"{EV}/{TAG}-{step}.xml", "w", encoding="utf-8").write(x)
    open(f"{EV}/{TAG}-{step}.png", "wb").write(subprocess.run([ADB, "exec-out", "screencap", "-p"], capture_output=True).stdout)
    s = node(x, "Send"); msgs = re.findall(r'text="((?:Me|Them|You)[^"]*QA[^"]*|[^"]*QA[0-9][^"]*)"', x)
    print(f"{step:14} kbd={ime!s:5} tabs={node(x,'Home') is not None!s:5} send={s} back={node(x,'Back') is not None} msgs={msgs}", flush=True)
    return x, s
def tapn(n):
    b = n["b"]; sh("input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2)); time.sleep(1.2)
def field(x):
    m = re.search(r'<node [^>]*class="android.widget.EditText"[^>]*bounds="([^"]*)"', x)
    b = list(map(int, re.findall(r"\d+", m.group(1)))); sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(1.2)

x, _ = state("0-start")
field(x); x, s = state("1-me-focus")
sh("input", "text", "MeQA1"); time.sleep(0.8); x, s = state("2-me-typed")
if s and s["vis"] and s["en"]: tapn(s)
x, s = state("3-me-sent")
tapn(node(x, "Them is writing")); x, _ = state("4-them")
field(x); sh("input", "text", "ThemQA2"); time.sleep(0.8); x, s = state("5-them-typed")
if s and s["vis"] and s["en"]: tapn(s)
x, s = state("6-them-sent")
field(x); x, s = state("7-blank-kbd")
tapn(node(x, "Back")); time.sleep(1); x, _ = state("8-after-back")
