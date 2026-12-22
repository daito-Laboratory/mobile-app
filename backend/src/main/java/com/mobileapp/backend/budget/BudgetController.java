package com.mobileapp.backend.budget;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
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

    /** 今月記録した支出の一覧を返す。 */
    @GetMapping("/expenses")
    public List<Expense> expenses() {
        return budgetService.getExpenses(currentUser.id());
    }

    /** 支出（買い物・その他）を記録する。 */
    @PostMapping("/expenses")
    @ResponseStatus(HttpStatus.CREATED)
    public Expense addExpense(@Valid @RequestBody ExpenseRequest request) {
        return budgetService.addExpense(currentUser.id(), request.category(), request.amount(), request.spentOn());
    }

    /** 記録した支出を消す。 */
    @DeleteMapping("/expenses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExpense(@PathVariable long id) {
        budgetService.deleteExpense(currentUser.id(), id);
    }
}
