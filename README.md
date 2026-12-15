# 溫心智慧日照家庭聯絡簿暨家屬溝通管理系統 V2.0

本專案為整合「家屬端 LINE LIFF 行動介面」與「機構工作人員管理後台」之全端系統，支援每日家庭聯絡簿登打與審核、護理師／主任線上問題分流、安全私有活動照片上傳、AI 照服員文字潤飾整理與繁體中文 A4 PDF 報表列印。

## 系統需求

- Node.js 22.5+（或 `agy-node`，內建 `node:sqlite`）

## 雙擊即開（Windows / macOS 免安裝直接開啟）

1. 解壓縮本資料夾後：
   - **免伺服器純瀏覽器體驗**：直接雙擊 **`單檔即開版.html`**，即可直接以瀏覽器開啟完整互動介面。
   - **完整本機伺服器（含 SQLite 資料庫與 AI 整理）**：雙擊 **`start.bat`**，系統已預先編譯好 `dist/server.cjs` 與前端資源，**免執行 `npm install`**，就緒後自動開啟 `http://localhost:3000`。
2. 若出現連接埠被佔用，請先關閉舊的執行視窗後再重新執行 `start.bat`。

## 開發模式啟動（Windows / macOS / Linux）

若需要修改原始碼進行開發：

1. 安裝相依套件：
   ```bash
   npm install
   ```

2. 建立環境變數檔（選用，若需啟用 AI 照服員文字整理請填入 `GEMINI_API_KEY`）：
   ```bash
   cp .env.example .env
   ```

3. 啟動開發伺服器（埠號 `3000`）：
   ```bash
   npm run dev
   ```

## 系統入口網址

- 雙視角體驗入口：`http://localhost:3000/`
- 家屬端 LINE LIFF：`http://localhost:3000/liff/`
- 機構工作人員後台：`http://localhost:3000/admin/`

## GitHub Pages 靜態展示部署

若將專案上傳至 GitHub 並開啟 **GitHub Pages**：

1. 本專案已內建已編譯的 `docs/` 資料夾與 `.github/workflows/deploy.yml`。
2. 建議於 GitHub 儲存庫的 **Settings → Pages** 將來源（Source）設為 **Deploy from a branch → `main` → `/docs`** 或 **GitHub Actions**。
3. GitHub Pages 僅提供靜態網頁託管（無 Node.js / SQLite 後端），系統會自動切換為瀏覽器本地端離線展示模式；若需多人連線、SQLite 資料庫與 AI 整理功能，請下載專案並於本機執行 `start.bat` 或 `npm run dev`。

