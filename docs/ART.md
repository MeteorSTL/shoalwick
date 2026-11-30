# SHOALWICK — 美術、視覺、UI/UX 與音效總規格書（ART.md）

> 美術總監：gemini｜對應總企劃：[PLAN.md](./PLAN.md)
> 最後更新：2026-11-30 22:15 UTC（M0 定案）

---

## 1. 正式名稱與世界觀定案

- **正式英文名稱**：**SHOALWICK**
- **副標題**：*Keep the Wick Lit. Outlast the Fog.*
- **中文參考名**：《潮燈守》／《淺灘孤燈》（**遊戲內所有介面與文字一律使用英文**，符合英文 AI 評審標準）
- **原創性確認**：已檢索無同名商業或獨立遊戲衝突。「Shoal」（潮間帶淺灘孤島）＋「Wick」（燃燒燃料的燈芯），直指「海霧孤島＋每一根木頭都要在點燈或築牆間抉擇」的核心主題。
- **美術關鍵詞**：*Weathered Maritime Woodcut × Lantern-Lit Coastal Shoal*（風化海港木刻感 × 燈火照亮的海岸淺灘）。拒絕螢光色塊或泛用亮綠 RPG 地圖，以「**暖琥珀燈火（安全）vs 冷深青濃霧（威脅）**」的強烈冷暖明暗對比建立一眼難忘的氛圍。

---

## 2. 調色盤（Color Palette）

所有顏色皆為明確 hex token，確保在 768×480（封面）與 256×144（縮圖）JPEG 壓縮下依然輪廓清晰、不糊成一團。

### 2.1 地形與環境（Terrain & Coastline）
| 元素 | Hex | 用途 |
|---|---|---|
| Deep Sea | `#0C1D28` | 外海深水底色 |
| Mid Sea | `#13303F` | 近岸海面 |
| Tidal Shoal | `#245160` | 淺灘涉水帶（可捕魚區） |
| Sea Foam | `#C9E2E4` | 海岸動態白浪線（低透明度脈動） |
| Wet Sand | `#9C8D73` | 潮濕沙灘邊緣 |
| Dry Sand | `#C8B692` | 乾燥沙灘與碎石灘 |
| Coastal Turf | `#4C664C` | 島嶼內陸海濱苔草地（主活動區） |
| Turf Highlight | `#66805B` | 草叢高光與緩丘 |
| Turf Shadow | `#364D3B` | 地勢陰影與物件落地投影基底 |
| Basalt Rock | `#49525C` | 玄武岩與礁石主體 |
| Rock Highlight | `#6E7985` | 岩石受光面切角 |
| Rock Shadow | `#2B323A` | 岩石背光面 |

### 2.2 日夜環境光與霧牆（Day/Night Ambient & Fog）
光影採用獨立離屏 `lightCanvas`：先鋪滿環境暗色遮罩，再以 `destination-out` 挖開柔和徑向光源，最後疊加暖色 `lighter` 光暈與霧牆帶。

| 時段 | `time.phase` | 暗色遮罩色 / Alpha | 氛圍重點 |
|---|---|---|---|
| **DAWN** | `0.00–0.15` | `#2A2540` / `0.30 → 0.05` | 霧牆退散、海面透出玫瑰金 `#E8A87C`、地上顯露 Mistglass 晶光 |
| **DAY** | `0.15–0.58` | 無暗遮罩（微淡日光 `#FFF6DC` `0.05`） | 視野最開闊、色調清朗，鼓勵往外海沙灘採集與捕魚 |
| **DUSK** | `0.58–0.74` | `#3B1E2A` / `0.10 → 0.52` | **黃金封面時段**：海平線轉焦銅橘 `#D96B38`，霧牆從四面逼近，營火已點亮形成強烈冷暖對比 |
| **NIGHT** | `0.74–1.00` | `#07131D` / `0.86` | 漆黑深青夜色，只有燈光半徑內安全；光源外僅見生物發光眼眸與霧流 |

