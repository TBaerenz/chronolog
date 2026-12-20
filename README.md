# ChronoLog – Geteilte Welt: Punkte- & Spieltracker

Vollständig lokale, offline-fähige Web-App zur Unterstützung des historischen Unterrichtsspiels **„Geteilte Welt: Der Kalte Krieg“** sowie optional **„Game of Thrones: Edition Antike Mittelmeerwelt“**.

## Eigenschaften

- **100 % lokal & datenschutzfreundlich:** Keine externen CDNs, Schriftarten, Bilder, Audio-Dateien oder API-Verbindungen.
- **Reines HTML5, CSS3 & Vanilla JavaScript (ES6+):** Direkt per Doppelklick auf `index.html` (`file://`) nutzbar oder über GitHub Pages hostbar.
- **Automatische Speicherung:** Spielstände, Teams, Einstellungen und das Zug-Protokoll werden automatisch im `localStorage` gespeichert. Zusätzlich stehen **JSON-Export & -Import** sowie ein Reset bereit.
- **Unterrichts- & Beamer-optimiert:** Hell-/Dunkel-Modus, hohe Kontraste für Teamfarben, integrierter Strategie- & Zug-Timer mit lokalem Signalton (Web Audio API), Undo-Funktion, Regel-Modal mit durchsuchbarer Kartenliste und Autocomplete.

## Lokale Nutzung

Öffne `index.html` einfach per Doppelklick in einem modernen Browser – es ist kein Build-Schritt und kein Internetzugang erforderlich.

## Automatisches Deployment auf GitHub Pages

1. Lade die Dateien (`index.html`, `styles.css`, `app.js`, `.github/workflows/deploy.yml`, `README.md`) in den Branch `main` deines GitHub-Repositories hoch.
2. Öffne auf GitHub die Repository-Einstellungen: **Settings → Pages**.
3. Wähle unter **Build and deployment → Source** die Option **GitHub Actions**.
4. Bei jedem Push auf `main` wird **ChronoLog** automatisch durch den Workflow `.github/workflows/deploy.yml` veröffentlicht. Alternativ kannst du den Workflow im Tab **Actions** manuell auslösen.

## Dateien

- `index.html` – Semantische Oberfläche & lokale Inline-SVG-Icons
- `styles.css` – Beamer-taugliches Hell-/Dunkel-Layout & Accordion-Animationen
- `app.js` – Spiel- & Punktelogik (exakte Halbpunkt-Arithmetik), Timer, Undo, Export/Import & `localStorage`
- `.github/workflows/deploy.yml` – GitHub Actions Deployment-Workflow für GitHub Pages
