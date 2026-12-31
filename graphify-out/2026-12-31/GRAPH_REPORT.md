# Graph Report - farm-app  (2026-12-17)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 686 nodes · 4033 edges · 15 communities (13 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- $
- num
- features/needs.js
- list.js
- mealplan.js
- settings.js
- features/pens.js
- features/sales.js
- home.js
- more.js
- workers.js
- features/meals.js
- renderSheet
- sw.js

## God Nodes (most connected - your core abstractions)
1. `num()` - 171 edges
2. `$` - 120 edges
3. `ic()` - 113 edges
4. `today()` - 112 edges
5. `esc()` - 107 edges
6. `toast()` - 81 edges
7. `dlg()` - 77 edges
8. `showDlg()` - 63 edges
9. `fmtD()` - 63 edges
10. `usd()` - 61 edges

## Surprising Connections (you probably didn't know these)
- `openForm()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/forms.js → js/domain/animals.js
- `openDeadForm()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/lifecycle.js → js/domain/animals.js
- `fieldHTML()` --indirect_call--> `byNo()`  [INFERRED]
  js/ui/fields.js → js/domain/animals.js
- `listView()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/list.js → js/domain/animals.js
- `calves()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/mealbatch.js → js/domain/animals.js

## Import Cycles
- 2-file cycle: `js/features/animal.js -> js/features/lifecycle.js -> js/features/animal.js`
- 2-file cycle: `js/features/animal.js -> js/features/qr.js -> js/features/animal.js`
- 3-file cycle: `js/features/animal.js -> js/features/forms.js -> js/features/qr.js -> js/features/animal.js`

## Communities (15 total, 2 thin omitted)

### Community 0 - "$"
Cohesion: 0.08
Nodes (80): restoreBackup(), dbAll(), dbClr(), dbDel(), hooks, loadAll(), openDB(), req() (+72 more)

### Community 1 - "num"
Cohesion: 0.11
Nodes (68): pharmData(), supplierBalances(), tKind(), adg(), buyUSD(), isSold(), present(), profitBeforeFeed() (+60 more)

### Community 2 - "features/needs.js"
Cohesion: 0.07
Nodes (62): FEEDLIB, BREEDS, CPREQ, DMI, FRAMES, GAINS, STAGES, TDNREQ (+54 more)

### Community 3 - "list.js"
Cohesion: 0.11
Nodes (61): FACC, feedGroups(), negRows(), pharmCalc(), TACC, isDead(), esc(), fmtD() (+53 more)

### Community 4 - "mealplan.js"
Cohesion: 0.12
Nodes (57): setSet(), lastW(), feedItems(), activeCalf(), calc(), calcInt(), calcParams(), calcPlant() (+49 more)

### Community 5 - "settings.js"
Cohesion: 0.09
Nodes (46): APPV, makeBackup(), parseBackup(), noOf(), stamp(), LATE_DEFAULT, lateTable(), exportXlsx() (+38 more)

### Community 6 - "features/pens.js"
Cohesion: 0.15
Nodes (52): dbPut(), pharmGroups(), feedDay(), feedOn(), feedRange(), firstFeed(), headsOn(), logOf() (+44 more)

### Community 7 - "features/sales.js"
Cohesion: 0.13
Nodes (41): byNo(), isScrap(), incNo(), INCOME_TYPES, incSYP(), incUSD(), UNITS, rateInfo() (+33 more)

### Community 8 - "home.js"
Cohesion: 0.10
Nodes (38): breedAlerts(), overdue(), bad(), empty(), integrityChecks(), integrityKeys(), integrityTotal(), isDate() (+30 more)

### Community 9 - "more.js"
Cohesion: 0.11
Nodes (36): clearNav(), loadNav(), saveNav(), BAR_MAX, DEFAULT_NAV, HOME, IDS, normalize() (+28 more)

### Community 10 - "workers.js"
Cohesion: 0.16
Nodes (29): addDays(), costUSD(), dayInfo(), dayPay(), DAYS, dim(), index(), isFriday() (+21 more)

### Community 11 - "features/meals.js"
Cohesion: 0.23
Nodes (15): MEAL_NAMES, periodCost(), planMeals(), SPLITS, TIMES, auto(), bindTabs(), f() (+7 more)

### Community 12 - "renderSheet"
Cohesion: 0.70
Nodes (4): f(), logo(), renderSheet(), wrap()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `num()` connect `num` to `$`, `features/needs.js`, `list.js`, `mealplan.js`, `settings.js`, `features/pens.js`, `features/sales.js`, `home.js`, `workers.js`, `features/meals.js`?**
  _High betweenness centrality (0.180) - this node is a cross-community bridge._
- **Should `$` be split into smaller, more focused modules?**
  _Cohesion score 0.07968059802922188 - nodes in this community are weakly interconnected._
- **Why does `$` connect `$` to `num`, `features/needs.js`, `list.js`, `mealplan.js`, `settings.js`, `features/pens.js`, `features/sales.js`, `home.js`, `more.js`, `features/meals.js`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `num` be split into smaller, more focused modules?**
  _Cohesion score 0.10822784810126582 - nodes in this community are weakly interconnected._
- **Why does `today()` connect `num` to `$`, `features/needs.js`, `list.js`, `mealplan.js`, `settings.js`, `features/pens.js`, `features/sales.js`, `home.js`, `workers.js`, `features/meals.js`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `features/needs.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07394366197183098 - nodes in this community are weakly interconnected._
- **Should `list.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10719131614654002 - nodes in this community are weakly interconnected._