package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;

/**
 * 履歴の1行。履歴 API のレスポンスにもそのまま使う。
 * 例: {"id":1,"direction":"SENT","partnerName":"Bob","amount":1200,"createdAt":"2026-12-20T12:00:00+09:00"}
 * direction は SENT（送った）か RECEIVED（受け取った）。
 */
public record TransferHistoryItem(
        long id,
        String direction,
        String partnerName,
        long amount,
        OffsetDateTime createdAt) {
}
