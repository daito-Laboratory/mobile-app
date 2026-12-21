package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;

import com.mobileapp.backend.transfer.TransferService.TransferResult;

/**
 * 送金 API のレスポンス。
 * 例: {"id":1,"receiver":{"userCode":"bob","displayName":"Bob"},"amount":1000,
 *      "balance":9000,"createdAt":"2026-12-21T15:00:00+09:00"}
 * balance は送金後の自分の残高。
 */
public record TransferResponse(Long id, RecipientResponse receiver, long amount, long balance,
        OffsetDateTime createdAt) {

    static TransferResponse from(TransferResult result) {
        return new TransferResponse(
                result.transfer().getId(),
                RecipientResponse.from(result.receiver()),
                result.transfer().getAmount(),
                result.balance(),
                result.transfer().getCreatedAt());
    }
}
