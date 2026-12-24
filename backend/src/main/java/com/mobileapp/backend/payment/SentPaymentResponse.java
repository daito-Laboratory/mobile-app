package com.mobileapp.backend.payment;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 自分が送った請求1件。1対1の請求（type = REQUEST）と、請求リンク（type = LINK）がある。相手は userCode と displayName で表す。
 * REQUEST：payer（請求した相手）と paid（支払われたか）が入る。割り勘の確定で送った請求なら split も入る。payers は null
 * LINK：payers（払った人、払った順）が入る。payer・paid・split は null（リンクは相手が決まっておらず、何人でも払える）
 * createdAt：請求した日時。記録が残っていない古い請求は null
 */
public record SentPaymentResponse(String type, long id, long amount, OffsetDateTime createdAt,
        Person payer, Boolean paid, Split split, List<Person> payers) {

    public record Person(String userCode, String displayName) {
    }

    /** 割り勘の確定で送った請求の、もとの割り勘（イベント名とグループ名） */
    public record Split(long id, String title, String groupName) {
    }

    static SentPaymentResponse request(long id, long amount, OffsetDateTime createdAt, Person payer, boolean paid,
            Split split) {
        return new SentPaymentResponse("REQUEST", id, amount, createdAt, payer, paid, split, null);
    }

    static SentPaymentResponse link(long id, long amount, OffsetDateTime createdAt, List<Person> payers) {
        return new SentPaymentResponse("LINK", id, amount, createdAt, null, null, null, payers);
    }
}
