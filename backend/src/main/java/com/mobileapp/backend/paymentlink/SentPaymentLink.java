package com.mobileapp.backend.paymentlink;

import java.time.OffsetDateTime;
import java.util.List;

/** 自分が作った請求リンク（金額、作った日時、払った人）。払った人は払った順。相手は userCode と displayName で表す */
public record SentPaymentLink(long id, long amount, OffsetDateTime createdAt, List<Payer> payers) {

    /** リンクを払った人 */
    public record Payer(String userCode, String displayName) {
    }
}
