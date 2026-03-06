# 8th Wall WebAR 專案架構

使用 **Vite** + **Vue 3** + **TypeScript** + **Tailwind CSS** 開發，為每種 8th Wall 應用類型提供獨立範例。

---

## 技術棧

| 項目 | 說明 |
|------|------|
| **Vite** | 建置工具，快速 HMR、ESM |
| **Vue 3** | Composition API、`<script setup>` |
| **TypeScript** | 型別安全、8th Wall API 型別 |
| **Tailwind CSS** |  utility-first 樣式、響應式 UI |
| **Vue Router** | 各範例頁面路由 |
| **8th Wall Engine** | xr-standalone 二進位（含 SLAM / Face） |

---

## 目錄結構

```
8th/
├── public/                          # 靜態資源（不經 Vite 處理）
│   ├── lib/                         # 8th Wall 引擎（xr-standalone 解壓後）
│   │   ├── xrweb.js
│   │   └── ...                      # 其他 engine 檔案
│   ├── image-targets/               # Image Target 用 JSON + 圖檔
│   │   ├── target1.json
│   │   ├── target1.jpg
│   │   └── ...
│   └── favicon.ico
│
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── env.d.ts
│   │
│   ├── assets/                      # 需經 Vite 處理的資源
│   │   ├── textures/
│   │   ├── models/
│   │   └── ...
│   │
│   ├── router/
│   │   └── index.ts                 # 路由：首頁 + 各範例頁
│   │
│   ├── views/                       # 頁面（每個範例一頁）
│   │   ├── HomeView.vue             # 範例選單
│   │   ├── face-effects/
│   │   │   └── FaceEffectsDemo.vue  # 臉部 AR 範例
│   │   ├── image-targets/
│   │   │   └── ImageTargetsDemo.vue # 影像標的 AR 範例
│   │   ├── world-effects/
│   │   │   └── WorldEffectsDemo.vue # 世界 / SLAM AR 範例
│   │   ├── sky-effects/
│   │   │   └── SkyEffectsDemo.vue   # 天空特效範例
│   │   └── absolute-scale/
│   │       └── AbsoluteScaleDemo.vue # 絕對尺度範例
│   │
│   ├── components/                  # 共用元件
│   │   ├── XRCanvas.vue             # 全螢幕 8th Wall canvas 容器
│   │   ├── BackButton.vue           # 返回首頁
│   │   └── ui/                      # 通用 UI
│   │
│   ├── composables/                 # 組合式函式（8th Wall 邏輯）
│   │   ├── useXR8.ts                # 載入 XR8、preload chunks
│   │   ├── useFaceEffects.ts        # 臉部追蹤 / 濾鏡
│   │   ├── useImageTargets.ts       # 影像標的設定
│   │   ├── useWorldEffects.ts       # World / SLAM
│   │   ├── useSkyEffects.ts         # 天空特效
│   │   └── useAbsoluteScale.ts      # 絕對尺度
│   │
│   ├── types/                       # TypeScript 型別
│   │   └── xr8.d.ts                 # 8th Wall 全域型別（可選）
│   │
│   └── styles/
│       └── index.css                # Tailwind directives + 全域樣式
│
├── index.html                       # 入口 HTML（含 8th Wall script 標籤）
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── PROJECT_STRUCTURE.md             # 本檔案
```

---

## 各範例對應的 8th Wall 能力

| 範例 | 路徑 | 預載 Chunk | 說明 |
|------|------|------------|------|
| **Face Effects** | `/face-effects` | `face` | 臉部追蹤、濾鏡、貼紙、試妝 |
| **Image Targets** | `/image-targets` | `slam` | 掃描圖卡觸發 3D/影片 |
| **World Effects** | `/world-effects` | `slam` | 空間錨點、放置 3D 物件 |
| **Sky Effects** | `/sky-effects` | `slam`（戶外） | 替換/疊加天空 |
| **Absolute Scale** | `/absolute-scale` | `slam` | 真實世界尺度 3D 物件 |

---

## 範例頁面職責（簡述）

