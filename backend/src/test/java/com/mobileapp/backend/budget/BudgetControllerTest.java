package com.mobileapp.backend.budget;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（BudgetService をモックに置き換える）
@WebMvcTest(BudgetController.class)
@Import(CurrentUser.class)
class BudgetControllerTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 22);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BudgetService budgetService;

    @Test
    void 今月の使用金額と上限を返す() throws Exception {
        when(budgetService.getCurrent(1L)).thenReturn(response(30_000L));

        mockMvc.perform(get("/api/budget").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value("2026-12"))
                .andExpect(jsonPath("$.monthlyLimit").value(30_000))
                .andExpect(jsonPath("$.spent").value(14_000))
                .andExpect(jsonPath("$.breakdown.shopping").value(8_000))
                .andExpect(jsonPath("$.breakdown.transfer").value(1_500))
                .andExpect(jsonPath("$.breakdown.other").value(4_500))
                .andExpect(jsonPath("$.status").value("OK"));
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/budget")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/budget/preview?amount=100")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/budget/expenses")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/budget/expenses/1")).andExpect(status().isUnauthorized());
        verifyNoInteractions(budgetService);
    }

    @Test
    void 送金後の試算を返す() throws Exception {
        when(budgetService.previewTransfer(1L, 3_000)).thenReturn(response(15_000L));

        mockMvc.perform(get("/api/budget/preview?amount=3000").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CAUTION"));
    }

    @Test
    void 上限を変更できる() throws Exception {
        when(budgetService.updateMonthlyLimit(1L, 50_000)).thenReturn(response(50_000L));

        mockMvc.perform(put("/api/budget").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"monthlyLimit\":50000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.monthlyLimit").value(50_000));
    }

    @Test
    void 上限が範囲外や未入力なら400とメッセージを返す() throws Exception {
        assertBadRequest("PUT", "{}", "上限の金額を入力してください");
        assertBadRequest("PUT", "{\"monthlyLimit\":0}", "上限は1円以上で入力してください");
        assertBadRequest("PUT", "{\"monthlyLimit\":1000001}", "上限は1,000,000円までです");
        verifyNoInteractions(budgetService);
    }

    @Test
    void 支出の一覧と記録と削除ができる() throws Exception {
        Expense expense = new Expense(7, ExpenseCategory.SHOPPING, 1_200, DAY);
        when(budgetService.getExpenses(1L)).thenReturn(List.of(expense));
        when(budgetService.addExpense(1L, ExpenseCategory.SHOPPING, 1_200, DAY)).thenReturn(expense);

        mockMvc.perform(get("/api/budget/expenses").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].category").value("SHOPPING"))
                .andExpect(jsonPath("$[0].spentOn").value("2026-12-22"));
        mockMvc.perform(post("/api/budget/expenses").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"category\":\"SHOPPING\",\"amount\":1200,\"spentOn\":\"2026-12-22\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7));
        mockMvc.perform(delete("/api/budget/expenses/7").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(budgetService).deleteExpense(1L, 7);
    }

    @Test
    void 支出の入力が正しくなければ400とメッセージを返す() throws Exception {
        assertBadRequest("POST", "{\"amount\":100,\"spentOn\":\"2026-12-22\"}", "種類を選んでください");
        assertBadRequest("POST", "{\"category\":\"OTHER\",\"amount\":0,\"spentOn\":\"2026-12-22\"}",
                "金額は1円以上で入力してください");
        assertBadRequest("POST", "{\"category\":\"OTHER\",\"amount\":100}", "使った日を入力してください");
        verifyNoInteractions(budgetService);
    }

    private void assertBadRequest(String method, String body, String message) throws Exception {
        var request = method.equals("PUT") ? put("/api/budget") : post("/api/budget/expenses");
        mockMvc.perform(request.sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(message));
    }

    private static BudgetResponse response(Long limit) {
        return BudgetResponse.of(YearMonth.of(2026, 12), limit, new SpendingBreakdown(8_000, 1_500, 4_500));
    }
}
