# MňamPlán. 🍳

**100% bezplatná česká Android aplikace na plánování jídelníčku, hlídání slev v českých obchodech a chytrý nákupní seznam.**  
Žádné předplatné, žádné reklamy, žádný povinný účet — všechna data zůstávají přímo v telefonu.

## Co aplikace umí

- **📅 Týdenní jídelníček (`Plán`)** — obědy i večeře podle rozpočtu, počtu porcí, oblíbeného obchodu a kuchyňských spotřebičů.
- **📦 Vaření na 2 dny (Meal Prep)** — jedním klepnutím spáruješ dva dny za sebou (uvaříš dvojitou dávku jednou, druhý den jen ohřeješ), nebo zapneš automatické párování v Nastavení.
- **🏷️ Živé akce a tematické týdny (`Akce`)** — aktuální slevy a letáky z vybraných českých obchodů (Lidl, Kaufland, Penny, Tesco, Albert, Billa, Rohlík.cz), detekce tematických týdnů (Řecký, Italský, Asijský, Mexický, Americký, Český) a generátor receptů s postupem přípravy i vaření z akčních surovin.
- **🛒 Chytrý nákupní seznam (`Nákup`)** — automaticky sečtené suroviny seřazené podle uliček, odškrtávání, sekce „Mám doma“, orientační ceny balení v obchodech a sdílení přes Android.
- **🔥 Swipování chutí (`Mňam?`) & Kuchařka (`Recepty`)** — 49 vestavěných českých receptů, vlastní recepty, vyhledávání fotek i výběr z galerie.
- **🌙 Tmavý režim & 💾 Záloha dat** — teplý tmavý režim včetně nativních systémových lišt a export/import vlastních receptů i nastavení do `.json`.
- **🚀 Automatické OTA aktualizace** — každé nové vydání v tomto repozitáři se přes GitHub Pages automaticky stáhne přímo do aplikace bez nutnosti přeinstalovávat APK.

## Struktura projektu

- `web/` — React + TypeScript + Vite aplikace (generuje `dist/` včetně `ota-manifest.json`).
- `android/` — nativní Android WebView obal (`cz.mnamplan.app`), čtečka živých akcí (`DealsFetcher.java`) a OTA updater (`OtaUpdater.java`).

## Lokální sestavení

```bash
# 1. Webová část + OTA manifest
cd web
npm ci
npm run build

# 2. Zkopírování do Android assets a sestavení APK
rm -rf ../android/app/src/main/assets/www
mkdir -p ../android/app/src/main/assets/www
cp -r dist/* ../android/app/src/main/assets/www/
cd ../android
gradle assembleRelease
```

> Poznámka: Pro podepsání release APK vlož vlastní keystore do `android/app/` a vytvoř lokální soubor `android/signing.properties` (není součástí Gitu).
