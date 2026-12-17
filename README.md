# Table for Six

使用 uni-app、Vue 3、Vite 製作的微信小程序與 H5 預覽。預設開啟深圳「发现」，以 2026 年 12 月 16 日為固定展示日期。介面沿用五張參考圖的簡體中文。

## 執行

在專案根目錄使用 Node.js 與 npm。已用 Node 26.15.0、npm 11.21.3 驗證。Windows PowerShell 若限制執行 npm.ps1，可改用 npm.cmd。

```sh
npm ci
npm run dev:h5
npm run dev:mp-weixin
```

兩個 dev 指令各自啟動持續監看的程序，可分開執行。H5 使用終端列出的本機網址。微信開發者工具可直接匯入已編譯的 `dist/build/mp-weixin`，開發監看模式則匯入 `dist/dev/mp-weixin`。`src/manifest.json` 的 `mp-weixin.appid` 已填入 `wxbc02cf81b710014b`。

```sh
npm test
npm run build:mp-weixin
npm run build:h5
```

H5 正式版產物在 `dist/build/h5`，需用 HTTP 伺服器從該目錄根路徑提供服務。桌面預覽限制最大寬度為 440px。模擬手機的頂部膠囊及底部橫條只用於 H5，微信端會根據原生膠囊及安全區排版。

## GitHub Pages

推送到 `main` 後，GitHub Actions 會安裝鎖定版本的依賴、執行測試，再將 `dist/build/h5` 發布到 GitHub Pages。也可以在 Actions 的「Publish H5 to GitHub Pages」手動重新部署。若複製此倉庫，請在 Settings → Pages 將來源選為 GitHub Actions。

網站採用 hash 路由，支援 `/table-for-six/` 專案子路徑。網站資料只存在各自瀏覽器內。微信小程序需另外編譯和發布。

## 快速體驗

1. 在「首页」點擊城市、左右滑動海報或點擊下方圓點。點擊「词不一样就跑步」海報可在同一台手機輪流答題。
2. 點擊酒局的 12 月 19 日場次，切換日期，領取新人券，將人數改為 2。合計金額會從 236 元變為 216 元。
3. 點「确认预约」，核對內容後點「确认模拟预约」。在「發現」查看預約，在「消息」查看通知，或從「我的 → 我的订单」取消。取消使用新人券的訂單會退回該券。
4. 首次使用時可從「發現」閱讀新手指引。下拉或點擊「我的」頭像可修改暱稱和簽名，設定頁可切換站內預約通知。
5. 預約後到「我的 → 我的同桌」可看到該場次的同桌名單；「我的 → 实名认证」可填姓名與身分證號完成本機實名登記；「我的 → 加入社群」可登記所在城市的入群意向。

## 云开发（后端）

前端所有資料存取都經過 `src/lib/api.mjs`，底下掛的是哪個 adapter 決定了資料去哪。小程序端可以換成微信雲開發，H5 仍走本機。

部署步驟：

1. 在微信開發者工具打開 `dist/build/mp-weixin`，左側「雲開發」建立環境，記下**環境 ID**。
2. 把環境 ID 填進 `src/lib/cloud.config.mjs` 的 `cloudEnv`。留空時小程序繼續用本機資料，方便未開通雲開發時開發。
3. 雲開發控制台建立四個集合：`profiles`、`sessions`、`orders`、`messages`。權限都設為「僅創建者可讀寫」即可，所有讀寫都經雲函數，不直接從客戶端存取。
4. 重新 `npm run build:mp-weixin`。`vite.config.js` 會把 `cloudfunctions/` 複製到 `dist/build/mp-weixin/cloudfunctions`，`manifest.json` 的 `cloudfunctionRoot` 指向它。
5. 在開發者工具右鍵 `api` 雲函數 →「上傳並部署：雲端安裝依賴」。
6. 首次進入「首页」時，`ensureSessions()` 會把場次從目錄寫進 `sessions` 集合；之後 `count` 由資料庫持有，預約 `_.inc` 扣位、取消還位，兩者都在 `db.runTransaction` 內完成。

