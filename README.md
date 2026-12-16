# WG Plan

App für unsere 7er-WG: rotierender Putzplan, gemeinsame Einkaufsliste und wöchentliches Ranking. Alle Daten liegen in Firebase Firestore und werden zwischen allen Handys synchronisiert.

## Funktionen
- **Putzplan:** Küche, Wischen, Kühlschrank, Müll, Staubsaugen, kleines Bad, großes Bad. Jede Woche hat jede Person genau eine Aufgabe. Das kleine Bad rotiert nur unter den Leuten, die es nutzen, das große Bad genauso.
- **Einkauf:** gemeinsame Liste zum Abhaken.
- **Ranking:** Von Freitag bis Sonntag bewertet jede Person anonym die Arbeit einer zugelosten anderen Person mit 1 bis 5 Sternen. Ab Montag sind die Ergebnisse und ein Gesamtranking für alle sichtbar.
- **WG:** Auswahl „Ich bin“, dunkles oder helles Design, Namen und Bad-Zuordnung.

## Aufbau
- `src/` App-Code (HTML + JS), `src/config.js` Firebase-Zugangsdaten
- `android/` Capacitor-Android-Projekt
- `web-extra/` Icons und Manifest für die Web-Version (iPhone)

## Bauen
```sh
npm install
npm run android   # APK: android/app/build/outputs/apk/release/ (Android SDK nötig)
npm run web       # Web-Version nach dist-web/, z. B. auf Netlify hochladen
```
Für die signierte Release-APK wird `keystore.properties` erwartet (Pfad über `WG_KEYSTORE_PROPS`). Keystore und Passwörter liegen nicht im Repository.

## Firestore-Regeln
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /{coll}/{id} {
      allow read, write: if coll in ['wg', 'done', 'items'];
    }
  }
}
```
