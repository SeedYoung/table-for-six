# Table for Six

使用 uni-app、Vue 3、Vite 製作的微信小程序與 H5 預覽。預設開啟深圳「发现」，以 2026 年 12 月 16 日為固定展示日期。介面沿用五張參考圖的簡體中文。

## 執行

在專案根目錄使用 Node.js 與 npm。已用 Node 26.15.0、npm 11.21.3 驗證。Windows PowerShell 若限制執行 npm.ps1，可改用 npm.cmd。

```sh
npm ci
npm run dev:h5
npm run dev:mp-weixin
```

兩個 dev 指令各自啟動持續監看的程序，可分開執行。H5 使用終端列出的本機網址。微信開發者工具可直接匯入已編譯的 `dist/build/mp-weixin`，開發監看模式則匯入 `dist/dev/mp-weixin`。目前使用 touristappid，若要在自己的微信帳號下測試分享、客服或上傳，請在 `src/manifest.json` 的 `mp-weixin.appid` 填入對應小程序的 AppID，再重新編譯。

```sh
npm test
npm run build:mp-weixin
npm run build:h5
```

H5 正式版產物在 `dist/build/h5`，需用 HTTP 伺服器從該目錄根路徑提供服務。桌面預覽限制最大寬度為 440px。模擬手機的頂部時鐘、膠囊及底部橫條只用於 H5，微信端會根據原生膠囊及安全區排版。

## GitHub Pages

推送到 `main` 後，GitHub Actions 會安裝鎖定版本的依賴、執行測試，再將 `dist/build/h5` 發布到 GitHub Pages。也可以在 Actions 的「Publish H5 to GitHub Pages」手動重新部署。若複製此倉庫，請在 Settings → Pages 將來源選為 GitHub Actions。

網站採用 hash 路由，支援 `/table-for-six/` 專案子路徑。網站資料只存在各自瀏覽器內。微信小程序需另外編譯和發布。

## 快速體驗

1. 在「发现」點擊城市、左右滑動海報或點擊下方圓點。點擊「词不一样就跑步」海報可在同一台手機輪流答題。
2. 點擊酒局的 12 月 19 日場次，切換日期，領取新人券，將人數改為 2。合計金額會從 236 元變為 216 元。
3. 點「确认预约」，核對內容後點「确认模拟预约」。在「赴约」查看預約，在「消息」查看通知，或從「我的 → 我的订单」取消。取消使用新人券的訂單會退回該券。
4. 首次使用時可從「赴约」閱讀新手指引。下拉或點擊「我的」頭像可修改暱稱和簽名，設定頁可切換站內預約通知。

## 範圍與資料

- `src/pages/index` 包含四個主分頁及其彈層，`src/pages/detail` 負責活動詳情、場次、優惠及預約。共用頂欄和底部彈層在 `src/components`。
- `src/lib/events.mjs` 管理展示場次、定價、重複預約檢查及退券。酒局首場採用圖中的 118 元、105/132 人。飯局 98 元、其他場次人數、其他城市和截圖未展示的內容均為示例。日期和「今天」「明天」固定對應參考圖，未對接實時場次或地址。
- `src/lib/store.js` 透過 uni 本機儲存保存訂單、訊息、暱稱等。清除本機鍵值 `tfs-local-v1` 並重啟可恢復初始狀態。訂單不會傳送至商家，也沒有真實付款、退款、實名驗證、登入、社群入群、同桌配對與外部推播。取消時限與地址解鎖為展示文案。微信分享和客服按鈕使用原生開放能力，需配置對應帳號並實機驗證。H5 分享會複製連結。
- 上線前應由服務端管理用戶身分、場次庫存、價格、優惠券核銷、訂單與取消規則，並換成有權公開使用的品牌與頭像素材。

## 素材

原圖提供了品牌字樣、活動卡片插畫、默契挑戰海報、圖標和局部頭像素材，均在 `src/static`。導覽、表單、按鈕、卡片和動態文字由元件實作。酒局大圖以內建 ImageGen 依第 5 張圖補繪，移除被微信按鈕遮住的區域後以 JPEG 存為 `src/static/hero.jpg`。生成提示詞如下。

> Use the provided screenshot as an edit target. Extract ONLY the top orange illustration as a standalone landscape poster (3:2 aspect ratio). Replicate the top 1081 x 707 pixels as exactly as possible. Erase all phone overlays: time, wifi, battery, back button, share button and menu capsule, filling in the small missing portions of the orange walls and dark leaves. Keep the two orange cocktail glasses, orange wedge, peach tabletop, dark green leaves and the white cube brand logo, lettering "Table for Six", "盲盒酒局", "无所求·有所得" exactly in their original positions and sizes. Keep the poster's grainy illustration and color palette. No other text, no interface, no border. The illustration must fill the entire wide image, with no content from the app below it.
