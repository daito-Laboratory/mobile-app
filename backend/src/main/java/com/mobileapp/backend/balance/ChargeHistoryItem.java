package com.mobileapp.backend.balance;

import java.time.OffsetDateTime;

/** チャージ履歴の1行。例: {"id":1,"amount":3000,"balanceAfter":13000,"createdAt":"2026-12-24T12:00:00+09:00"} */
public record ChargeHistoryItem(long id, long amount, long balanceAfter, OffsetDateTime createdAt) {
}