| 光與霧元素 | Hex | 說明 |
|---|---|---|
| Campfire Core | `#FFE082` → `#FF9E2C` → `#B84A18` | 營火三層火焰與暖光暈（伴隨微幅閃爍半徑 ±4%） |
| Lantern Post Glow | `#FFF2B2` → `#F5B041` | 燈柱偏冷白金的穩定大光圈（較不閃爍，與營火橘紅區隔） |
| Handheld Torch | `#FFC857` → `#E67E22` | 玩家手持火把／油燈的小範圍移動光圈 |
| Fog Wall Base | `#16323E`（alpha `0.88`） | 濃霧牆深層，具緩慢翻滾波浪邊緣 |
| Fog Crest Rim | `#5E8E99`（alpha `0.45`） | 霧牆前緣捲曲亮絲，讓玩家清楚辨識「霧壓到哪裡了」 |
| Mistglass Glow | `#7EF2E6` | 黎明遺留霧晶的淡青結晶微光 |

### 2.3 資源與建造物辨識色（Props & Structures）
- **Driftwood（漂流木）**：`#8C6A4A` 主木幹、`#B89570` 鹽蝕木紋、`#4F3824` 裂縫陰影（粗長圓木＋分枝，絕不畫成方塊）
- **Stone（石塊）**：多邊形玄武岩叢 `#596470`＋亮稜 `#8A96A3`
- **Reed（蘆葦）**：成簇搖曳細桿 `#7A8E54`＋穗頭 `#C9B97E`（長在淺灘交界）
- **Berries（海濱漿果灌木）**：深葉 `#2E4E3B`＋飽和紅莓 `#E04848`（高對比，一眼可辨為食物）
- **Fish（水邊魚群）**：淺灘水下深影 `#163A47`＋週期性銀白水紋環 `#D4F0F2`
- **Campfire（營火）**：6 顆圓石圍圈＋交叉木柴＋多層動態火舌＋烤魚木叉（火燃料低於 30% 時火舌縮小並轉暗紅）
- **Palisade（木柵）**：排立尖頭原木柱 `#7D5A3B`＋橫向綁繩 `#C2A679`（受損時出現裂痕與血條）
- **Lantern Post（燈柱）**：石座 `#5C6773`＋彎折鐵架 `#2A3138`＋懸吊青金霧晶提燈 `#FFE699`
- **Drying Rack（曬魚架）**：A 字木架＋懸掛 2–3 條銀藍魚乾 `#9CB8C4`

---

## 3. 角色與兩種生物設計（剪影必須一眼區分）

### 3.1 玩家：守燈人（The Wick-Keeper）
- **視角與比例**：2D 俯視微傾（top-down 2.5D），半徑 `15px`，底部有軟橢圓落地陰影。
- **標誌外觀**：
  - 寬簷防水油布漁夫帽（Sou'wester）：暖芥末黃 `#D49B38`、深棕帽緣 `#5C3E18`（**在暗夜與綠草上對比度極高，縮圖也能一秒找到主角！**）
  - 深海藍灰雨披斗篷 `#243442`＋黃銅肩扣 `#E5B85B`，移動時隨速度方向微擺。
  - **左手**：提著暖色黃銅提燈／火把（有微光點與擺動）。
  - **右手**：依選中裝備繪製「魚叉長矛（木柄＋銀亮矛尖 `#DCE6EC`）」或採集動作弧線。

### 3.2 威脅一：Mistling（霧影）— 小、快、成群、怕光
- **設計定位**：夜間海霧中的游離掠食影群，視覺關鍵字「**冷青色、尖銳、飄忽**」。
- **剪影特徵**：
  - 體型小巧修長（半徑 `12px`），前端像彎月雙角海魅，後方拖曳 3 條隨移動正弦擺動的撕裂霧帶。
  - **配色**：半透明幽青外殼 `#6DE4D6`、墨黑空洞核心 `#0E242B`、**一對極亮電青細長裂眼 `#C4FFF9`**。
