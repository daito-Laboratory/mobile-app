package com.mobileapp.backend.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

// DB なしで動くテスト（NotificationRepository をモックに置き換える）
class NotificationServiceTest {

    private NotificationRepository notificationRepository;
    private NotificationService service;

    @BeforeEach
    void setUp() {
        notificationRepository = mock(NotificationRepository.class);
        service = new NotificationService(notificationRepository);
    }

    @Test
    void 受け取った人宛てにお知らせを作る() {
        service.notifyTransferReceived(2L, 10L);

        verify(notificationRepository).insertTransferReceived(2L, 10L);
    }

    @Test
    void 一覧は件数の上限を付けて取る() {
        NotificationItem item = new NotificationItem(1L, "TRANSFER_RECEIVED",
                new NotificationItem.Sender("bob", "Bob"), 500L, false, OffsetDateTime.now());
        when(notificationRepository.findByUserId(1L, NotificationService.LIST_LIMIT)).thenReturn(List.of(item));

        assertThat(service.getNotifications(1L)).containsExactly(item);
    }

    @Test
    void 未読の件数を返す() {
        when(notificationRepository.countUnread(1L)).thenReturn(3L);

        assertThat(service.countUnread(1L)).isEqualTo(3L);
    }

    @Test
    void 自分宛ての未読をすべて既読にする() {
        service.markAllRead(1L);

        verify(notificationRepository).markAllRead(eq(1L), any(OffsetDateTime.class));
    }
}
