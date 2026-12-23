package com.mobileapp.backend.payment;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import com.mobileapp.backend.transfer.Transfer;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

class PaymentServiceTest {
    private final PaymentRepository repo = mock(PaymentRepository.class);
    private final UserService users = mock(UserService.class);
    private final TransferService transfers = mock(TransferService.class);
    private final PaymentService service = new PaymentService(repo, users, transfers);
    private final UserProfile alice = new UserProfile(1, "alice", "Alice");

    @Test
    void 自分には請求できない() {
        when(users.getUserByCodeOrPhone("alice")).thenReturn(alice);
        var request = new PaymentRequest("alice", BigDecimal.TEN, UUID.randomUUID());
        assertThrows(ResponseStatusException.class, () -> service.create(1, request));
        verifyNoInteractions(repo);
    }

    @Test
    void 本人宛でない請求や支払い済みの請求では送金しない() {
        when(repo.lock(3, 2)).thenReturn(Optional.of(new PaymentRepository.Bill(1, 500, true)));
        assertThrows(ResponseStatusException.class, () -> service.pay(4, 3));
        service.pay(2, 3);
        verifyNoInteractions(transfers);
    }

    @Test
    void 保存された請求者と金額で送金して取引を紐づける() {
        when(repo.lock(3, 2)).thenReturn(Optional.of(new PaymentRepository.Bill(1, 500, false)));
        when(users.getUser(1)).thenReturn(alice);
        var transfer = mock(Transfer.class);
        when(transfer.getId()).thenReturn(7L);
        when(transfers.transfer(eq(2L), eq("alice"), eq(500L), any()))
                .thenReturn(new TransferService.TransferResult(transfer, alice, 500));
        service.pay(2, 3);
        verify(repo).markPaid(3, 7);
    }
}
