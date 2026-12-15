"""Régénérer l'icône depuis la barre latérale avec Node.js, Playwright et Edge."""
from pathlib import Path
import subprocess
subprocess.run(['node', 'scripts/icon.cjs'], cwd=Path(__file__).resolve().parents[1], check=True)
