package com.mobileapp.backend.budget;

import java.time.LocalDate;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** 支出の記録のリクエスト。例: {"category":"SHOPPING","amount":1200,"spentOn":"2026-12-22"} */
public record ExpenseRequest(
        @NotNull(message = "種類を選んでください")
        ExpenseCategory category,
        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "金額は1円以上で入力してください")
        @Max(value = BudgetService.MAX_AMOUNT, message = "1件の金額は1,000,000円までです")
        Long amount,
        @NotNull(message = "使った日を入力してください")
        LocalDate spentOn) {
}
