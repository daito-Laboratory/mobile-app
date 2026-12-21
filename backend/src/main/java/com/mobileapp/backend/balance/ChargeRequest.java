package com.mobileapp.backend.balance;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** チャージ API のリクエスト。例: {"amount":1000} */
public record ChargeRequest(
        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "金額は1円以上で入力してください")
        @Max(value = BalanceService.MAX_CHARGE_AMOUNT, message = "1回のチャージは100,000円までです")
        Long amount) {
}
