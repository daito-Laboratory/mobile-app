package com.mobileapp.backend.budget;

import java.time.LocalDate;

/** 手で記録した支出1件。そのまま API のレスポンスになる。 */
public record Expense(long id, ExpenseCategory category, long amount, LocalDate spentOn) {
}