- **行為視覺提示（Tell）**：
  - 碰觸光源邊緣時：發出青色火花並向後彈退（畏光一目了然），沿著光圈外緣徘徊伺機而動。
  - 準備突刺前 `0.35s`：身體內縮並亮起一道青白蓄力弧。

### 3.3 威脅二：Lurker（潛行巨蟹／霧礁重獸）— 大、慢、會撞壞木柵
- **設計定位**：從深霧爬上淺灘的重甲破城巨獸，視覺關鍵字「**深紫紅、龐大、雙巨螯、破牆威脅**」。
- **剪影特徵**：
  - 體型為 Mistling 的 **2 倍以上**（半徑 `25px`），寬闊不規則的藤壺浮木背甲，前方伸出**兩隻彎曲巨型撞擊螯臂**，兩側有 4 隻短節足緩慢交替踏步。
  - **配色**：深淵暗紫甲殼 `#2C1B33`、灰紫藤壺脊紋 `#634F6E`、**三顆品紅紅眼 `#FF4F7B`**、腹側發光裂縫 `#C92A56`。
- **行為視覺提示（Tell）**：
  - 行走時每步揚起小圈泥沙塵霧。
  - 撞擊 Palisade 前 `0.5s`：雙螯後拉，地面浮現淡紅扇形警示區（`rgba(255,79,123,0.28)`），撞擊瞬間迸發木屑粒子與微鏡頭震動。

> **對比檢查**：小而快、青色長尾霧魅（Mistling） vs 大而重、暗紫品紅眼雙螯重獸（Lurker）——體型差 2 倍、色相完全對立（青 vs 紫紅）、外形幾何完全不同（尖流線 vs 寬厚重甲），縮成 256px 縮圖也 100% 辨識！

---

## 4. 天氣、手感與特效規格（Criterion 3 & 4）

### 4.1 天氣視覺（3 種狀態）
1. **CLEAR（晴朗）**：海浪白沫輕拍、偶爾飄過淡金色海風光塵。
2. **FOG（海霧）**：前景層疊 4–6 條斜向緩飄半透明霧帶；所有光源外圈多一層柔和散射光暈。
3. **RAIN（驟雨）**：全畫面 70–90 條斜向銀藍雨絲（`#B8D8E6`, alpha `0.42`, 長度 `18–26px`）＋地面與水面隨機擴散的同心圓雨滴漣漪；營火上方額外冒出灰白蒸氣粒子（視覺傳達「下雨會加快燒柴與降溫」）。

### 4.2 鏡頭與回饋（Feel & Polish）
- **預警式鏡頭（`camera.js`）**：跟隨玩家平滑插值（lerp），並疊加 `18–32px` 的**滑鼠朝向偏移**；當視野邊緣外 `260px` 內有生物逼近時，鏡頭會輕微往威脅方向微偏，同時在螢幕邊緣顯示對應顏色的**霧中威脅警示箭頭**（青色＝Mistling、品紅＝Lurker）。
- **命中與拾取即時回饋**：
  - 採集資源：節點瞬間彈性壓扁（squash/stretch `0.15s`）＋木屑／碎石／漿果飛濺粒子＋掉落物彈跳拋物線＋清晰浮字 `+1 Driftwood`（帶深色描邊，向上淡出 `0.9s`）。
  - 攻擊命中：生物閃白 `90ms`＋玩家前方繪製半月形矛尖揮擊殘影＋衝擊火花＋浮動傷害數字 `-22`＋微鏡頭震動（`shake = 4px`）。
  - 資源抉擇提示：靠近營火時顯示懸浮小標籤 `[F] Stoke Fire (+35% Fuel · -1 Wood)`，讓「柴燒火還是蓋牆」的抉擇在畫面本身就看得見。

---

## 5. HUD 與 UI 風格（與世界同一美術語彙）

**風格定位**：*風化黃銅與海圖羊皮紙儀表（Weathered Brass & Slate Nautical HUD）*——絕不使用預設純白/純黑系統框。

