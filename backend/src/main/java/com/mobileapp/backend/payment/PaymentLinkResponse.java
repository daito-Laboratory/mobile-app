package com.mobileapp.backend.payment;

/** 請求リンクの内容。userCode と displayName は請求した人、mine は見ている本人が作ったリンクかどうか。 */
public record PaymentLinkResponse(
        String token, String userCode, String displayName, long amount, boolean paid, boolean mine) {
}
