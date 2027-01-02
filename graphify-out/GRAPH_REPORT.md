# Graph Report - farm-app  (2027-01-02)

## Corpus Check
- 120 files · ~75,481 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: .woff 4, .rules 1, .webmanifest 1)

## Summary
- 1065 nodes · 5867 edges · 19 communities (17 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- domain/doctors.js
- num
- features/needs.js
- today
- mealplan.js
- $
- features/pens.js
- $
- features/incomes.js
- more.js
- jsqr.js
- agent.js
- domain/assistant.js
- sw.js
- ask
- parseCommand
- format.js
- stock.js

## God Nodes (most connected - your core abstractions)
1. `num()` - 220 edges
2. `today()` - 153 edges
3. `$` - 142 edges
4. `ic()` - 136 edges
5. `esc()` - 130 edges
6. `toast()` - 102 edges
7. `fmtD()` - 100 edges
8. `dlg()` - 98 edges
9. `usd()` - 85 edges
10. `showDlg()` - 82 edges

## Surprising Connections (you probably didn't know these)
- `find()` --indirect_call--> `byNo()`  [INFERRED]
  js/domain/agent.js → js/domain/animals.js
- `countAns()` --indirect_call--> `isSold()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `profitAns()` --indirect_call--> `byNo()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `tagsOf()` --indirect_call--> `byNo()`  [INFERRED]
  js/domain/assistant.js → js/domain/animals.js
- `openVisit()` --indirect_call--> `byNo()`  [INFERRED]
  js/features/doctors.js → js/domain/animals.js

## Import Cycles
- 2-file cycle: `js/features/animal.js -> js/features/lifecycle.js -> js/features/animal.js`
- 2-file cycle: `js/features/animal.js -> js/features/qr.js -> js/features/animal.js`
- 3-file cycle: `js/features/animal.js -> js/features/forms.js -> js/features/qr.js -> js/features/animal.js`

## Communities (19 total, 2 thin omitted)

### Community 0 - "domain/doctors.js"
Cohesion: 0.28
Nodes (15): unpaidDebts(), debtsAns(), parties(), docAccount(), docEvents(), docNames(), docRows(), doctorsOwedSYP() (+7 more)

### Community 1 - "num"
Cohesion: 0.07
Nodes (121): GROUP_WORDS, groupOf(), negRows(), pharmData(), supplierBalances(), tKind(), allocAll(), adg() (+113 more)

### Community 2 - "features/needs.js"
Cohesion: 0.07
Nodes (63): FEEDLIB, BREEDS, CPREQ, DMI, FRAMES, GAINS, STAGES, TDNREQ (+55 more)

### Community 3 - "today"
Cohesion: 0.06
Nodes (95): FACC, feedGroups(), pharmCalc(), TACC, expUSD(), archKind(), archMap(), CALF_MONTHS (+87 more)

### Community 4 - "mealplan.js"
Cohesion: 0.08
Nodes (75): setSet(), lastW(), addDays(), MEAL_NAMES, periodCost(), planMeals(), SPLITS, TIMES (+67 more)

### Community 5 - "$"
Cohesion: 0.07
Nodes (70): bornLetter(), byNo(), lastLetter(), nextLetter(), nextNo(), noOf(), suggestTag(), tagParts() (+62 more)

### Community 6 - "features/pens.js"
Cohesion: 0.16
Nodes (46): pharmGroups(), present(), feedDay(), feedOn(), feedRange(), firstFeed(), headsOn(), logOf() (+38 more)

### Community 7 - "$"
Cohesion: 0.07
Nodes (139): dbAll(), dbDel(), dbPut(), req(), tx(), undoLast(), uRec(), isDead() (+131 more)

### Community 8 - "features/incomes.js"
Cohesion: 0.12
Nodes (28): presentIn(), PUR, secsText(), workerSecs(), BREEDS, ENT, EQ_CATS, EQ_LOG (+20 more)

### Community 9 - "more.js"
Cohesion: 0.11
Nodes (33): clearNav(), loadNav(), saveNav(), BAR_MAX, DEFAULT_NAV, HOME, IDS, normalize() (+25 more)

### Community 10 - "jsqr.js"
Cohesion: 0.05
Nodes (38): binarize(), BitMatrix(), BitStream(), buildFunctionPatternMask(), computeDimension(), countBlackWhiteRun(), countBlackWhiteRunTowardsPoint(), decode() (+30 more)

### Community 11 - "agent.js"
Cohesion: 0.23
Nodes (26): AD(), agentAdd(), agentCmd(), archOne(), choose(), confirmCard(), cut(), dateIn() (+18 more)

### Community 12 - "domain/assistant.js"
Cohesion: 0.04
Nodes (47): APP_HELP, ABOVE, adgAns(), ADGCTX, ANIMALW, BELOW, BUYW, DOCW (+39 more)

### Community 15 - "ask"
Cohesion: 0.10
Nodes (29): AH, ask(), breedAns(), costAns(), countAns(), featureAns(), findAnimals(), GN (+21 more)

### Community 16 - "parseCommand"
Cohesion: 0.17
Nodes (24): AD(), cut(), doctorOf(), esc(), money(), multiTreat(), nameFrom(), noRemind() (+16 more)

### Community 18 - "format.js"
Cohesion: 0.07
Nodes (56): APPV, makeBackup(), parseBackup(), restoreBackup(), dbReplaceAll(), hooks, loadAll(), openDB() (+48 more)

### Community 21 - "stock.js"
Cohesion: 0.26
Nodes (14): stockRec(), FARM_SRC, OUT_SRC, availableOn(), EXPIRY_DAYS, KINDS, nm(), order() (+6 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `num()` connect `num` to `domain/doctors.js`, `features/needs.js`, `today`, `mealplan.js`, `$`, `features/pens.js`, `$`, `features/incomes.js`, `agent.js`, `domain/assistant.js`, `ask`, `parseCommand`, `format.js`, `stock.js`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Should `num` be split into smaller, more focused modules?**
  _Cohesion score 0.06552791928878234 - nodes in this community are weakly interconnected._
- **Why does `today()` connect `today` to `domain/doctors.js`, `num`, `features/needs.js`, `mealplan.js`, `$`, `features/pens.js`, `$`, `features/incomes.js`, `agent.js`, `domain/assistant.js`, `ask`, `parseCommand`, `format.js`, `stock.js`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `features/needs.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07267884322678843 - nodes in this community are weakly interconnected._
- **Why does `$` connect `$` to `num`, `features/needs.js`, `today`, `mealplan.js`, `$`, `features/pens.js`, `features/incomes.js`, `more.js`, `format.js`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `today` be split into smaller, more focused modules?**
  _Cohesion score 0.06091757091185989 - nodes in this community are weakly interconnected._
- **Should `mealplan.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08340861186389642 - nodes in this community are weakly interconnected._