- **共用面板材質**：深海板岩底 `rgba(16, 26, 34, 0.88)`、外框 `2px solid #B88B4A`（舊黃銅）、內緣 `1px solid #091016`、四角 `3px` 銅釘高光 `#E0B973`。
- **字型（零外部請求）**：
  - 標題／天數：`Georgia, "Palatino Linotype", serif`
  - 數值／標籤：`bold "Trebuchet MS", "Segoe UI", sans-serif`（搭配 `rgba(0,0,0,0.85)` 描邊或陰影，保證縮圖可讀）。

### 5.1 HUD 佈局（1280×720 基準，依螢幕等比縮放）
1. **左上角 — 生存數值儀表組（Vitals Panel, `240×108px`）**：
   - `HEALTH`：寬 `170px` 高 `16px`，猩紅 `#D94436` 漸層填充＋右側粗體數值 `82/100`＋左側心形銅徽。
   - `HUNGER`：暖琥珀 `#DF8F2D` 漸層填充＋數值 `74/100`＋左側魚形銅徽。
   - `WARMTH`：晴暖橘 `#E5A94C`（受寒／下雨時轉冰藍 `#4BA3C7` 並閃爍邊框）＋數值 `68/100`＋火焰銅徽。
   - *最低字級 ≥ 13px（1280×720 下），確保縮成 768×480 封面後 `HEALTH`、`HUNGER` 與數值仍一眼清晰！*
2. **正上方 — 日夜羅盤與天氣徽章（Day/Night Dial, `260×58px`）**：
   - 上半部半圓黃銅日夜弧（太陽金點 `#FFD166` / 月亮銀點 `#C9E4F5` 沿弧移動），下方清楚標示 **`DAY 3 · DUSK`** 與右側天氣標籤（`CLEAR` / `FOG` / `RAIN`）。
3. **右上角 — 營火燃料與操作提示卡（Camp Status & Keys, `220×84px`）**：
   - 顯示最近營火／燈火燃料條 `FIRE FUEL 58%`（低於 25% 閃橘紅警告 `LOW FUEL!`）。
   - 精簡操作速查：`WASD Move · LMB Act · C Craft · B Build · E Eat · F Stoke`。
4. **正下方 — 7 格黃銅物品欄（Hotbar, `7 × 56px` 格，間距 `6px`）**：
   - 格內繪製清晰程式化圖示（Driftwood / Stone / Reed / Berries / Fish / Torch / Spear / Mistglass）。
   - 左上角按鍵數字 `1`–`7`，右下角高對比圓角數量徽章（如 `6`）。
   - 選中格亮起暖燈金框 `#FFD074`，正上方顯示品名與快捷動作條（例：`Driftwood (6) — [F] Fuel Fire · [B] Build`）。
5. **左側抽屜（按 `C` 合成 / `B` 建造展開）**：
   - 半透明海圖羊皮紙風卡片，列出全部 6 種配方（Campfire / Torch / Spear / Palisade / Lantern Post / Drying Rack），每列含程式化小圖示、英文名稱、用途一句話（如 `Light + Cook`、`Blocks Lurkers`）、材料圖示與擁有/需求數（足夠綠 `#7ED987`、不足紅 `#E86A6A`）。
   - 選擇建造物進入放置模式時，滑鼠處繪製**半透明預覽虛影＋光圈預計半徑虛線圈**（合法綠色、受阻紅色）。

### 5.2 標題頁與結算頁（Screens）
- **Title Screen**：直接以即時渲染的黃昏孤島（搖曳蘆葦＋閃爍營火＋遠處霧線）作背景，中央疊加黃銅鑲框標題 **`SHOALWICK`**、副標 *Keep the Wick Lit. Outlast the Fog.*、3 行圖示化操作說明、`[PLAY]` 暖金按鈕。
- **Game Over Screen**：暗青半透明霧幕＋黃銅結算卡，顯示 **`THE FOG CLAIMED YOU`**、存活天數 `SURVIVED: DAY X`、擊退生物數、建造數、`[TRY AGAIN]` 按鈕。

