package com.mobileapp.backend.payment;

import java.time.OffsetDateTime;

/**
 * 届いた請求（未払い）1件。userCode・displayName は請求した人。
 * createdAt：請求した日時（記録のない古い請求は null）。split：割り勘の確定で届いた請求なら、もとの割り勘（ほかは null）
 */
public record PaymentResponse(long id, String userCode, String displayName, long amount,
        OffsetDateTime createdAt, SentPaymentResponse.Split split, String memo) {
}
