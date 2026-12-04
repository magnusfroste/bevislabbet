# Bevislabbet

Matematiskt resonemang och bevis för åk 7–9 – en utmaning för elever som vill mer än att räkna. Ren HTML, CSS
och JavaScript utan byggsteg; `core.js` är Skolappars stationsmotor (oförändrad), innehållet ligger i `app.js`.

## Stationer
1. **Figurtal** – bläddra mellan nio växande mönster (tändstickor, plattor, ramar, trappor) och öka figurnumret; sedan
   förutsäga figur 10–100, arbeta baklänges (”vilken figur har 205 stickor?”) och avgöra om en figur kan ha exakt N.
2. **Formelbyggaren** (utmaningen med flera vägar) – skriv en formel för figur n med en formelknappsats. Appen testar
   den på figur 1–8: varje formel som stämmer är rätt. Sedan visas andra sätt att se samma figur, färglagda
   (t.ex. ramen som 4n + 4, 4(n + 1), 2(n + 2) + 2n och (n + 2)² − n²).
3. **Bevisbyggaren** – bygg ett bevis av stegkort i rätt ordning; två fällkort per påstående (ett exempel i stället för
   bevis, samma bokstav för två tal, räknefel med parenteser) med en förklaring av just det misstaget. 15 påståenden.
4. **Motexempeljakten** – ett labb där man testar egna tal mot ett påstående, fäller det med ett motexempel eller säger
   att det alltid stämmer och väljer förklaringen som är ett bevis. 24 påståenden, t.ex. n² + n + 41 (motexempel n = 40)
   och 2ⁿ − 1 för primtal n (motexempel n = 11).
5. **Bildbevis** – 1 + 3 + 5 + … som kvadrater och 1 + 2 + … + n som en halv rektangel, med reglage; sedan stora summor,
   summor från mitten och baklänges.
6. **Blandat prov** – 8 frågor ur en bank på 25, med förklaring av varje fel svar.

## Upplägg
- Varje station börjar med en modell att utforska eller ett genomgånget exempel, sedan en omgång på 5–8 uppgifter.
- Nivåstege: Nivå 1 (åk 7–8) → Nivå 2 (åk 9) → **Kluring** (gymnasiesmak). Två rätt i rad på första försöket ger nivå upp,
  en uppgift som missas två gånger ger nivå ner. Högsta nivå visas på resultatet och på startsidan.
- Ledtrådar i tre steg (knuff → metod → ett steg på vägen), aldrig svaret direkt. Rätt på första försöket ger en stjärna,
  utan ledtråd en till. Missade uppgifter kommer tillbaka senare i omgången. Inga klockor.
- Efter varje svar: varför (resonemanget), och vid fel en förklaring av det typiska misstaget.
- Varje resultat slutar med ”Det här kan du nu” kopplat till Lgr22.

## Lgr22 (`curriculum.json`)
- **MA.7-9.2.4** Mönster i talföljder och geometriska mönster samt hur de konstrueras, beskrivs och uttrycks generellt.
- **MA.7-9.2.2** Variablers användning i algebraiska uttryck, formler, ekvationer och funktioner.
- **MA.7-9.1.1** Reella tal och deras egenskaper samt talens användning i matematiska situationer.
- **MA.7-9.6.1** Strategier för att lösa matematiska problem i olika situationer och inom olika ämnesområden samt värdering av valda strategier och metoder.

Utan konto, utan reklam, inget lämnar enheten (stjärnor, nivåer och ljudval i `localStorage`). Ljud görs i webbläsaren
och appen fungerar utan ljud. Kodsnutten `kotten.js` rapporterar `round_start`, `level`, `hint`, `round_done` och `sound_off`.