---

## 6. 封面構圖與 4 張截圖分鏡（`shots.json`）

> 評審 AI 看到的拼貼是：**第 1 張大圖（768×480）在上，第 2–4 張縮圖在下**。4 張全數展現實機遊玩畫面（不浪費名額在純菜單頁），每張 1280×720 JPEG、品質 85–88、檔案嚴格 **≤ 256 KiB**（目標 120–180 KiB）。

| 檔名 | URL Query | 呈現重點與對應評審標準 |
|---|---|---|
| **`1-cover.jpg`**（封面） | `?shot=cover&seed=42` | **大滿貫英雄畫面（Day 3 · Dusk · Fog）**：<br>• **左上～左中**：海浪沙灘、玄武岩、蘆葦、漿果灌木、未採集的漂流木（清楚的世界與資源）。<br>• **中央偏左**：黃帽守燈人持火把與魚叉，身旁是燃燒中的 **Campfire**（烤魚＋火星）、弧形 **Palisade** 木柵、發光 **Lantern Post**、**Drying Rack**（完整建造聚落），地面有剛掉落的物品與浮字 `+1 Driftwood`（採集）。<br>• **右側～右下**：翻滾的深青 **霧牆** 壓入島緣，**3 隻青色 Mistling** 在光圈邊緣畏光盤旋，**1 隻紫紅巨螯 Lurker** 正撞擊外層木柵迸出木屑與木柵血條（畫面威脅＋防禦互動）。<br>• **HUD 全覽**：清楚顯示 `HEALTH 82/100`、`HUNGER 74/100`、`WARMTH 68/100`、`DAY 3 · DUSK · FOG`、`FIRE FUEL 58%`、滿載 7 格物品欄。一次命中評審準則 1、2、3、4 全部項目！ |
| **`2-day-gather.jpg`** | `?shot=day&seed=42` | **晴朗白晝採集（Day 2 · Day · Clear）**：明朗的日光孤島與淺灘水紋，與封面夜霧形成強烈日夜對比；玩家在水岸揮動工具採集漂流木並捕魚，飛出木屑與 `+2 Driftwood`、`+1 Fish` 浮字。 |
| **`3-craft-build.jpg`** | `?shot=craft&seed=42` | **合成與建造決策（Day 2 · Dusk · Clear）**：左側開啟黃銅合成面板展示全部 6 種配方與材料數量；場上滑鼠處顯示正在放置的 **Lantern Post** 綠色建造虛影與預計安全光圈虛線，直觀展現「採集→合成→對抗危險」深度。 |
| **`4-night-storm.jpg`** | `?shot=storm&seed=42` | **深夜暴雨攻防（Day 4 · Night · Rain）**：深黑夜幕＋斜向雨絲＋水窪漣漪＋營火蒸氣；雙重暖光防線內，玩家揮動魚叉擊中 Lurker（閃白＋半月揮擊弧＋`-22` 傷害浮字），Mistling 觸光彈退，地上閃耀黎明殘留的 **Mistglass** 霧晶。 |

---

## 7. WebAudio 程式合成音效規格（`game/src/audio/sfx.js`）

零外部音檔，於首次點擊／按鍵時 lazy 初始化 `AudioContext`；若 URL 含 `?shot=` 則靜音不啟動音訊。

