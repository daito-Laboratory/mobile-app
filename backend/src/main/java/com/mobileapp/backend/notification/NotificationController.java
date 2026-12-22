package com.mobileapp.backend.notification;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

/** お知らせ API（担当: 植木）。仕様は docs/notification.md を参照。 */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final CurrentUser currentUser;

    public NotificationController(NotificationService notificationService, CurrentUser currentUser) {
        this.notificationService = notificationService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザー宛てのお知らせを新しい順に返す。 */
    @GetMapping
    public List<NotificationItem> list() {
        return notificationService.getNotifications(currentUser.id());
    }

    /** 未読の件数を返す。 */
    @GetMapping("/unread-count")
    public UnreadCountResponse unreadCount() {
        return new UnreadCountResponse(notificationService.countUnread(currentUser.id()));
    }

    /** 自分宛ての未読をすべて既読にする。 */
    @PostMapping("/read-all")
    public ResponseEntity<Void> readAll() {
        notificationService.markAllRead(currentUser.id());
        return ResponseEntity.noContent().build();
    }
}
