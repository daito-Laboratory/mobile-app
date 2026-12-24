package com.mobileapp.backend.payment;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import com.mobileapp.backend.notification.NotificationService;
import com.mobileapp.backend.paymentlink.PaymentLinkService;
import com.mobileapp.backend.paymentlink.SentPaymentLink;
import com.mobileapp.backend.transfer.Transfer;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

class PaymentServiceTest {
    private final PaymentRepository repo = mock(PaymentRepository.class);
    private final UserService users = mock(UserService.class);
    private final TransferService transfers = mock(TransferService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final PaymentLinkService paymentLinks = mock(PaymentLinkService.class);
    private final PaymentService service = new PaymentService(repo, users, transfers, notifications, paymentLinks);
    private final UserProfile alice = new UserProfile(1, "alice", "Alice");

    @Test
    void ほかの機能から請求すると番号を返し_相手にお知らせする() {
        when(repo.create(eq(1L), eq(2L), eq(500L), any(UUID.class))).thenReturn(Optional.of(9L));
        assertEquals(9, service.request(1, 2, 500));
        verify(notifications).notifyPaymentRequested(2, 9);
    }

    @Test
    void ほかの機能からでも10万円を超える請求や自分への請求はできない() {
        assertThrows(ResponseStatusException.class, () -> service.request(1, 2, 100_001));
        assertThrows(ResponseStatusException.class, () -> service.request(1, 1, 500));
        verifyNoInteractions(repo, notifications);
    }

    @Test
    void 未払いの請求を取り消すとお知らせも消える() {
        service.cancel(List.of(8L, 9L));
        var order = inOrder(repo, notifications);
        order.verify(notifications).deletePaymentRequested(8);
        order.verify(repo).delete(8);
        order.verify(notifications).deletePaymentRequested(9);
        order.verify(repo).delete(9);
    }

    @Test
    void 支払い済みの請求があれば1件も取り消さない() {
        when(repo.lockPaid(9)).thenReturn(true);
        assertThrows(ResponseStatusException.class, () -> service.cancel(List.of(8L, 9L)));
        verify(repo, never()).delete(anyLong());
        verifyNoInteractions(notifications);
    }

    @Test
    void 送った請求とリンクを新しい順に混ぜ_日時のない古い請求はいちばん下にする() {
        var now = OffsetDateTime.parse("2026-12-24T10:00:00+09:00");
        var bob = new SentPaymentResponse.Person("bob", "Bob");
        var newRequest = SentPaymentResponse.request(5, 500, now.minusHours(1), bob, false, new SentPaymentResponse.Split(4, "京都旅行", "旅行メンバー"));
        var oldRequest = SentPaymentResponse.request(2, 300, null, bob, true, null);
        when(repo.sent(1, PaymentService.SENT_LIMIT)).thenReturn(List.of(newRequest, oldRequest));
        when(paymentLinks.sentLinks(1, PaymentService.SENT_LIMIT)).thenReturn(List.of(
                new SentPaymentLink(9, 1000, now, List.of(new SentPaymentLink.Payer("carol", "Carol"))),
                new SentPaymentLink(8, 200, now.minusDays(1), List.of())));

        var sent = service.sent(1);

        assertEquals(List.of("LINK", "REQUEST", "LINK", "REQUEST"), sent.stream().map(SentPaymentResponse::type).toList());
        assertEquals(List.of(9L, 5L, 8L, 2L), sent.stream().map(SentPaymentResponse::id).toList());
        assertEquals(List.of(new SentPaymentResponse.Person("carol", "Carol")), sent.get(0).payers());
        assertNull(sent.get(0).paid());
        assertEquals(false, sent.get(1).paid());
        assertEquals("京都旅行", sent.get(1).split().title());
    }

    @Test
    void 送った請求は合わせて最大件数までにする() {
        var bob = new SentPaymentResponse.Person("bob", "Bob");
        var now = OffsetDateTime.parse("2026-12-24T10:00:00+09:00");
        var requests = java.util.stream.LongStream.rangeClosed(1, PaymentService.SENT_LIMIT)
                .mapToObj(i -> SentPaymentResponse.request(i, 100, now.minusMinutes(i), bob, false, null)).toList();
        when(repo.sent(1, PaymentService.SENT_LIMIT)).thenReturn(requests);
        when(paymentLinks.sentLinks(1, PaymentService.SENT_LIMIT))
                .thenReturn(List.of(new SentPaymentLink(9, 1000, now, List.of())));

        var sent = service.sent(1);

        assertEquals(PaymentService.SENT_LIMIT, sent.size());
        assertEquals("LINK", sent.get(0).type());
    }

    @Test
    void 自分には請求できない() {
        when(users.getUserByCodeOrPhone("alice")).thenReturn(alice);
        var request = new PaymentRequest("alice", BigDecimal.TEN, UUID.randomUUID(), "昼食代");
        assertThrows(ResponseStatusException.class, () -> service.create(1, request));
        verifyNoInteractions(repo);
    }

    @Test
    void 請求すると相手にお知らせし_同じ請求の再送ではお知らせしない() {
        when(users.getUserByCodeOrPhone("bob")).thenReturn(new UserProfile(2, "bob", "Bob"));
        var request = new PaymentRequest("bob", BigDecimal.TEN, UUID.randomUUID(), "昼食代");
        when(repo.create(1, 2, request)).thenReturn(Optional.of(3L), Optional.empty());
        service.create(1, request);
        service.create(1, request);
        verify(notifications, times(1)).notifyPaymentRequested(2, 3);
    }

    @Test
    void 本人宛でない請求や支払い済みの請求では送金しない() {
        when(repo.lock(3, 2)).thenReturn(Optional.of(new PaymentRepository.Bill(1, 500, true)));
        assertThrows(ResponseStatusException.class, () -> service.pay(4, 3, null));
        service.pay(2, 3, "ありがとう");
        verifyNoInteractions(transfers);
    }

    @Test
    void 保存された請求者と金額で送金して取引を紐づけ_お知らせは未読のまま() {
        when(repo.lock(3, 2)).thenReturn(Optional.of(new PaymentRepository.Bill(1, 500, false)));
        when(users.getUser(1)).thenReturn(alice);
        var transfer = mock(Transfer.class);
        when(transfer.getId()).thenReturn(7L);
        when(transfers.transfer(eq(2L), eq("alice"), eq(500L), any(), eq("ありがとう")))
                .thenReturn(new TransferService.TransferResult(transfer, alice, 500));
        service.pay(2, 3, "ありがとう");
        verify(repo).markPaid(3, 7);
        verifyNoInteractions(notifications);
    }
}