已知限制：H5 沒有雲開發環境，仍走 `adapter.local.mjs`；`createOrder` 的「同場次重複預約」檢查在交易外，兩個請求同時到達時可能各建一單，需要時可改成交易內查詢。`reset()` 在雲端直接拒絕，服務端資料不可由客戶端清除。

## 範圍與資料

- `src/pages/index` 包含四個主分頁及其彈層，`src/pages/detail` 負責活動詳情、場次、優惠及預約。共用頂欄和底部彈層在 `src/components`。
- `src/lib/api.mjs` 是前端唯一的資料入口，所有呼叫都是 async，回傳「這次改變了什麼」的快照。元件不直接讀寫儲存，也不直接引用寫死的資料。`useAdapter()` 可換掉資料來源，接後端時只改這一行。
- `src/lib/adapter.local.mjs` 是後端的本機替代品，擁有與後端相同的職責：場次庫存、優惠券狀態、訂單與取消規則、站內訊息。庫存以 `slotKey` 為鍵記在 `tfs-local-v1.inventory`，預約扣位、取消還位。
- `src/lib/adapter.cloud.mjs` 呼叫 `api` 雲函數，契約與本機版完全相同。`cloudfunctions/api/index.js` 用一個 action 路由實作全部方法，身份取自 `cloud.getWXContext().OPENID`。雲函數無法 import `src/`，所以 `cloudfunctions/api/lib/` 放了 `events.mjs` 與 `verify.mjs` 的副本；`tests/cloud-sync.test.mjs` 會在副本與 `src/lib/` 不一致時失敗，改動規則後記得同步。
- `src/lib/events.mjs` 管理展示場次、定價、重複預約檢查、退券及同桌名單。目前只上線「盲盒酒局」，首場採用圖中的 118 元、105/132 人；飯局（98 元）已暫時移除，要恢復時把它加回 `events` 陣列並補回 `Discover.vue` 的海報與 `src/static/dinner.png` 即可。其他場次人數、其他城市和截圖未展示的內容均為示例。日期和「今天」「明天」固定對應參考圖，未對接實時場次或地址。`tablemates()` 由場次推導出每桌約六人的同桌名單，同一場次每次結果一致。
- `src/lib/verify.mjs` 只做本機實名校驗：姓名限制 2–20 個中英文字元，證件號按 GB 11643 校驗碼與出生日期驗證，且僅保存末四位。
- `src/lib/store.js` 只是資料層回傳結果的響應式鏡像，不持有真相。清除本機鍵值 `tfs-local-v1` 並重啟可恢復初始狀態。
- 在 `cloudEnv` 填好並部署雲函數之前，資料仍全在本機：訂單不會傳送至商家，也沒有真實付款、退款、登入、社群入群與外部推播；實名認證、同桌面單與入群意向均為模擬，社群二維碼為佔位。取消時限與地址解鎖為展示文案。微信分享和客服按鈕使用原生開放能力，需配置對應帳號並實機驗證。H5 分享會複製連結。
- 還沒有真實付款：接微信支付需要商戶號，商戶進件要營業執照，個人主體辦不下來。沒有商戶號之前，`createOrder` 只建單不扣款。
- 上線前仍需要：換成有權公開使用的品牌與頭像素材，並完成小程序備案。

## 素材

原圖提供了品牌字樣、活動卡片插畫、默契挑戰海報、圖標和局部頭像素材，均在 `src/static`。導覽、表單、按鈕、卡片和動態文字由元件實作。酒局大圖以內建 ImageGen 依第 5 張圖補繪，移除被微信按鈕遮住的區域後以 JPEG 存為 `src/static/hero.jpg`。生成提示詞如下。

> Use the provided screenshot as an edit target. Extract ONLY the top orange illustration as a standalone landscape poster (3:2 aspect ratio). Replicate the top 1081 x 707 pixels as exactly as possible. Erase all phone overlays: time, wifi, battery, back button, share button and menu capsule, filling in the small missing portions of the orange walls and dark leaves. Keep the two orange cocktail glasses, orange wedge, peach tabletop, dark green leaves and the white cube brand logo, lettering "Table for Six", "盲盒酒局", "无所求·有所得" exactly in their original positions and sizes. Keep the poster's grainy illustration and color palette. No other text, no interface, no border. The illustration must fill the entire wide image, with no content from the app below it.
