"""Launch the actual packaged Windows executable and verify HTTP payloads and reuse."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import urllib.request

exe = Path(sys.argv[1]).resolve()
with tempfile.TemporaryDirectory() as tmp:
    directory = Path(tmp)
    commands = [str(exe), "--no-browser", "--port", "0", "--data-dir", tmp]
    p = subprocess.Popen(commands, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    try:
        deadline = time.monotonic() + 40
        info = None
        while time.monotonic() < deadline:
            if p.poll() is not None:
                raise RuntimeError(f"Launcher exited early: {p.communicate()[0]}")
            try:
                info = json.loads((directory / "launcher.json").read_text())
                url = f"http://127.0.0.1:{info['port']}"
                with urllib.request.urlopen(url + "/api/launcher-health", timeout=2) as r:
                    health = json.load(r)
                assert health["app"] == "duskbound" and health["token"] == info["token"]
                assert health["version"] == "0.14.0"
                break
            except (OSError, ValueError, KeyError):
                time.sleep(.2)
        else:
            raise RuntimeError("Bundled launcher did not start.")
        for path, text in [("/", b"DUSKBOUND"), ("/rift-sound.js", b"DUSK_SOUND_BANK"), ("/rift-art.js", b"DUSK_SPRITES"), ("/menagerie-a.js", b"DUSK_SPRITES"), ("/menagerie-b.js", b"DUSK_SPRITES"), ("/menagerie-c.js", b"DUSK_SPRITES"), ("/nightfall-a.js", b"DUSK_SPRITES"), ("/nightfall-b.js", b"DUSK_SPRITES"), ("/game.js", b"createRun"), ("/app.js", b"renderSelect"), ("/art.js", b"data:image/webp"), ("/cards-art.js", b"DUSK_CARD_ART"), ("/sprites.js", b"DUSK_SPRITES"), ("/elite-art.js", b"DUSK_SPRITES"), ("/act-sprites-a.js", b"DUSK_SPRITES"), ("/act-sprites-b.js", b"DUSK_SPRITES"), ("/campaign-art.js", b"DUSK_ACT_ART"), ("/potion-art.js", b"DUSK_POTION_ART"), ("/relic-expansion-art.js", b"DUSK_EXPANSION_RELIC_ART"), ("/relic-vault-a.js", b"DUSK_RELIC_ART"), ("/relic-vault-b.js", b"DUSK_RELIC_ART"), ("/world-art.js", b"DUSK_WORLD_ART"), ("/sound-bank.js", b"DUSK_SOUND_BANK"), ("/sound.js", b"DuskSound"), ("/style.css", b"ascent-map")]:
            with urllib.request.urlopen(url + path, timeout=3) as r:
                body = r.read()
                assert r.status == 200 and text in body, path
        result = subprocess.run(commands, capture_output=True, text=True, timeout=40)
        assert result.returncode == 0 and "already running" in result.stdout, result
        print("Packaged executable served all game assets and reused its running instance.")
    finally:
        if sys.platform == "win32":
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], capture_output=True)
        else:
            p.terminate()
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()
