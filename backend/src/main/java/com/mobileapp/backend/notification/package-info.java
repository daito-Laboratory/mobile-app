/**
 * お知らせ機能（担当: 植木）。送金を受け取ったとき・請求が届いたときのお知らせと、既読・未読の管理。
 * お知らせは送金機能（TransferService）と請求機能（PaymentService）が、送金・請求の作成と同じトランザクションの中で作る。
 * 仕様は docs/notification.md を参照。
 */
package com.mobileapp.backend.notification;
