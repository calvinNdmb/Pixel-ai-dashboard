"""Optional Raspberry Pi OS boot settings. Run check first. No service or reboot here."""
import argparse
import fcntl
import json
import os
import re
import stat
import tempfile
from contextlib import contextmanager
from pathlib import Path

BOOT = Path("/boot/firmware")
BACKUP = Path("/var/lib/pixel-quiet-boot.json")
MODEL = Path("/proc/device-tree/model")
LIGHTS = Path("/sys/class/backlight")
FILES = ("config.txt", "cmdline.txt")
FLAGS = ("quiet", "logo.nologo", "vt.global_cursor_default=0", "systemd.show_status=false")
KEYS = {arg.partition("=")[0] for arg in FLAGS} | {"splash"}


def plan(files):
    config, command = (files[name] for name in FILES)
    if not config.strip() or re.search(r"(?im)^\s*(cmdline|os_prefix)\s*=", config):
        raise ValueError("config.txt vide ou démarrage personnalisé. Vérifie les fichiers de démarrage.")
    if len(command.splitlines()) != 1 or command.count('"') % 2:
        raise ValueError("cmdline.txt doit contenir une seule ligne valide.")
    # Keep double-quoted kernel values intact, including spaces, and leave init arguments alone.
    words = re.findall(r'(?:[^\s"]|"[^"]*")+', command)
    end = words.index("--") if "--" in words else len(words)
    kernel = words[:end]
    if not any(w.startswith("root=") and w[5:] for w in kernel):
        raise ValueError("Paramètre root= absent de cmdline.txt. Modification refusée.")
    kept = [w for w in kernel if w.partition("=")[0] not in KEYS]
    line = " ".join([*kept, *FLAGS, *words[end:]]) + ("\r\n" if command.endswith("\r\n") else "\n")
    # The last section may only apply to a different model, e.g. [pi5].
    nl = "\r\n" if "\r\n" in config else "\n"
    block = nl.join(("# Pixel", "[all]", "disable_splash=1", ""))
    if not config.endswith(block):
        config += ("" if config.endswith("\n") else nl) + block
    return {"config.txt": config, "cmdline.txt": line}


@contextmanager
def directory(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        yield fd
    finally:
        os.close(fd)


def write(path, data):
    # Replace on the same filesystem. FAT boot partitions set permissions at mount time.
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        scratch = Path(tmp.name)
        try:
            tmp.write(data.encode())
            if path.exists():
                mode = stat.S_IMODE(path.stat().st_mode)
                if mode != stat.S_IMODE(scratch.stat().st_mode):
                    scratch.chmod(mode)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.replace(scratch, path)
            with directory(path.parent) as fd:
                os.fsync(fd)
        finally:
            scratch.unlink(missing_ok=True)


def backlights():
    devices = sorted(LIGHTS.glob("*"))
    if not devices:
        print("Aucun rétroéclairage détecté dans /sys/class/backlight.")
    for light in devices:
        driver = light / "device/driver"
        print(f"Rétroéclairage {light.name} · pilote {driver.resolve().name if driver.exists() else 'inconnu'}")


def configure(action):
    if action == "check":
        backlights()
    if not MODEL.exists() or not MODEL.read_bytes().startswith(b"Raspberry Pi") or not BOOT.is_mount():
        raise ValueError("Ce programme exige un Raspberry Pi avec /boot/firmware monté.")
    if action != "check" and os.geteuid() != 0:
        raise ValueError("Utilise sudo pour activer ou désactiver le démarrage silencieux.")
    with directory(BOOT) as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        apply(action)


def apply(action):
    if BACKUP.is_symlink() or any((BOOT / f).is_symlink() for f in FILES):
        raise ValueError("Lien symbolique inattendu. Modification refusée.")
    current = {name: (BOOT / name).read_bytes().decode() for name in FILES}
    if action == "check":
        target = plan(current)
        print("config.txt → [all] disable_splash=1")
        print("cmdline.txt →", *FLAGS, "· retrait de splash")
        print("Paramètres déjà appliqués." if target == current else "Aperçu uniquement. Aucun fichier modifié.")
        if BACKUP.exists():
            print(f"Sauvegarde présente dans {BACKUP}.")
        return
    if BACKUP.exists():
        saved = json.loads(BACKUP.read_bytes())
        if not isinstance(saved, dict) or set(saved) != set(FILES) or not all(isinstance(s, str) for s in saved.values()):
            raise ValueError("Sauvegarde invalide. Modification refusée.")
    elif action == "disable":
        print("Aucune sauvegarde de Pixel. Aucun fichier modifié.")
        return
    else:
        saved = current
    enabled = plan(saved)
    # Accept an interrupted operation, but never overwrite unrelated edits.
    for name in FILES:
        if current[name] not in (saved[name], enabled[name]):
            raise ValueError(f"{name} a changé. Vérifie {BACKUP} avant toute restauration.")
    if not BACKUP.exists():
        write(BACKUP, json.dumps(saved))
    target = enabled if action == "enable" else saved
    try:
        for name in FILES:
            if target[name] != current[name]:
                write(BOOT / name, target[name])
    except OSError:
        # Keep the backup even if rollback itself fails.
        for name in FILES:
            path = BOOT / name
            if target[name] != current[name] and path.read_bytes() == target[name].encode():
                write(path, current[name])
        raise
    if action == "disable":
        BACKUP.unlink()
        print("Fichiers de démarrage restaurés.")
    else:
        print(f"Démarrage silencieux activé. Sauvegarde dans {BACKUP}.")
    print("Les changements prennent effet au prochain démarrage.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Démarrage silencieux du Raspberry Pi de Pixel.")
    parser.add_argument("action", choices=("check", "enable", "disable"))
    try:
        configure(parser.parse_args().action)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Pixel · {error}\n")
