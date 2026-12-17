"""QA fault-injection proxy (outside Git). Listens on 0.0.0.0:3002, forwards to the private Django 127.0.0.1:3001.
Rules: rules.json next to this file, reread per request. A list of
  {"method": "GET", "path": "substring", "action": ..., "times": 1, ...}
actions:
  delay      - wait "seconds", then forward
  status     - don't forward; answer "code" with JSON "body" (default {"error": "injected"})
  malformed  - don't forward; answer 200 with "body_text" (default '{"items": [{"id": 1}]')
  drop_after - forward (server commits), then close the socket without answering
  offline    - close the socket without forwarding
"times" counts down per match (omit = unlimited); a used-up rule is skipped.
Every request is logged to proxy.log: time, method, path, action, upstream status."""
import http.client, json, os, socket, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
HERE = os.path.dirname(os.path.abspath(__file__)); RULES = os.path.join(HERE, "rules.json"); LOG = os.path.join(HERE, "proxy.log")
lock = threading.Lock()

def log(*a):
    with lock, open(LOG, "a", encoding="utf-8") as f: f.write(time.strftime("%H:%M:%S ") + " ".join(map(str, a)) + "\n")

def match(method, path):
    with lock:
        try: rules = json.load(open(RULES, encoding="utf-8"))
        except (OSError, ValueError): return None
        for r in rules:
            if r.get("method", method) == method and r.get("path", "") in path and r.get("times", 1) != 0:
                if "times" in r: r["times"] -= 1
                json.dump(rules, open(RULES, "w", encoding="utf-8"), indent=1)
                return r
    return None

class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def handle_any(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        r = match(self.command, self.path); act = r["action"] if r else "pass"
        if act == "offline":
            log(self.command, self.path, "OFFLINE"); self.close_connection = True
            self.connection.shutdown(socket.SHUT_RDWR); return
        if act in ("status", "malformed"):
            code = r.get("code", 200) if act == "status" else 200
            out = (json.dumps(r.get("body", {"error": "injected"})) if act == "status" else r.get("body_text", '{"items": [{"id": 1}]')).encode()
            log(self.command, self.path, f"INJECT {act} {code}")
            self.send_response(code); self.send_header("Content-Type", "application/json")
            if code == 429: self.send_header("Retry-After", str(r.get("retry_after", 5)))
            self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if act == "delay": time.sleep(r.get("seconds", 10))
        c = http.client.HTTPConnection("127.0.0.1", 3001, timeout=30)
        hdr = {k: v for k, v in self.headers.items() if k.lower() not in ("host", "connection")}
        c.request(self.command, self.path, body or None, hdr); resp = c.getresponse(); data = resp.read()
        log(self.command, self.path, act.upper() + (f" {r.get('seconds',10)}s" if act == "delay" else ""), "->", resp.status)
        if act == "drop_after":
            self.close_connection = True; self.connection.shutdown(socket.SHUT_RDWR); return
        self.send_response(resp.status)
        for k, v in resp.getheaders():
            if k.lower() not in ("transfer-encoding", "connection", "content-length"): self.send_header(k, v)
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)
    do_GET = do_POST = do_PATCH = do_DELETE = do_PUT = handle_any

if __name__ == "__main__":
    if not os.path.exists(RULES): json.dump([], open(RULES, "w"))
    log("proxy start"); ThreadingHTTPServer(("0.0.0.0", 3002), H).serve_forever()
