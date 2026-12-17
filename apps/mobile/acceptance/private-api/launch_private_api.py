"""Start a PRIVATE, throw-away copy of Luke's Django API for acceptance testing.

Why: docs/REAL_USER_E2E.md says to test against a private disposable Django, never the live API,
with the server clock frozen at Wed 27 Jan 2027 07:30 SGT.

What it does, without changing Luke's repo:
  1. Uses a NEW SQLite file you name (refuses Luke's own db.sqlite3), and creates its tables.
  2. Listens on 127.0.0.1 only (the Android emulator reaches it as http://10.0.2.2:<port>).
  3. Replaces core.plans.now_local (the backend's one clock, which its own tests also replace)
     with the time written in --clock-file. The file is read on every request, so a test can
     move the clock by rewriting it. If the file is missing or unreadable, requests fail:
     the server never silently falls back to the real time.

Example (PowerShell, from the repo root):
  ..\\unienabler-backend\\.venv\\Scripts\\python.exe apps\\mobile\\acceptance\\private-api\\launch_private_api.py `
     --backend ..\\unienabler-backend --db $env:TEMP\\qa-api.sqlite3 --clock-file $env:TEMP\\qa-clock.txt

The clock file holds one ISO time with its offset, e.g. 2027-01-27T07:30:00+08:00
"""
import argparse
import os
import sys
from datetime import datetime
from pathlib import Path

DEFAULT_CLOCK = "2027-01-27T07:30:00+08:00"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--backend", required=True, help="Path to Luke's unienabler-backend folder")
    parser.add_argument("--db", required=True, help="Path of a throw-away SQLite file (deleted and recreated)")
    parser.add_argument("--clock-file", required=True, help="File holding the frozen time; created if missing")
    parser.add_argument("--port", type=int, default=3001)
    parser.add_argument("--keep-db", action="store_true", help="Reuse --db instead of starting empty")
    args = parser.parse_args()

    backend = Path(args.backend).resolve()
    db = Path(args.db).resolve()
    clock_file = Path(args.clock_file).resolve()
    if not (backend / "manage.py").is_file():
        sys.exit(f"Not a Django backend folder: {backend}")
    if db == (backend / "db.sqlite3").resolve():
        sys.exit("Refusing to use the backend's own db.sqlite3. Give a throw-away file.")
    if db.exists() and not args.keep_db:
        db.unlink()
    if not clock_file.exists():
        clock_file.write_text(DEFAULT_CLOCK, encoding="utf-8")

    # Local, private settings only. Never the Render/Neon ones.
    for name in ("RENDER", "RENDER_EXTERNAL_HOSTNAME"):
        os.environ.pop(name, None)
    os.environ["DATABASE_URL"] = "sqlite:///" + db.as_posix()
    os.environ["DJANGO_DEBUG"] = "1"
    os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
    os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "0")
    os.environ.setdefault("RATE_LIMIT_WRITES_PER_MINUTE", "0")
    sys.path.insert(0, str(backend))
    os.chdir(backend)

    import django
    from django.core.management import call_command

    django.setup()
    from django.utils import timezone
    from core import plans

    def frozen_now():
        text = clock_file.read_text(encoding="utf-8").strip()
        moment = datetime.fromisoformat(text)
        if moment.tzinfo is None:
            raise RuntimeError(f"Clock file needs an offset, e.g. {DEFAULT_CLOCK}")
        return timezone.localtime(moment)

    plans.now_local = frozen_now
    print(f"[private-api] database: {db}")
    print(f"[private-api] clock: {clock_file} = {frozen_now().isoformat()}")
    call_command("migrate", interactive=False, verbosity=0)
    print(f"[private-api] ready on http://127.0.0.1:{args.port} (emulator: http://10.0.2.2:{args.port})", flush=True)
    call_command("runserver", f"127.0.0.1:{args.port}", use_reloader=False)


if __name__ == "__main__":
    main()
