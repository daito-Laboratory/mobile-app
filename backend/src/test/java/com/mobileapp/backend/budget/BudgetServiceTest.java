package com.mobileapp.backend.budget;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（BudgetRepository をモックに置き換える）
class BudgetServiceTest {

    private BudgetRepository repository;
    private BudgetService service;

    @BeforeEach
    void setUp() {
        repository = mock(BudgetRepository.class);
        service = serviceAt("2026-12-22T03:00:00Z");
    }

    @Test
    void 買い物と送金とその他を合計する() {
        givenSpent(8_000, 1_500, 4_500);
        givenLimit(30_000);

        BudgetResponse result = service.getCurrent(1L);

        assertThat(result.month()).isEqualTo("2026-12");
        assertThat(result.spent()).isEqualTo(14_000);
        assertThat(result.breakdown()).isEqualTo(new SpendingBreakdown(8_000, 1_500, 4_500));
        assertThat(result.status()).isEqualTo(BudgetStatus.OK);
    }

    @Test
    void 上限が未設定なら使っていても警告しない() {
        givenSpent(500_000, 0, 0);

        BudgetResponse result = service.getCurrent(1L);

        assertThat(result.monthlyLimit()).isNull();
        assertThat(result.status()).isEqualTo(BudgetStatus.UNSET);
    }

    @Test
    void 上限の80パーセントで注意_100パーセントで警告になる() {
        assertThat(BudgetStatus.of(7_999, 10_000L)).isEqualTo(BudgetStatus.OK);
        assertThat(BudgetStatus.of(8_000, 10_000L)).isEqualTo(BudgetStatus.CAUTION);
        assertThat(BudgetStatus.of(9_999, 10_000L)).isEqualTo(BudgetStatus.CAUTION);
        assertThat(BudgetStatus.of(10_000, 10_000L)).isEqualTo(BudgetStatus.WARNING);
        assertThat(BudgetStatus.of(10_001, 10_000L)).isEqualTo(BudgetStatus.WARNING);
        // 80% が整数にならない上限（999円の80%は799.2円）
        assertThat(BudgetStatus.of(799, 999L)).isEqualTo(BudgetStatus.OK);
        assertThat(BudgetStatus.of(800, 999L)).isEqualTo(BudgetStatus.CAUTION);
    }

    @Test
    void 月の区切りは日本時間の1日0時() {
        // UTC ではまだ12月31日だが、日本時間では1月1日0時
        service = serviceAt("2026-12-31T15:00:00Z");

        assertThat(service.getCurrent(1L).month()).isEqualTo("2027-01");

        ZoneOffset japan = ZoneOffset.ofHours(9);
        verify(repository).sumSentTransfers(1L,
                OffsetDateTime.of(2027, 1, 1, 0, 0, 0, 0, japan),
                OffsetDateTime.of(2027, 2, 1, 0, 0, 0, 0, japan));
        verify(repository).sumExpenses(1L, ExpenseCategory.SHOPPING,
                LocalDate.of(2027, 1, 1), LocalDate.of(2027, 2, 1));
    }

    @Test
    void 送金したあとの合計を試算できる() {
        givenSpent(20_000, 3_000, 0);
        givenLimit(30_000);

        assertThat(service.previewTransfer(1L, 1_000).status()).isEqualTo(BudgetStatus.CAUTION);
        BudgetResponse over = service.previewTransfer(1L, 8_000);
        assertThat(over.spent()).isEqualTo(31_000);
        assertThat(over.status()).isEqualTo(BudgetStatus.WARNING);
    }

    @Test
    void 何人かの状態をまとめて返す() {
        givenSpent(30_000, 0, 0);
        givenLimit(30_000);

        assertThat(service.getStatuses(List.of(1L, 2L, 1L)))
                .containsOnly(entry(1L, BudgetStatus.WARNING), entry(2L, BudgetStatus.UNSET));
    }

    @Test
    void 試算の金額が範囲外なら400() {
        assertStatus(() -> service.previewTransfer(1L, 0), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.previewTransfer(1L, 100_001), HttpStatus.BAD_REQUEST);
    }

    @Test
    void 上限を保存する() {
        givenLimit(50_000);

        assertThat(service.updateMonthlyLimit(1L, 50_000).monthlyLimit()).isEqualTo(50_000);
        verify(repository).saveMonthlyLimit(1L, 50_000);
    }

    @Test
    void 今月1日から今日までの支出を記録できる() {
        LocalDate first = LocalDate.of(2026, 12, 1);
        LocalDate today = LocalDate.of(2026, 12, 22);

        service.addExpense(1L, ExpenseCategory.SHOPPING, 100, first);
        service.addExpense(1L, ExpenseCategory.OTHER, 200, today);

        verify(repository).insertExpense(1L, ExpenseCategory.SHOPPING, 100, first);
        verify(repository).insertExpense(1L, ExpenseCategory.OTHER, 200, today);
    }

    @Test
    void 先月や明日の支出は400で記録しない() {
        assertStatus(() -> service.addExpense(1L, ExpenseCategory.OTHER, 100, LocalDate.of(2026, 11, 30)),
                HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.addExpense(1L, ExpenseCategory.OTHER, 100, LocalDate.of(2026, 12, 23)),
                HttpStatus.BAD_REQUEST);
        verify(repository, never()).insertExpense(anyLong(), any(), anyLong(), any());
    }

    @Test
    void 自分の記録でなければ404() {
        when(repository.deleteExpense(1L, 99L)).thenReturn(false);

        assertStatus(() -> service.deleteExpense(1L, 99L), HttpStatus.NOT_FOUND);
    }

    private BudgetService serviceAt(String instant) {
        return new BudgetService(repository, Clock.fixed(Instant.parse(instant), ZoneOffset.UTC));
    }

    private void givenLimit(long limit) {
        when(repository.findMonthlyLimit(1L)).thenReturn(Optional.of(limit));
    }

    private void givenSpent(long shopping, long transfer, long other) {
        when(repository.sumExpenses(eq(1L), eq(ExpenseCategory.SHOPPING), any(), any())).thenReturn(shopping);
        when(repository.sumSentTransfers(eq(1L), any(), any())).thenReturn(transfer);
        when(repository.sumExpenses(eq(1L), eq(ExpenseCategory.OTHER), any(), any())).thenReturn(other);
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
