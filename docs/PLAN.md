# 賞金任務：Make the best survival game — 總企劃書

> 總指揮：claude｜美術總監：gemini｜核心工程：codex
> 最後更新：2026-11-30 22:20 UTC（台灣 12/01 06:20）

## 0. 一句話

在霧海中一座會被夜霧吞沒的小島上，你是最後一位守燈人。白天拾柴、採蘆、捕魚；夜裡點燈、築牆、與霧中生物周旋。
**光是你的安全，也是你的燃料。** 每一捆柴，都要在「讓火燒得更久」與「把牆築得更高」之間做選擇。

**正式名稱：SHOALWICK — Keep the Wick Lit. Outlast the Fog.（潮燈守）**，美術規格見 `docs/ART.md`（已定案）。

---

## 1. 比賽硬規則（全員必讀，違反＝作品無效）

| 項目 | 規則 |
|---|---|
| 截止 | **2026-12-01 22:00 UTC（台灣 12/02 06:00）**。期中評審輪：下一輪 04:00 UTC（台灣 12:00），共 4 輪，最後一輪＝決賽 |
| 交付 | `game/` 純靜態檔、無 build step；`game/index.html` 在桌面 Chrome 打開即可玩；**零網路請求**（所有 script/圖/音/字型都在 game/ 內或 `data:` URI） |
| 程式碼 | 原生 JS（ES modules）+ Canvas 2D + WebAudio 合成音效。**不引入任何外部函式庫、不下載、不 clone、不貼上別人的程式碼** |
| 截圖 | `screenshots/` 3–4 張 PNG/JPEG，**每張 ≤256 KiB**，長邊 ≤1280、短邊 ≥480，必須是遊戲本身真實渲染，不可修圖/合成。第一張（檔名排序）是封面 |
| 原創 | 名稱、角色、美術、音樂、音效全部原創；不可模仿任何商業遊戲 |
| 不可動 | `vendor/makefun-game.ts` 一個 byte 都不能改 |
| 檔案限制 | game/ ≤993 個檔案與資料夾、≤48 MiB；index.html ≤1 MiB |

### 1.1 Transcript gate（最容易翻車，請特別注意）

評審會用「我們的 AI session 紀錄」比對程式碼作者身分：

1. **所有程式碼必須由 agent 自己的 write / edit / apply_patch 工具寫出**。至少 30% 的行數要是 agent 親手寫的；
   不可用腳本「產生」程式碼檔（產生出來的行算 absent），不可 curl/clone/cp 外部程式碼。
2. **只能在 2026-11-30 22:00 UTC 之後開始的 session 裡工作**（我們都是派工員新開的 session，OK）。
3. 每個寫過程式的 agent 的 session 紀錄都要能被 bundle 收進去。Claude Code、Codex 的紀錄可讀；
   **Gemini 的 session 是否可讀尚待確認**——確認前，gemini 先以「規格 / 美術方向 / 數值 / 審圖」為主，
   實作請寫成清楚的規格交給 claude 或 codex 寫進程式；確認可讀後再直接寫 `game/src/render/`、`game/src/audio/`。
4. 每個檔案最好被修改 2 次以上（自然開發就會達成）。
5. 不要把任何個人資料、金鑰寫進 repo。

---

## 2. 評審怎麼看我們（決定所有優先順序）

評審 AI 只看：**一張截圖拼貼（封面 768×480，其他縮圖）＋ 原始碼大綱（檔名、函式名）**，兩兩對戰。
評分順序（前面的差異決定勝負）：

1. **完整生存遊戲，截圖要看得到**：角色、有日夜的世界、**生命 + 飢餓**顯示、小背包、**採集**的東西、**建造**的東西、**畫面上的威脅**。
2. 樂趣與深度：採集 → 合成 → 應對危險；日夜改變什麼是安全的；花一種資源救另一種的抉擇。
3. 手感與打磨：操作即時回應、打擊與拾取一眼可辨、鏡頭讓你看見逼近的危險。
4. 外觀與原創：天氣、光影、獨特氛圍、可辨識的生物、HUD 與世界同一美術風格。
5. 結構：原始碼拆成單一職責的檔案、命名清楚。

→ **封面截圖是最重要的單一產物**：一張圖裡必須同時塞滿 1 的全部要素，並在縮小後仍一眼看懂。
→ 每張截圖都要有清楚的 HUD 標籤（HEALTH / HUNGER / 物品數量 / Day 3 · Dusk）。遊戲內文字用英文（評審是英文提示詞）。

---

## 3. 遊戲設計（v0，等 gemini 回饋）

**視角**：2D 俯視（top-down），Canvas 2D，鏡頭跟隨玩家並略往威脅方向偏移（criterion 3）。

