package com.mobileapp.backend.paymentlink;

/** 作った請求リンクの番号。画面はここから URL（/pay/{id}）を作る。 */
public record PaymentLinkCreated(long id) {
}
