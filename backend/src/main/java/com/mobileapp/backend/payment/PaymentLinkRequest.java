package com.mobileapp.backend.payment;

import java.math.BigDecimal;
import java.util.UUID;

import com.mobileapp.backend.transfer.TransferService;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** 請求リンクの作成。例: {"amount":1500,"requestId":"6f1c...（UUID）"} */
public record PaymentLinkRequest(
        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "1円以上で入力してください")
        @Digits(integer = 6, fraction = 0, message = "金額は100,000円以下の整数で入力してください")
        @Max(value = TransferService.MAX_TRANSFER_AMOUNT, message = "請求は100,000円までです")
        BigDecimal amount,

        @NotNull(message = "請求の識別子が必要です")
        UUID requestId) {
}
