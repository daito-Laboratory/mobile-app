package com.mobileapp.backend.budget;

import java.time.YearMonth;

/**
 * 使いすぎ API のレスポンス。
 * 例: {"month":"2026-12","monthlyLimit":30000,"spent":14000,"status":"OK"}
 * monthlyLimit は未設定なら null。
 */
public record BudgetResponse(String month, Long monthlyLimit, long spent, BudgetStatus status) {

    static BudgetResponse of(YearMonth month, Long monthlyLimit, long spent) {
        return new BudgetResponse(month.toString(), monthlyLimit, spent, BudgetStatus.of(spent, monthlyLimit));
    }
}
