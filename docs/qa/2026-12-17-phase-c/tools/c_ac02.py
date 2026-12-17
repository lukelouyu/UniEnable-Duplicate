from dev import *
start("AC02")
PW = "QaDisposable8"   # synthetic, in-memory mock only
def submit_btn(x):
    bs = [(list(map(int, re.findall(r"\d+", b)))) for b in re.findall(r'<node [^>]*content-desc="Sign in"[^>]*clickable="true"[^>]*bounds="([^"]*)"', x)]
    return bs[-1] if bs else None
def attempt(label, email):
    field(0); clear(80)
    if email: typ(email)
    field(1); clear(40); typ(PW); hidekbd()
    x = xml(); b = submit_btn(x)
    if not b:
        sh("input", "swipe", "540", "1600", "540", "900", "300"); time.sleep(0.8); x = xml(); b = submit_btn(x)
    sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2)
    x = shot(label)
    email_val = re.findall(r' text="([^"]*)"[^>]*class="android.widget.EditText"', x)
    pw_node = re.search(r'<node [^>]*class="android.widget.EditText"[^>]*password="true"[^>]*>', x)
    p(f"  {label}: fields={email_val} password_masked={bool(pw_node)} errors={[t for t in texts(x) if '@' in t or 'email' in t.lower() and len(t) > 12]}")
    top()
m = mark()
for label, e in (("01-blank", ""), ("02-qa-c-at", "qa-c@"), ("03-space", "a b@example.test"), ("04-double-at", "a@@b.test"), ("05-valid", "qa-c@example.test")):
    attempt(label, e)
p("  network during AC02:"); since(m)
