from dev import *
start("AC03")
EMAIL = "qa-b@example.test"
def fill(email, pw):
    field(0); clear(80); typ(email); field(1); clear(40); typ(pw); hidekbd()
def press(lbl):
    x = xml(); bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'<node [^>]*content-desc="' + re.escape(lbl) + r'"[^>]*clickable="true"[^>]*bounds="([^"]*)"', x)]
    if not bs or bs[-1][3] > 2010:
        sh("input", "swipe", "540", "1600", "540", "900", "300"); time.sleep(0.8); x = xml()
        bs = [list(map(int, re.findall(r"\d+", b))) for b in re.findall(r'<node [^>]*content-desc="' + re.escape(lbl) + r'"[^>]*clickable="true"[^>]*bounds="([^"]*)"', x)]
    b = bs[-1]; sh("input", "tap", str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2.2)
m = mark()
fill(EMAIL, "Qa7char"); press("Create account"); shot("01-seven-chars"); top()
fill(EMAIL, "QaEight8"); press("Create account"); shot("02-eight-chars")
tap("Account", wait=2); shot("03-account-signed-in")
for lbl in ("Sign out",):
    if find(lbl): tap(lbl, wait=2)
shot("04-signed-out")
tap("Create an account", exact=True, wait=2) if find("Create an account", exact=True) else None
fill("  QA-B@EXAMPLE.TEST  ", "QaEight8"); press("Create account"); x = shot("05-duplicate")
if find("Sign in instead"): tap("Sign in instead", wait=2)
x = shot("06-sign-in-instead"); p("  email retained:", re.findall(r' text="([^"]*)"[^>]*class="android.widget.EditText"', x))
p("  network during AC03:"); since(m)
