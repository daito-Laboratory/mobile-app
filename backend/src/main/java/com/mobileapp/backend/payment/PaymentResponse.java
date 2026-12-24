package com.mobileapp.backend.payment;

public record PaymentResponse(long id, String userCode, String displayName, long amount, String memo) {
}
