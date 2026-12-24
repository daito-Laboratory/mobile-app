package com.mobileapp.backend.paymentlink;

/**
 * 請求リンクの内容。請求した人は userCode と displayName で表す（users.id は返さない）。
 *
 * @param mine 自分が作ったリンクか（自分では払えない）
 * @param paid 自分がもう払ったか
 */
public record PaymentLinkResponse(String userCode, String displayName, long amount, boolean mine, boolean paid, String memo) {
}
