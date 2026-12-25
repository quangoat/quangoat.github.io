# Projektportfolio Quang Anh Tran

Vier Projekte aus meiner Schulzeit und meinem Studium der Wirtschaftsinformatik an der HTW Berlin.

Live: https://quangoat.github.io

## Aufbau

- `index.html`: Inhalt und Gestaltung. Die Farben stehen ganz oben im Stil unter `:root`.
- `js/klappen.js`: Aufklappen, Menü und Großansicht der Bilder
- `js/objekte.js`: die 3D-Objekte. Jede Station (`class="platz"`, `data-objekt="..."`) hat eins, gebaut aus einfachen Formen.
- `js/three.module.min.js`, `js/RoundedBoxGeometry.js`, `js/RoomEnvironment.js`: [three.js](https://threejs.org) 0.170 (MIT-Lizenz)
- `schrift/`: Unbounded und Onest (SIL Open Font License)

Die Seite braucht keinen Build-Schritt. Bei reduzierter Bewegung stehen die Objekte still.
