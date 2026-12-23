/**
 * お知らせ機能（担当: 植木）。送金を受け取ったとき・請求が届いたとき・グループに追加されたときのお知らせと、既読・未読の管理。
 * お知らせは送金（TransferService）・請求（PaymentService）・グループ（GroupService）の機能が、元の処理と同じトランザクションの中で作る。
 * 仕様は docs/notification.md を参照。
 */
package com.mobileapp.backend.notification;
