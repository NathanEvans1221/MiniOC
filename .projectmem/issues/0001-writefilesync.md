# #0001 兩個程序同時通過鎖檔檢查時，writeFileSync 會覆寫另一個程序剛建立的鎖。

- 2026-12-29T02:47:55Z `issue`: 兩個程序同時通過鎖檔檢查時，writeFileSync 會覆寫另一個程序剛建立的鎖。 [src/lockfile.js:77]
- 2026-12-29T02:49:22Z `attempt`: 暫存檔硬連結在沙箱內導致正常取得鎖與接手過期鎖兩項測試失敗。 (failed)
- 2026-12-29T02:50:40Z `attempt`: 改用 wx 排他建立，空檔和無效 PID 拒絕接管，18 項鎖測試通過。 (worked)
- 2026-12-29T02:50:42Z `fix`: acquireLock 使用 wx 保護新鎖，並拒絕不完整的 PID。lockfile.test.js 兩項競態回歸及全套 18 項皆通過。
