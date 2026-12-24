package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;

/**
 * お知らせの1件。お知らせ一覧 API のレスポンスにもそのまま使う。
 * 例: {"id":1,"type":"TRANSFER_RECEIVED","sender":{"userCode":"bob","displayName":"Bob"},
 *      "amount":2500,"read":false,"createdAt":"2026-12-22T10:00:00+09:00","paymentRequest":null,"group":null,"memo":"昨日のランチ代"}
 * paymentRequest は、PAYMENT_REQUESTED（請求が届いた）と、自分の請求が支払われた TRANSFER_RECEIVED に入る。
 * 請求と関係のない送金の受け取りでは null。
 * group は、GROUP_ADDED（グループに追加された）にだけ入る。このとき amount は null。
 * memo は、送金した人が書いた内容。書かれていないときと、送金の受け取り以外では null。
 * 送り主は userCode と displayName で表す（users.id は出さない）。
 */
public record NotificationItem(
        long id,
        String type,
        Sender sender,
        Long amount,
        boolean read,
        OffsetDateTime createdAt,
        PaymentRequestInfo paymentRequest,
        GroupInfo group,
        String memo) {

    /** 送金してくれた人、請求してきた人、またはグループに追加した人。 */
    public record Sender(String userCode, String displayName) {
    }

    /** もとになった請求。paid は支払い済みか。 */
    public record PaymentRequestInfo(long id, boolean paid) {
    }

    /** 追加されたグループ。joined は今も参加しているか（退会していれば false）。 */
    public record GroupInfo(long id, String name, boolean joined) {
    }
}