### 1. Face Effects Demo (`/face-effects`)
- 使用 `data-preload-chunks="face"` 或 `loadChunk('face')`。
- 全螢幕 camera 預覽 + 臉部 mesh / 貼圖覆蓋。
- 可做：簡單濾鏡、單一 3D 頭飾或貼紙。

### 2. Image Targets Demo (`/image-targets`)
- 使用 `loadChunk('slam')`，`XR8.XrController.configure({ imageTargetData })` 指向 `public/image-targets/*.json`。
- 掃到目標圖後顯示 3D 或 2D 內容（例如 A-Frame 或 Three.js 實體）。

### 3. World Effects Demo (`/world-effects`)
- 使用 `loadChunk('slam')`，World 模式。
- 點擊或平面偵測放置 3D 物件（可搭配 A-Frame 或 Three.js）。

### 4. Sky Effects Demo (`/sky-effects`)
- 使用 `loadChunk('slam')`，相機對天空。
- 替換天空紋理或疊加效果（需 8th Wall Sky 模組 API）。

### 5. Absolute Scale Demo (`/absolute-scale`)
- 使用 `loadChunk('slam')`，啟用絕對尺度。
- 放置與真實尺寸一致的 3D 模型（例如家具、產品）。

---

## 8th Wall 腳本載入方式（index.html）

建議在 `index.html` 中預載所需 chunk，例如僅臉部時預載 `face`，有 SLAM 時預載 `slam`。若不同頁面需不同 chunk，可改為在對應 Vue 頁面內動態載入：

```html
<!-- 方案 A：在 index 預載單一 chunk（全站同一類型時） -->
<script src="/lib/xrweb.js" data-preload-chunks="slam"></script>

<!-- 方案 B：不預載，改由各頁 composable 呼叫 loadChunk('slam') / loadChunk('face') -->
<script src="/lib/xrweb.js"></script>
```

若 SPA 內多種範例並存，建議**不**在 index 寫死 `data-preload-chunks`，改在進入對應路由後由 `useXR8` 或各 `use*Effects` 呼叫 `XR8.loadChunk('slam')` 或 `XR8.loadChunk('face')`，再啟動 XR。

---

## 路由規劃（router/index.ts）

```ts
// 路徑與元件對應
/               → HomeView（範例選單）
/face-effects   → FaceEffectsDemo
/image-targets → ImageTargetsDemo
/world-effects → WorldEffectsDemo
/sky-effects   → SkyEffectsDemo
/absolute-scale → AbsoluteScaleDemo
```

---

## 開發與建置

本專案使用 **pnpm** 管理依賴。

```bash
# 安裝依賴
pnpm install

# 開發（需 HTTPS 或 localhost，行動裝置可同網段預覽）
pnpm dev

# 建置
pnpm build

# 預覽建置結果（多數 WebAR 需在真機或 HTTPS 環境測）
pnpm preview
```

---

## 注意事項

1. **引擎檔案**：從 [8th Wall engine](https://github.com/8thwall/engine) 下載 `xr-standalone.zip`，解壓到 `public/lib/`，確保 `xrweb.js` 路徑與 `index.html` 中 `src` 一致。
2. **HTTPS / localhost**：相機與 XR 多數僅在安全環境可用，本機用 `localhost` 或 `127.0.0.1` 即可。
3. **Image Targets**：需先用 8th Wall 的 Image Target Processor CLI 產出 JSON，圖檔與 JSON 放在 `public/image-targets/`。
4. **Tailwind**：在 `tailwind.config.js` 中 content 需包含 `./index.html` 與 `./src/**/*.{vue,ts}`，以便掃到所有類名。

---

## 下一步

1. 安裝依賴：`pnpm install`（若未安裝 pnpm：`corepack enable && corepack prepare pnpm@latest --activate`）。
2. 將 `xr-standalone.zip` 解壓到 `public/lib/`。
3. 在 `useXR8` 中實作 `loadChunk` 與 XR 啟動流程，再在各 demo 頁面接上對應的 composable。
