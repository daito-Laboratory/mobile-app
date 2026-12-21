package com.mobileapp.backend.balance;

import java.time.OffsetDateTime;

/** 残高 API のレスポンス。例: {"balance":10000,"updatedAt":"2026-12-21T15:00:00+09:00"} */
public record BalanceResponse(long balance, OffsetDateTime updatedAt) {

    static BalanceResponse from(Account account) {
        return new BalanceResponse(account.getBalance(), account.getUpdatedAt());
    }
}
