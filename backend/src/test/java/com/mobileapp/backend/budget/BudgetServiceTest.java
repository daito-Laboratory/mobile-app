package com.mobileapp.backend.budget;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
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
    void 今月送った金額と上限を返す() {
        givenSent(14_000);
        givenLimit(30_000);

        BudgetResponse result = service.getCurrent(1L);

        assertThat(result.month()).isEqualTo("2026-12");
        assertThat(result.spent()).isEqualTo(14_000);
        assertThat(result.status()).isEqualTo(BudgetStatus.OK);
    }

    @Test
    void 上限が未設定なら使っていても警告しない() {
        givenSent(500_000);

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
    }

    @Test
    void 送金したあとの合計を試算できる() {
        givenSent(23_000);
        givenLimit(30_000);

        assertThat(service.previewTransfer(1L, 1_000).status()).isEqualTo(BudgetStatus.CAUTION);
        BudgetResponse over = service.previewTransfer(1L, 8_000);
        assertThat(over.spent()).isEqualTo(31_000);
        assertThat(over.status()).isEqualTo(BudgetStatus.WARNING);
    }

    @Test
    void 何人かの状態をまとめて返す() {
        givenSent(30_000);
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

    private BudgetService serviceAt(String instant) {
        return new BudgetService(repository, Clock.fixed(Instant.parse(instant), ZoneOffset.UTC));
    }

    private void givenLimit(long limit) {
        when(repository.findMonthlyLimit(1L)).thenReturn(Optional.of(limit));
    }

    private void givenSent(long sent) {
        when(repository.sumSentTransfers(eq(1L), any(), any())).thenReturn(sent);
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
