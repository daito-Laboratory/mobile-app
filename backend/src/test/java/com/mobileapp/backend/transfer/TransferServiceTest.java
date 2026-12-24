package com.mobileapp.backend.transfer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.balance.Account;
import com.mobileapp.backend.balance.BalanceService;
import com.mobileapp.backend.notification.NotificationService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

// DB なしで動くテスト（BalanceService・TransferRepository・UserService・NotificationService をモックに置き換える）
class TransferServiceTest {

    private static final UserProfile ALICE = new UserProfile(1L, "alice", "Alice");
    private static final UserProfile BOB = new UserProfile(2L, "bob", "Bob");

    private BalanceService balanceService;
    private TransferRepository transferRepository;
    private UserService userService;
    private NotificationService notificationService;
    private TransferService service;

    @BeforeEach
    void setUp() {
        balanceService = mock(BalanceService.class);
        transferRepository = mock(TransferRepository.class);
        userService = mock(UserService.class);
        notificationService = mock(NotificationService.class);
        service = new TransferService(balanceService, transferRepository, userService, notificationService);

        when(userService.getUserByCodeOrPhone(any())).thenThrow(
                new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
        doReturn(ALICE).when(userService).getUserByCodeOrPhone("alice");
        doReturn(BOB).when(userService).getUserByCodeOrPhone("bob");
        when(userService.getUser(2L)).thenReturn(BOB);
        when(transferRepository.findByRequestId(any())).thenReturn(Optional.empty());
        // 保存すると DB が id を振る（ここでは 10 にする）
        when(transferRepository.saveAndFlush(any())).thenAnswer(inv -> {
            Transfer t = inv.getArgument(0);
            ReflectionTestUtils.setField(t, "id", 10L);
            return t;
        });
    }

    @Test
    void 送金すると出金と入金をして記録する() {
        UUID requestId = UUID.randomUUID();
        when(balanceService.getAccount(1L)).thenReturn(new Account(1L, 7_000));

        TransferService.TransferResult result = service.transfer(1L, "bob", 3_000, requestId);

        InOrder order = inOrder(balanceService, transferRepository);
        order.verify(balanceService).withdraw(1L, 3_000);
        order.verify(balanceService).deposit(2L, 3_000);
        order.verify(transferRepository).saveAndFlush(any(Transfer.class));
        verify(notificationService).notifyTransferReceived(2L, 10L);
        assertThat(result.receiver()).isEqualTo(BOB);
        assertThat(result.transfer().getAmount()).isEqualTo(3_000);
        assertThat(result.transfer().getRequestId()).isEqualTo(requestId);
        assertThat(result.transfer().getStatus()).isEqualTo(Transfer.STATUS_COMPLETED);
        assertThat(result.balance()).isEqualTo(7_000);
    }

    @Test
    void 内容のメモは前後の空白を取って保存し_空白だけならメモなしにする() {
        when(balanceService.getAccount(1L)).thenReturn(new Account(1L, 7_000));

        assertThat(service.transfer(1L, "bob", 100, UUID.randomUUID(), " 昨日のランチ代 ").transfer().getMemo())
                .isEqualTo("昨日のランチ代");
        assertThat(service.transfer(1L, "bob", 100, UUID.randomUUID(), " \u3000 ").transfer().getMemo()).isNull();
        assertThat(service.transfer(1L, "bob", 100, UUID.randomUUID()).transfer().getMemo()).isNull();
    }

    @Test
    void IDの大きいユーザーから送るときは入金を先にする() {
        when(balanceService.getAccount(2L)).thenReturn(new Account(2L, 9_000));

        service.transfer(2L, "alice", 1_000, UUID.randomUUID());

        InOrder order = inOrder(balanceService);
        order.verify(balanceService).deposit(1L, 1_000);
        order.verify(balanceService).withdraw(2L, 1_000);
    }

    @Test
    void 存在しないユーザーIDは404() {
        assertStatus(() -> service.transfer(1L, "nobody", 1_000, UUID.randomUUID()), HttpStatus.NOT_FOUND);
        verifyNoInteractions(balanceService);
    }

    @Test
    void 自分宛ては400() {
        assertStatus(() -> service.transfer(1L, "alice", 1_000, UUID.randomUUID()), HttpStatus.BAD_REQUEST);
        verifyNoInteractions(balanceService);
    }

    @Test
    void 金額が範囲外なら400() {
        assertStatus(() -> service.transfer(1L, "bob", 0, UUID.randomUUID()), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.transfer(1L, "bob", TransferService.MAX_TRANSFER_AMOUNT + 1, UUID.randomUUID()),
                HttpStatus.BAD_REQUEST);
        verifyNoInteractions(balanceService);
    }

    @Test
    void 残高不足なら422で記録しない() {
        doThrow(new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "残高が不足しています"))
                .when(balanceService).withdraw(1L, 50_000);

        assertStatus(() -> service.transfer(1L, "bob", 50_000, UUID.randomUUID()), HttpStatus.UNPROCESSABLE_CONTENT);
        verify(balanceService, never()).deposit(anyLong(), anyLong());
        verify(transferRepository, never()).saveAndFlush(any());
        verifyNoInteractions(notificationService);
    }

    @Test
    void 同じrequestIdの2回目は送金せず1回目の結果を返す() {
        UUID requestId = UUID.randomUUID();
        Transfer first = new Transfer(1L, 2L, 3_000, requestId, null);
        when(transferRepository.findByRequestId(requestId)).thenReturn(Optional.of(first));
        when(balanceService.getAccount(1L)).thenReturn(new Account(1L, 7_000));

        TransferService.TransferResult result = service.transfer(1L, "bob", 3_000, requestId);

        assertThat(result.transfer()).isSameAs(first);
        assertThat(result.receiver()).isEqualTo(BOB);
        verify(balanceService, never()).withdraw(anyLong(), anyLong());
        verify(balanceService, never()).deposit(anyLong(), anyLong());
        verify(transferRepository, never()).saveAndFlush(any());
        verifyNoInteractions(notificationService);
    }

    @Test
    void 他人のrequestIdは409() {
        UUID requestId = UUID.randomUUID();
        when(transferRepository.findByRequestId(requestId))
                .thenReturn(Optional.of(new Transfer(3L, 2L, 3_000, requestId, null)));

        assertStatus(() -> service.transfer(1L, "bob", 3_000, requestId), HttpStatus.CONFLICT);
        verifyNoInteractions(balanceService);
    }

    @Test
    void 送金相手の確認_いれば返す_自分やいない人はエラー() {
        assertThat(service.findRecipient(1L, "bob")).isEqualTo(BOB);
        assertStatus(() -> service.findRecipient(1L, "alice"), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.findRecipient(1L, "nobody"), HttpStatus.NOT_FOUND);
        assertStatus(() -> service.findRecipient(1L, null), HttpStatus.NOT_FOUND);
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
