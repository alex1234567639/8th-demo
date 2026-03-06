# Image Targets 資源

用於 **掃描圖卡觸發 3D／影片** 範例。

## 圖卡 JSON 從哪裡來？

8th Wall 已改為開源，**不再使用雲端後台**。圖卡定義 JSON 請用官方開源的 **Image Target Processor** 產出，再在自架專案裡用 `imageTargetData` 傳入。

### 官方連結（現行）

| 用途 | 連結 |
|------|------|
| **8th Wall 官網**（開源、下載、文件） | [8thwall.org](https://8thwall.org) |
| **Image Target Processor**（產出圖卡 JSON 的 CLI 工具） | [GitHub: 8thwall/8thwall → apps/image-target-cli](https://github.com/8thwall/8thwall/tree/main/apps/image-target-cli) |
| **XR 引擎下載（xr-standalone）** | [8th.io/xrjs](https://8th.io/xrjs) |
| **自架專案設定 imageTargetData** | [Self Hosted - Configure Image Targets](https://www.8thwall.com/docs/migration/self-hosted/#configure-image-targets) |

### 取得圖卡定義的方式

1. 到 **[8thwall.org](https://8thwall.org)** 或 **[GitHub 8thwall/8thwall](https://github.com/8thwall/8thwall)** 取得 **Image Target Processor**（開源工具，在 `apps/image-target-cli`）。
2. 依該工具的說明，用你的圖檔（如 `target1.jpg`）產出圖卡定義 JSON。
3. 將產出的 JSON 存成 `target1.json` 放到本目錄，專案會從 `/image-targets/target1.json` 載入並傳給 `XR8.XrController.configure({ imageTargetData: [...] })`。

**不需帳號登入**：開源流程皆從 GitHub 下載工具、本地產出 JSON 即可。

## 本專案設定步驟

1. 依上方方式取得圖卡定義 JSON，命名為 `target1.json`（或於 `useImageTargets.ts` 的 `DEFAULT_TARGET_FILES` 加入其他檔名）。
2. 將 `target1.json` 放在此目錄（`public/image-targets/`）。若 JSON 需參照圖檔，可一併放置（如 `target1.jpg`），並確保路徑正確。
3. 啟動 App 後進入「Image Targets」頁面，對準該圖卡即可觸發 3D 或影片疊加。

## 程式行為

- `useImageTargets` 會從 `/image-targets/target1.json` 載入圖卡資料，並呼叫 `XR8.XrController.configure({ imageTargetData: [...] })`。
- 若此目錄尚無任何 target JSON，相機仍會開啟，但不會辨識圖卡，畫面上會顯示「請對準圖卡」。
