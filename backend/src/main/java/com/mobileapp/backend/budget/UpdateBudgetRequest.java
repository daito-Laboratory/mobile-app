package com.mobileapp.backend.budget;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** 上限の設定・変更のリクエスト。例: {"monthlyLimit":30000} */
public record UpdateBudgetRequest(
        @NotNull(message = "上限の金額を入力してください")
        @Min(value = 1, message = "上限は1円以上で入力してください")
        @Max(value = BudgetService.MAX_AMOUNT, message = "上限は1,000,000円までです")
        Long monthlyLimit) {
}
