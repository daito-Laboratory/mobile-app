package com.mobileapp.backend.payment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.payment.PaymentLinkRepository.PaymentLink;
import com.mobileapp.backend.transfer.Transfer;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

class PaymentLinkServiceTest {

    private static final long ALICE = 1;
    private static final long BOB = 2;
    private static final long CAROL = 3;

    private final UserProfile alice = new UserProfile(ALICE, "alice", "Alice");
    private final PaymentLinkRepository repo = mock(PaymentLinkRepository.class);
    private final UserService users = mock(UserService.class);
    private final TransferService transfers = mock(TransferService.class);
    private final PaymentLinkService service = new PaymentLinkService(repo, users, transfers);

    @BeforeEach
    void setUp() {
        when(users.getUser(ALICE)).thenReturn(alice);
    }

    private void linkPaidBy(Long payer) {
        when(repo.findByToken("abc")).thenReturn(Optional.of(new PaymentLink(5, "abc", ALICE, 1500, payer)));
    }

    private void assertStatus(HttpStatus status, long payer) {
        var e = assertThrows(ResponseStatusException.class, () -> service.pay(payer, "abc"));
        assertEquals(status, e.getStatusCode());
        verifyNoInteractions(transfers);
        verify(repo, never()).markPaid(anyLong(), anyLong());
    }

    @Test
    void 推測できない22文字のトークンでリンクを作る() {
        UUID requestId = UUID.randomUUID();
        when(repo.findByRequestId(ALICE, requestId))
                .thenReturn(Optional.of(new PaymentLink(5, "abc", ALICE, 1500, null)));

        var link = service.create(ALICE, new PaymentLinkRequest(BigDecimal.valueOf(1500), requestId));

        var token = ArgumentCaptor.forClass(String.class);
        verify(repo).create(token.capture(), eq(ALICE), eq(1500L), eq(requestId));
        assertTrue(token.getValue().matches("[A-Za-z0-9_-]{22}"));
        // 再送のときは1回目のリンクになるよう、保存されている方のトークンを返す
        assertEquals("abc", link.token());
        assertTrue(link.mine());
        assertFalse(link.paid());
    }

    @Test
    void 受け取った人には請求者と金額を返す() {
        linkPaidBy(null);
        assertEquals(new PaymentLinkResponse("abc", "alice", "Alice", 1500, false, false), service.get(BOB, "abc"));
    }

    @Test
    void 保存された請求者と金額で送金して取引を紐づける() {
        linkPaidBy(null);
        var transfer = mock(Transfer.class);
        when(transfer.getId()).thenReturn(7L);
        when(transfers.transfer(eq(BOB), eq("alice"), eq(1500L), any()))
                .thenReturn(new TransferService.TransferResult(transfer, alice, 500));

        service.pay(BOB, "abc");

        var order = inOrder(repo);
        order.verify(repo).lock("abc");
        order.verify(repo).findByToken("abc");
        order.verify(repo).markPaid(5, 7);
    }

    @Test
    void 自分の請求は支払えない() {
        linkPaidBy(null);
        assertStatus(HttpStatus.BAD_REQUEST, ALICE);
    }

    @Test
    void ほかの人が支払い済みなら支払えない() {
        linkPaidBy(CAROL);
        assertStatus(HttpStatus.CONFLICT, BOB);
    }

    @Test
    void 支払った本人の再送では二重に送金しない() {
        linkPaidBy(BOB);
        service.pay(BOB, "abc");
        verifyNoInteractions(transfers);
    }

    @Test
    void 存在しないリンクは404() {
        when(repo.findByToken("abc")).thenReturn(Optional.empty());
        assertStatus(HttpStatus.NOT_FOUND, BOB);
    }
}
