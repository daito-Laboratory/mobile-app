package com.mobileapp.backend.budget;

import java.time.YearMonth;

/**
 * 使いすぎ API のレスポンス。
 * 例: {"month":"2026-12","monthlyLimit":30000,"spent":14000,
 *      "breakdown":{"shopping":8000,"transfer":1500,"other":4500},"status":"OK"}
 * monthlyLimit は未設定なら null。
 */
public record BudgetResponse(String month, Long monthlyLimit, long spent, SpendingBreakdown breakdown,
        BudgetStatus status) {

    static BudgetResponse of(YearMonth month, Long monthlyLimit, SpendingBreakdown breakdown) {
        long spent = breakdown.total();
        return new BudgetResponse(month.toString(), monthlyLimit, spent, breakdown,
                BudgetStatus.of(spent, monthlyLimit));
    }
}