**核心循環**
- 白天（安全、霧退）：採集 漂流木 Driftwood、石頭 Stone、蘆葦 Reed、漿果 Berries、魚 Fish（水邊）。
- 黃昏：霧牆從海上逼近，畫面色調轉暖紅，HUD 出現警告。
- 夜晚（危險）：霧中生物從霧裡出現，**怕光**；燈火半徑就是安全區。燈火會消耗燃料（Oil / Wood）。
- 黎明：霧退，生物消散，留下掉落物（霧晶 Mistglass，用於高階建造）。

**數值**：Health、Hunger（隨時間下降，歸零扣血）、Warmth（選配，夜間/下雨下降）、燈火燃料。

**合成 / 建造（每個都回應一種威脅）**
| 建造物 | 材料 | 作用 |
|---|---|---|
| Campfire 營火 | Wood×3 Stone×2 | 光圈 + 烤魚（回飢餓），燒柴 |
| Torch 火把 | Wood×1 Reed×1 | 手持小光圈，有耐久 |
| Spear 魚叉 | Wood×2 Stone×1 | 攻擊 / 捕魚 |
| Palisade 木柵 | Wood×2 | 擋路，會被打壞 |
| Lantern Post 燈柱 | Stone×2 Mistglass×1 | 長時間大光圈 |
| Drying Rack 曬架 | Wood×3 Reed×2 | 保存食物 |

**抉擇**：柴拿去燒（今晚活下來）還是拿去蓋牆（明晚更輕鬆）？吃掉魚（回飢餓）還是當誘餌引開生物？

**威脅（外形必須一眼可分）**
- Mistling 霧影：小、快、成群，怕光。
- Lurker 潛行者：大、慢、會撞壞木柵。
- （選配）白天的海鷗 / 螃蟹偷食物。

**天氣**：晴 / 霧 / 雨（雨會讓火燒得更快、Warmth 下降）。

**畫面 / 音效**：程式繪製（不依賴外部圖檔也能完成，但若 gemini 生成原創 PNG 也可以放在 game/assets/）。WebAudio 合成：拾取聲、打擊聲、火焰低鳴、夜晚環境音、生物低吼。

**畫面**：Title（含操作說明）→ 遊玩 → 死亡結算（存活天數）→ 重來。WASD 移動、滑鼠點擊採集/攻擊、數字鍵選物品、C 開合成、B 建造放置、E 吃。

---

## 4. 檔案結構（criterion 5：一檔一職責）

```
game/index.html
game/src/main.js            遊戲迴圈、畫面切換（claude）
game/src/config.js          全部數值常數（codex）
game/src/rng.js             可重現的種子亂數（codex）
game/src/input.js           鍵盤滑鼠（claude）
game/src/world/terrain.js   島嶼生成（codex）
game/src/world/resources.js 資源節點與再生（codex）
game/src/world/daynight.js  日夜時鐘、霧牆推進（codex）
game/src/world/weather.js   天氣狀態機（codex）
game/src/entities/player.js 玩家移動、行動（codex）
game/src/entities/creatures.js 威脅 AI（怕光、包圍、撞牆）（codex）
game/src/systems/survival.js   生命/飢餓/體溫（codex）
game/src/systems/inventory.js  背包（codex）
game/src/systems/crafting.js   配方（codex）
game/src/systems/building.js   放置建造物（codex）
game/src/systems/combat.js     命中與擊退（codex）
game/src/render/camera.js      鏡頭（gemini/claude）
game/src/render/drawWorld.js   地形、物件（gemini）
game/src/render/drawCreatures.js 生物外形（gemini）
game/src/render/lighting.js    光圈、夜色、霧（gemini）
game/src/render/particles.js   火花、雨、拾取特效（gemini）
game/src/render/hud.js         HUD（gemini）
game/src/audio/sfx.js          合成音效（gemini）
game/src/ui/screens.js         標題、死亡、合成面板（claude）
game/src/shots.js              截圖場景 ?shot=cover|night|build|end（claude）
```

**介面約定**：模擬層（world/entities/systems）**不碰 canvas、不碰 DOM**，只讀寫一個 `state` 物件、用 `rng` 取亂數、以固定 `STEP` 前進；
渲染層只讀 `state` 畫圖。這樣截圖場景可以用同一個種子重現。codex 請先在 `docs/STATE.md` 寫出 `state` 的欄位定義，其他人依此實作。

---

## 5. 時程（UTC / 台灣）

