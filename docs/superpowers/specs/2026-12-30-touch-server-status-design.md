# Touch-Kiosk: Server-Status-Zeile

**Zweck:** Reine Info am Kiosk: Dreht der Server frei (CPU)? Ist etwas fehlerhaft (Prometheus-Alerts)? Details per Tipp.

**Nicht-Ziele:** Alerts bearbeiten oder stummschalten, CPU-Verlauf, Benachrichtigungen.

## Ansätze
- **A, gewählt:** Der Kiosk fragt Prometheus direkt ab. Nur Frontend, funktioniert auch bei ausgefallenem Backend. Dafür stehen
  PromQL und Alert-Filter im Frontend.
- **B:** Das Backend liefert einen fertigen Status. Zentral, aber zwei Deployments und bei Backend-Ausfall blind.

## Verhalten
- Unterste Zeile des Dashboards: links CPU, rechts Alerts. Abfrage alle 30 s.
- CPU: Mittel über 2 Minuten (Node-Exporter), gelb ab 70 %, rot ab 90 %.
- Alerts: nur `firing`. Ausgeblendet: Severity `none` und `info` (`Watchdog`, `InfoInhibitor`, ...) sowie `NeedsWater`
  (steht in der Pflanzenkachel). Unbekannte Severities werden angezeigt.
- Tipp öffnet `/touch/alerts`: Name, Schweregrad, Beschreibung, feuert seit. Kritische zuerst. Zurück per Button oder nach 60 s.
- Prometheus nicht erreichbar: „nicht verfügbar“, nie „Keine Alerts“.
