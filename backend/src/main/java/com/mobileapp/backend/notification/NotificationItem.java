package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;

/**
 * お知らせの1件。お知らせ一覧 API のレスポンスにもそのまま使う。
 * 例: {"id":1,"type":"TRANSFER_RECEIVED","sender":{"userCode":"bob","displayName":"Bob"},
 *      "amount":2500,"read":false,"createdAt":"2026-12-22T10:00:00+09:00"}
 * 送り主は userCode と displayName で表す（users.id は出さない）。
 */
public record NotificationItem(
        long id,
        String type,
        Sender sender,
        long amount,
        boolean read,
        OffsetDateTime createdAt) {

    /** 送金してくれた人。 */
    public record Sender(String userCode, String displayName) {
    }
}
