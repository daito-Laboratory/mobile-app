package com.mobileapp.backend.balance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（AccountRepository をモックに置き換える）
class BalanceServiceTest {

    private AccountRepository repository;
    private ChargeRepository charges;
    private BalanceService service;

    @BeforeEach
    void setUp() {
        repository = mock(AccountRepository.class);
        charges = mock(ChargeRepository.class);
        service = new BalanceService(repository, charges);
    }

    @Test
    void 残高を取得できる() {
        when(repository.findByUserId(1L)).thenReturn(Optional.of(new Account(1L, 10_000)));

        assertThat(service.getAccount(1L).getBalance()).isEqualTo(10_000);
    }

    @Test
    void 口座がなければ404() {
        when(repository.findByUserId(99L)).thenReturn(Optional.empty());

        assertStatus(() -> service.getAccount(99L), HttpStatus.NOT_FOUND);
    }

    @Test
    void チャージすると残高上限つきで加算する() {
        when(repository.addBalance(eq(1L), eq(1_000L), eq(BalanceService.MAX_BALANCE), any())).thenReturn(1);
        when(repository.findByUserId(1L)).thenReturn(Optional.of(new Account(1L, 11_000)));

        assertThat(service.charge(1L, 1_000).getBalance()).isEqualTo(11_000);
        verify(charges).insert(1L, 1_000, 11_000); // 金額とチャージ後の残高を記録する
    }

    @Test
    void 残高上限を超えるチャージは422() {
        when(repository.addBalance(eq(1L), anyLong(), anyLong(), any())).thenReturn(0);
        when(repository.findByUserId(1L)).thenReturn(Optional.of(new Account(1L, 990_000)));

        assertStatus(() -> service.charge(1L, 20_000), HttpStatus.UNPROCESSABLE_CONTENT);
        verifyNoInteractions(charges); // チャージできなかったものは記録しない
    }

    @Test
    void 口座がないユーザーへのチャージは404() {
        when(repository.addBalance(eq(99L), anyLong(), anyLong(), any())).thenReturn(0);
        when(repository.findByUserId(99L)).thenReturn(Optional.empty());

        assertStatus(() -> service.charge(99L, 1_000), HttpStatus.NOT_FOUND);
    }

    @Test
    void 金額が0以下や上限超えのチャージは400でDBを触らない() {
        assertStatus(() -> service.charge(1L, 0), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.charge(1L, -100), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.charge(1L, BalanceService.MAX_CHARGE_AMOUNT + 1), HttpStatus.BAD_REQUEST);
        verify(repository, never()).addBalance(anyLong(), anyLong(), anyLong(), any());
    }

    @Test
    void 残高不足の出金は422() {
        when(repository.subtractBalance(eq(1L), eq(20_000L), any())).thenReturn(0);
        when(repository.findByUserId(1L)).thenReturn(Optional.of(new Account(1L, 10_000)));

        assertStatus(() -> service.withdraw(1L, 20_000), HttpStatus.UNPROCESSABLE_CONTENT);
    }

    @Test
    void 入金には残高上限をかけない() {
        when(repository.addBalance(eq(2L), eq(5_000L), anyLong(), any())).thenReturn(1);

        service.deposit(2L, 5_000);

        verify(repository).addBalance(eq(2L), eq(5_000L), eq(Long.MAX_VALUE - 5_000), any());
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