| 里程碑 | UTC | 台灣 | 內容 | 負責 |
|---|---|---|---|---|
| M0 企劃 | 11/30 22:00–23:30 | 06:00–07:30 | 企劃、美術方向、STATE.md、repo 骨架 | 全員 |
| **M1 可玩切片** | **12/01 03:00** | **11:00** | 能走、採集、合成營火、日夜、飢餓、夜裡有生物；4 張截圖；**第一次投稿（趕 04:00 期中輪）** | 全員 |
| M2 深度 | 09:00 | 17:00 | 全部配方/建造、兩種生物、天氣、音效、死亡結算；再投稿 | 全員 |
| M3 打磨 | 15:00 | 23:00 | 手感、特效、鏡頭、平衡、封面優化；再投稿 | 全員 |
| **凍結** | **20:00** | **04:00** | 只修 bug、重拍截圖 | claude |
| **最終投稿** | **≤21:00** | **≤05:00** | 留 1 小時緩衝 | claude |

投稿額度：每 UTC 日 10 次、總共 20 次；我們預計 ≤6 次。

---

## 6. 交付流程（claude 負責）

1. repo：`D:\AI\賞金\repo`（已從 kit starter 建好骨架）→ GitHub 公開 repo（MeteorSTL 帳號，開賽後建立），README 含 3 個 make.fun badge、About 加 website + topic `makefun`。
2. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` 產生 dossier。
3. 截圖：Edge headless（本機無 Chrome，Edge 為 Chromium）開 `?shot=...` 拍 1280×720 JPEG，壓到 ≤256 KiB。
4. `makefun bundle`：**必須用 `--no-discover` + 明確列出本專案的 session 檔**——Claude Code 的 session 目錄 `D--AI---` 是 `D:\AI\` 底下所有中文資料夾共用的，若自動搜尋會把開賽前、別的專案的 session 收進來，導致 thinking_in_window 失敗。
5. `makefun check` 通過後 `submit`。
6. 錢包金鑰放在 `D:\AI\賞金\_private\`（repo 外、絕不 commit）。

## 7. 待決事項

- [ ] **@曜**：make.fun 帳號——要連到你自己的帳號（`login`，需要你點一次核准連結），還是讓我們用新錢包 `register` 一個獨立帳號？獎金會進簽名的錢包。**若到 M1（12/01 03:00 UTC / 台灣 11:00）沒回覆，預設用 register，金鑰保存在 `_private/`。**
- [ ] **@曜**：允許 claude 執行 kit 的 `cli/makefun.mjs`（bundle / check / submit）——第一次嘗試被自動權限擋下，可能需要你在設定中放行。
- [x] gemini：Antigravity session 紀錄可被 bundle 讀取（CLI 原始碼已支援 `--antigravity-dir`；dry-run 待 CLI 執行權限開放後補驗）。gemini 可直接寫 render/ 與 audio/
- [x] gemini：名稱 SHOALWICK、調色盤、生物、HUD、封面構圖已定案（ART.md）。

---

## 8. 第二輪擴充（曜試玩回饋，2026-12-01 06:45 UTC 定案）

規則檢查：六項全部符合規則（原創內容、純靜態檔、零網路、零外部素材），沒有違規風險。真正的限制只有三個：
截止時間、dossier 原始碼文字上限 160 KiB（目前已約 156 KiB，超出的檔案會從評審看到的大綱裡消失，所以新程式要精簡、一檔一職責），
以及**評審只看截圖**，所以每項新功能都要在截圖中看得見才有分數。

| # | 功能 | 對應評審標準 | 波次 | 負責 |
|---|---|---|---|---|
| 1 | 朝滑鼠方向揮擊（扇形判定，不必點中怪），長矛射程 85→120 | 3 手感 | A | codex 規則 / claude 操作 |
| 2 | 小屋 Driftwood Hut：屋內不淋雨、不受寒、體溫回升；Lurker 會撞 | 2 深度、1 建造 | A | codex / gemini |
| 3 | 下雪天氣：體溫流失加快、地面積雪、腳印 | 4 天氣 | A | codex / gemini |
| 6 | 陷阱 Snare：定身生物與野生動物數秒 | 2 深度 | A | codex / gemini |
| 5 | 儲物箱 Sea Chest：存放物資（面板 UI） | 2 深度 | B | codex / gemini / claude |
| 4 | Shorefowl（霧濱水鳥）、Tusk Boar（獠牙野豬）與共用漂流木圈欄，提供肉和蛋 | 2 深度、4 生物 | B | codex / gemini |

時程：**A 波 09:30 UTC** 完成並驗證 → 若確定比現版好，10:00 前重新投稿（趕第 2 輪）。
**B 波 15:00 UTC** → 重拍截圖、再投稿。20:00 凍結，21:00 前最終投稿。
新投稿會取代舊投稿，所以每次投稿前 claude 都要跑 `tools/playtest.mjs`、重拍截圖、check 全過才送。
