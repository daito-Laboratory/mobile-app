package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;

/**
 * お知らせの1件。お知らせ一覧 API のレスポンスにもそのまま使う。
 * 例: {"id":1,"type":"TRANSFER_RECEIVED","sender":{"userCode":"bob","displayName":"Bob"},
 *      "amount":2500,"read":false,"createdAt":"2026-12-22T10:00:00+09:00","paymentRequest":null}
 * paymentRequest は、PAYMENT_REQUESTED（請求が届いた）と、自分の請求が支払われた TRANSFER_RECEIVED に入る。
 * 請求と関係のない送金の受け取りでは null。
 * 送り主は userCode と displayName で表す（users.id は出さない）。
 */
public record NotificationItem(
        long id,
        String type,
        Sender sender,
        long amount,
        boolean read,
        OffsetDateTime createdAt,
        PaymentRequestInfo paymentRequest) {

    /** 送金してくれた人、または請求してきた人。 */
    public record Sender(String userCode, String displayName) {
    }

    /** もとになった請求。paid は支払い済みか。 */
    public record PaymentRequestInfo(long id, boolean paid) {
    }
}
