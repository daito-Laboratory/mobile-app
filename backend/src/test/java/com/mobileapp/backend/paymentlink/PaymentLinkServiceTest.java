package com.mobileapp.backend.paymentlink;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.transfer.Transfer;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

class PaymentLinkServiceTest {

    private final PaymentLinkRepository links = mock(PaymentLinkRepository.class);
    private final UserService users = mock(UserService.class);
    private final TransferService transfers = mock(TransferService.class);
    private final PaymentLinkService service = new PaymentLinkService(links, users, transfers);

    private final UserProfile alice = new UserProfile(1, "alice", "Alice");
    /** alice（id=1）が作った 500円のリンク（番号 9） */
    private final PaymentLinkRepository.Link link = new PaymentLinkRepository.Link(9, 1, 500, "食事代");

    @Test
    void 作ったリンクを払った人付きで返す() {
        var at = OffsetDateTime.parse("2026-12-24T10:00:00+09:00");
        when(links.findSent(1, 50)).thenReturn(List.of(
                new PaymentLinkRepository.SentLinkRow(9, 1000, at),
                new PaymentLinkRepository.SentLinkRow(8, 200, at.minusDays(1))));
        when(links.findSentPayers(1, 50)).thenReturn(List.of(
                new PaymentLinkRepository.PayerRow(9, "bob", "Bob"),
                new PaymentLinkRepository.PayerRow(9, "carol", "Carol")));

        var sent = service.sentLinks(1, 50);

        assertEquals(List.of(new SentPaymentLink.Payer("bob", "Bob"), new SentPaymentLink.Payer("carol", "Carol")),
                sent.get(0).payers());
        assertEquals(List.of(), sent.get(1).payers());
        assertEquals(1000, sent.get(0).amount());
    }

    @Test
    void リンクを作ると番号を返す() {
        when(links.create(1, 500, "食事代")).thenReturn(9L);

        assertEquals(9, service.create(1, 500, "食事代").id());
    }

    @Test
    void リンクの内容と自分が払ったかを返す() {
        when(links.find(9)).thenReturn(Optional.of(link));
        when(users.getUser(1)).thenReturn(alice);
        when(links.hasPaid(9, 2)).thenReturn(true);

        var response = service.get(2, "9");

        assertEquals(new PaymentLinkResponse("alice", "Alice", 500, false, true, "食事代"), response);
    }

    @Test
    void 作った本人が開くと自分のリンクだとわかる() {
        when(links.find(9)).thenReturn(Optional.of(link));
        when(users.getUser(1)).thenReturn(alice);

        assertTrue(service.get(1, "9").mine());
    }

    @Test
    void ないリンクや数字でない番号は404() {
        when(links.find(10)).thenReturn(Optional.empty());

        var missing = assertThrows(ResponseStatusException.class, () -> service.get(2, "10"));
        var broken = assertThrows(ResponseStatusException.class, () -> service.pay(2, "abc", null));

        assertEquals(HttpStatus.NOT_FOUND, missing.getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, broken.getStatusCode());
        verifyNoInteractions(transfers);
    }

    @Test
    void リンクの金額を作った人へ送金して記録する() {
        when(links.lock(9)).thenReturn(Optional.of(link));
        when(users.getUser(1)).thenReturn(alice);
        var transfer = mock(Transfer.class);
        when(transfer.getId()).thenReturn(7L);
        when(transfers.transfer(eq(2L), eq("alice"), eq(500L), any(), eq("ありがとう")))
                .thenReturn(new TransferService.TransferResult(transfer, alice, 1000));

        service.pay(2, "9", "ありがとう");

        verify(links).savePayment(9, 2, 7);
    }

    @Test
    void もう払った人がもう一度払っても送金しない() {
        when(links.lock(9)).thenReturn(Optional.of(link));
        when(links.hasPaid(9, 2)).thenReturn(true);

        service.pay(2, "9", "ありがとう");

        verifyNoInteractions(transfers);
        verify(links, never()).savePayment(anyLong(), anyLong(), anyLong());
    }

    @Test
    void 自分が作ったリンクは払えない() {
        when(links.lock(9)).thenReturn(Optional.of(link));

        var e = assertThrows(ResponseStatusException.class, () -> service.pay(1, "9", null));

        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        verifyNoInteractions(transfers);
    }

    @Test
    void 残高不足なら払っていないままにする() {
        when(links.lock(9)).thenReturn(Optional.of(link));
        when(users.getUser(1)).thenReturn(alice);
        when(transfers.transfer(eq(2L), eq("alice"), eq(500L), any(), eq("ありがとう")))
                .thenThrow(new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "残高が不足しています"));

        assertThrows(ResponseStatusException.class, () -> service.pay(2, "9", "ありがとう"));

        verify(links, never()).savePayment(anyLong(), anyLong(), anyLong());
    }
}
