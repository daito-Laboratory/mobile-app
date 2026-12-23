package com.mobileapp.backend.budget;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** 使いすぎ API。仕様は docs/budget.md を参照。 */
@RestController
@RequestMapping("/api/budget")
public class BudgetController {

    private final BudgetService budgetService;
    private final CurrentUser currentUser;

    public BudgetController(BudgetService budgetService, CurrentUser currentUser) {
        this.budgetService = budgetService;
        this.currentUser = currentUser;
    }

    /** 今月の使用金額と上限を返す。 */
    @GetMapping
    public BudgetResponse get() {
        return budgetService.getCurrent(currentUser.id());
    }

    /** amount 円を送金したらどうなるかを返す（送金はしない）。 */
    @GetMapping("/preview")
    public BudgetResponse preview(@RequestParam long amount) {
        return budgetService.previewTransfer(currentUser.id(), amount);
    }

    /** 月の上限を設定・変更する。 */
    @PutMapping
    public BudgetResponse update(@Valid @RequestBody UpdateBudgetRequest request) {
        return budgetService.updateMonthlyLimit(currentUser.id(), request.monthlyLimit());
    }
}
