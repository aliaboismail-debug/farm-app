# Graph Report - farm-app  (2026-12-31)

## Corpus Check
- 110 files · ~70,818 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: .woff 4, .rules 1, .webmanifest 1)

## Summary
- 958 nodes · 5189 edges · 24 communities (22 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 54 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- format.js
- num
- features/needs.js
- list.js
- mealplan.js
- $
- features/pens.js
- features/sales.js
- home.js
- more.js
- jsqr.js
- features/meals.js
- domain/assistant.js
- sw.js
- ask
- parseCommand
- forms.js
- settings.js
- dbPut
- features/assistant.js
- stock.js
- render
- integrity.js

## God Nodes (most connected - your core abstractions)
1. `num()` - 196 edges
2. `today()` - 133 edges
3. `$` - 132 edges
4. `ic()` - 127 edges
5. `esc()` - 121 edges
6. `toast()` - 95 edges
7. `dlg()` - 89 edges
8. `fmtD()` - 85 edges
9. `usd()` - 83 edges
10. `showDlg()` - 74 edges

## Surprising Connections (you probably didn't know these)
- `countAns()` --indirect_call--> `isSold()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `profitAns()` --indirect_call--> `byNo()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `tagsOf()` --indirect_call--> `byNo()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `openForm()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/forms.js → js/domain/animals.js
- `listView()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/list.js → js/domain/animals.js

## Import Cycles
- 2-file cycle: `js/features/animal.js -> js/features/lifecycle.js -> js/features/animal.js`
- 2-file cycle: `js/features/animal.js -> js/features/qr.js -> js/features/animal.js`
- 3-file cycle: `js/features/animal.js -> js/features/forms.js -> js/features/qr.js -> js/features/animal.js`

## Communities (24 total, 2 thin omitted)

### Community 0 - "format.js"
Cohesion: 0.25
Nodes (13): curRate(), TAB, openRates(), D, S, sel, stack, V (+5 more)

### Community 1 - "num"
Cohesion: 0.05
Nodes (146): GROUP_WORDS, groupOf(), negRows(), pharmCalc(), pharmData(), supplierBalances(), tKind(), unpaidDebts() (+138 more)

### Community 2 - "features/needs.js"
Cohesion: 0.07
Nodes (68): FEEDLIB, BREEDS, CPREQ, DMI, FRAMES, GAINS, STAGES, TDNREQ (+60 more)

### Community 3 - "list.js"
Cohesion: 0.10
Nodes (65): FACC, feedGroups(), TACC, secsText(), archKind(), fatRows(), isFat(), esc() (+57 more)

### Community 4 - "mealplan.js"
Cohesion: 0.12
Nodes (57): lastW(), feedItems(), activeCalf(), calc(), calcInt(), calcParams(), calcPlant(), costOf() (+49 more)

### Community 5 - "$"
Cohesion: 0.09
Nodes (56): noOf(), farmName(), stamp(), openQuickAdd(), exportXlsx(), openBulk(), opt, openMix() (+48 more)

### Community 6 - "features/pens.js"
Cohesion: 0.15
Nodes (47): pharmGroups(), itemPrice(), feedDay(), feedOn(), feedRange(), firstFeed(), headsOn(), logOf() (+39 more)

### Community 7 - "features/sales.js"
Cohesion: 0.10
Nodes (56): byNo(), isDead(), isScrap(), incNo(), INCOME_TYPES, incSYP(), incUSD(), UNITS (+48 more)

### Community 8 - "home.js"
Cohesion: 0.19
Nodes (18): suggestions(), breedAlerts(), overdue(), equipAlerts(), equipSummary(), nm(), SOON_DAYS, stockAlerts() (+10 more)

### Community 9 - "more.js"
Cohesion: 0.11
Nodes (36): clearNav(), loadNav(), saveNav(), BAR_MAX, DEFAULT_NAV, HOME, IDS, normalize() (+28 more)

### Community 10 - "jsqr.js"
Cohesion: 0.05
Nodes (38): binarize(), BitMatrix(), BitStream(), buildFunctionPatternMask(), computeDimension(), countBlackWhiteRun(), countBlackWhiteRunTowardsPoint(), decode() (+30 more)

### Community 11 - "features/meals.js"
Cohesion: 0.23
Nodes (15): MEAL_NAMES, periodCost(), planMeals(), SPLITS, TIMES, auto(), bindTabs(), f() (+7 more)

### Community 12 - "domain/assistant.js"
Cohesion: 0.05
Nodes (43): ABOVE, adgAns(), ADGCTX, ANIMALW, BELOW, BUYW, EXPLAIN, FEEDW (+35 more)

### Community 15 - "ask"
Cohesion: 0.10
Nodes (28): ask(), breedAns(), costAns(), countAns(), debtsAns(), findAnimals(), guideAns(), help() (+20 more)

### Community 16 - "parseCommand"
Cohesion: 0.16
Nodes (26): AD(), cut(), doctorOf(), esc(), money(), multiTreat(), nameFrom(), noRemind() (+18 more)

### Community 17 - "forms.js"
Cohesion: 0.18
Nodes (23): bornLetter(), freeNo(), lastLetter(), nextLetter(), nextNo(), noTaken(), parseNo(), suggestTag() (+15 more)

### Community 18 - "settings.js"
Cohesion: 0.20
Nodes (21): APPV, makeBackup(), parseBackup(), LATE_DEFAULT, lateTable(), openSettings(), checkAndNotify(), checkSalesDue() (+13 more)

### Community 19 - "dbPut"
Cohesion: 0.23
Nodes (19): restoreBackup(), dbAll(), dbClr(), dbDel(), dbPut(), hooks, loadAll(), openDB() (+11 more)

### Community 20 - "features/assistant.js"
Cohesion: 0.22
Nodes (14): afterClose(), cardHTML(), FN, html(), listen(), openAssistant(), speak(), gotoGuide() (+6 more)

### Community 21 - "stock.js"
Cohesion: 0.24
Nodes (15): STKERR(), stockRec(), FARM_SRC, OUT_SRC, availableOn(), EXPIRY_DAYS, KINDS, nm() (+7 more)

### Community 22 - "render"
Cohesion: 0.33
Nodes (10): setSet(), openIntro(), bovine(), leg(), openFetchRate(), spAuto(), spFetch(), spNorm() (+2 more)

### Community 23 - "integrity.js"
Cohesion: 0.36
Nodes (8): bad(), empty(), integrityChecks(), integrityKeys(), integrityTotal(), isDate(), LBL, NUMF

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `num()` connect `num` to `format.js`, `features/needs.js`, `list.js`, `mealplan.js`, `$`, `features/pens.js`, `features/sales.js`, `home.js`, `features/meals.js`, `domain/assistant.js`, `ask`, `parseCommand`, `forms.js`, `settings.js`, `dbPut`, `stock.js`, `render`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Should `num` be split into smaller, more focused modules?**
  _Cohesion score 0.052254249815225425 - nodes in this community are weakly interconnected._
- **Why does `today()` connect `num` to `format.js`, `features/needs.js`, `list.js`, `mealplan.js`, `$`, `features/pens.js`, `features/sales.js`, `home.js`, `features/meals.js`, `domain/assistant.js`, `ask`, `parseCommand`, `forms.js`, `settings.js`, `stock.js`, `render`, `integrity.js`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `features/needs.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06751054852320675 - nodes in this community are weakly interconnected._
- **Why does `$` connect `$` to `format.js`, `num`, `features/needs.js`, `list.js`, `mealplan.js`, `features/pens.js`, `features/sales.js`, `home.js`, `more.js`, `features/meals.js`, `forms.js`, `settings.js`, `dbPut`, `features/assistant.js`, `render`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `list.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10382293762575452 - nodes in this community are weakly interconnected._
- **Should `mealplan.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11845584346906399 - nodes in this community are weakly interconnected._