| 函式 | 聲音設計（純 WebAudio 節點） |
|---|---|
| `playPickup()` | Triangle 波雙音上揚（`520Hz → 780Hz`，各 `70ms`），清脆木質拾取感 |
| `playGather(kind)` | `wood`：短促白噪聲過 Bandpass `420Hz` + 低沉 Sine `140→75Hz`（砍木）；`stone`：高頻 Triangle `1100Hz` + Bandpass `2200Hz`（敲石）；`fish`/`berry`：水花濾波噪聲／輕脆撥音 |
| `playSwing()` | 噪聲透過急速下掃 Bandpass（`1600Hz → 400Hz`, `110ms`），魚叉揮空風聲 |
| `playHit()` | 低頻 Punch Sine（`160Hz → 48Hz`, `120ms`）＋短促 Sawtooth 失真噪聲，打擊感扎實 |
| `playPlayerHurt()` | 低頻沉悶撞擊 `95Hz → 40Hz` + 雙聲道輕微失諧震動 |
| `playCraft()` | 黃銅清脆三音和弦（`587Hz → 740Hz → 880Hz` Sine + 泛音，長尾衰減 `280ms`） |
| `playBuild()` | 雙重沉實木樁落地聲（兩次間隔 `65ms` 的低通噪聲＋`110Hz` 圓木共鳴） |
| `playStokeFire()` | 火焰呼嘯（噪聲過 Bandpass `280Hz → 900Hz → 350Hz`, `320ms`）＋隨機 2 顆高頻劈啪爆音 |
| `playEat()` | 3 聲間隔 `80ms` 的極短高通咀嚼脆響 |
| `playMistlingHiss()` | 高頻共振 Bandpass（`2600Hz`, Q=6）淡入淡出 `180ms`，畏光嘶鳴 |
| `playLurkerSlam()` | Sub-bass `60Hz → 28Hz` 重擊＋木柵裂響（中頻噪聲突波） |
| `updateAmbience(state, dt)` | 持續背景音層：海浪低通粉紅噪聲（0.14Hz LFO 潮汐起伏）；靠近營火時混入低鳴與隨機火星劈啪；雨天淡入高頻雨聲噪聲；夜晚霧逼近時淡入極低沉 `62Hz` 霧海共鳴 |

---

## 8. 渲染層與模擬層的唯讀介面需求（給 codex / claude 對齊）

渲染層（`game/src/render/*`）**嚴禁修改 `state`**，僅唯讀以下欄位（請 codex 在 `docs/STATE.md` 採納或映射）：

- **時間與天氣**：`state.time.{day, phase, period}`（`period`: `'dawn'|'day'|'dusk'|'night'`）、`state.weather.{kind, intensity}`（`kind`: `'clear'|'fog'|'rain'`）、`state.fog.{radius, targetRadius}`
- **玩家**：`state.player.{x, y, vx, vy, angle, hp, maxHp, hunger, maxHunger, warmth, maxWarmth, selectedSlot, heldItem, swingTimer, swingKind, hurtTimer, walkPhase}`
- **背包**：`state.inventory`（7 格陣列 `[{ id, count, durability? } | null]`）
- **世界與實體**：
  - `state.world.{width, height, islandRadius, seed, terrain}`（或 `getElevation(x, y)` 查詢函式）
  - `state.resources[]`：`{ id, kind, x, y, hp, maxHp, wobbleTimer, depleted }`（`kind`: `'wood'|'stone'|'reed'|'berry'|'fish'|'mistglass'`）
  - `state.structures[]`：`{ id, kind, x, y, hp, maxHp, fuel, maxFuel, lightRadius, hitTimer, cookingTimer? }`（`kind`: `'campfire'|'palisade'|'lantern'|'drying_rack'`）
  - `state.drops[]`：`{ id, item, count, x, y, bobPhase }`
  - `state.creatures[]`：`{ id, kind, x, y, vx, vy, angle, hp, maxHp, aiState, tellTimer, hitTimer, animPhase }`（`kind`: `'mistling'|'lurker'`）
- **視覺事件／特效佇列**（由模擬層推入事件或由渲染層消費）：`state.events[]`（如 `{ type: 'pickup'|'hit'|'gather'|'slam'|'stoke'|'build'|'craft'|'hiss', x, y, text?, amount?, kind? }`）
- **UI 狀態**：`state.ui.{screen, craftOpen, buildKind, mouseWorldX, mouseWorldY, buildValid, nearbyPrompt}`（`screen`: `'title'|'play'|'gameover'`）
