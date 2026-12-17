from dev import *
start("TK09-run2")
seen = []
top()
for i in range(5):
    x = xml()
    for n in re.finditer(r'<node [^>]*clickable="true"[^>]*>', x):
        d = re.search(r'content-desc="([^"]*)"', n.group(0)).group(1)
        b = list(map(int, re.findall(r"\d+", re.search(r'bounds="([^"]*)"', n.group(0)).group(1))))
        if d and b[1] < 2010: seen.append((i, d))
    sh("input", "swipe", "540", "1700", "540", "1100", "400"); time.sleep(1)
cards = [d for _, d in seen if d not in ("Home", "Plan", "Communicate", "+ My phrase", "Open chat", "Account, using as a guest", "Try again")]
p("  distinct cards:", len(set(cards)), sorted(set(cards)))
