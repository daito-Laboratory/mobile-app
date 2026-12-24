package com.mobileapp.backend.paymentlink;

import java.math.BigDecimal;

import com.mobileapp.backend.transfer.TransferService;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** 請求リンクを作るときの入力。金額は1人あたり（請求と同じ範囲）。 */
public record CreatePaymentLinkRequest(
        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "1円以上で入力してください")
        @Digits(integer = 6, fraction = 0, message = "金額は100,000円以下の整数で入力してください")
        @Max(value = TransferService.MAX_TRANSFER_AMOUNT, message = "請求は100,000円までです") BigDecimal amount,
        String memo) {
}
