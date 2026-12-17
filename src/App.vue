<script>
import { refresh } from './lib/store'
// #ifdef MP-WEIXIN
import { useAdapter } from './lib/api.mjs'
import { cloudAdapter, initCloud } from './lib/adapter.cloud.mjs'
// 配置了云开发环境才切到服务端，否则继续用本机数据。
if (initCloud()) useAdapter(cloudAdapter)
// #endif
export default {
  onLaunch() {
    refresh()
  }
}
</script>

<style>
page {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  color: #1b1a19;
  background: #fcf7ef;
  font-size: 24rpx;
  line-height: 1.45;
  --brand: #d46036;
  --action: #e65a29;
  --paper: #fcf7ef;
  --safe: env(safe-area-inset-bottom, 0px);
}
view, button, input, scroll-view, image { box-sizing: border-box; }
image { display: block; }
button { font: inherit; line-height: 1.45; color: inherit; margin: 0; padding: 0; border-radius: 0; background: none; }
button::after { border: none; }
button:active, .press:active { opacity: .78; }
.screen { width: 100%; min-height: 100vh; position: relative; }
.fixed { position: fixed; left: 0; right: 0; margin: 0 auto; z-index: 5; }
.center { display: flex; align-items: center; justify-content: center; }
.row { display: flex; align-items: center; }
.between { display: flex; align-items: center; justify-content: space-between; }
.primary { background: var(--brand); color: white; border-radius: 90rpx; height: 92rpx; display: flex; align-items: center; justify-content: center; font-weight: 650; font-size: 26rpx; }
.muted { color: #908980; }
.arrow { display: inline-block; width: 14rpx; height: 14rpx; border: solid currentColor; border-width: 0 3rpx 3rpx 0; transform: rotate(-45deg); border-radius: 2rpx; flex: none; }
.date { width: 127rpx; height: 87rpx; border-radius: 16rpx; font-size: 23rpx; color: #282624; background: white; box-shadow: 0 2rpx 7rpx #36200c0a; border: 2rpx solid #f7f4f0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4rpx; font-weight: 500; flex: none; }
.date .day { font-size: 20rpx; color: #888; font-weight: 400; }
.panel { border-radius: 46rpx; padding: 31rpx; background: #fffdfa; margin: 0 23rpx 23rpx; box-shadow: 0 0 40rpx #4e301008; }
.sheet-line { min-height: 88rpx; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f3ede7; gap: 18rpx; }
.sheet-line:last-child { border: none; }
.sheet-copy { color: #796f66; font-size: 25rpx; line-height: 1.8; margin: 12rpx 0 24rpx; }
.field { background: #f9f5ef; padding: 0 24rpx; height: 90rpx; border-radius: 24rpx; font-size: 28rpx; margin: 20rpx 0; }
.accent { color: var(--action); }
.strong { font-weight: 700; }
/* #ifdef H5 */
body, uni-page, uni-page-body { background: #e9e3db; }
.screen, .fixed { max-width: 440px; margin: 0 auto; }
.screen { --safe: 48rpx; box-shadow: 0 0 55px #49331d14; }
button, .press, uni-button { cursor: pointer; }
body uni-button { font: inherit; line-height: 1.45; padding: 0; margin: 0; background: transparent; border-radius: 0; color: inherit; }
body uni-button::after { border: none; }
body uni-image { display: block; }
.home-indicator { width: 267rpx; height: 10rpx; bottom: 15rpx; background: black; border-radius: 12rpx; z-index: 99; pointer-events: none; }
::-webkit-scrollbar { display: none; }
/* #endif */
</style>
