package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** お知らせの業務ロジック（担当: 植木）。仕様は docs/notification.md を参照。 */
@Service
public class NotificationService {

    /** 最新の表示件数。これ以前の未読も一覧に含める */
    public static final int LIST_LIMIT = 50;

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /**
     * 送金を受け取った人へお知らせを作る（送金機能から呼ぶ）。
     * 送金と同じトランザクションの中で呼ぶので、送金が取り消されればお知らせも残らない。
     */
    @Transactional
    public void notifyTransferReceived(long receiverId, long transferId) {
        notificationRepository.insertTransferReceived(receiverId, transferId);
    }

    /**
     * 請求された人へお知らせを作る（請求機能から呼ぶ）。
     * 請求の作成と同じトランザクションの中で呼ぶ。
     */
    @Transactional
    public void notifyPaymentRequested(long payerId, long paymentRequestId) {
        notificationRepository.insertPaymentRequested(payerId, paymentRequestId);
    }

    /**
     * グループに追加された人へお知らせを作る（グループ機能から呼ぶ）。
     * メンバーの追加と同じトランザクションの中で呼ぶ。
     */
    @Transactional
    public void notifyGroupAdded(long memberId, long groupId, long addedBy) {
        notificationRepository.insertGroupAdded(memberId, groupId, addedBy);
    }

    /** 請求を取り消したとき、その請求のお知らせを消す（請求機能から呼ぶ）。 */
    @Transactional
    public void deletePaymentRequested(long paymentRequestId) {
        notificationRepository.deletePaymentRequested(paymentRequestId);
    }

    /** 自分宛てのお知らせを新しい順に返す。 */
    @Transactional(readOnly = true)
    public List<NotificationItem> getNotifications(long userId) {
        return notificationRepository.findByUserId(userId, LIST_LIMIT);
    }

    /** 未読の件数（ホームのベルのバッジに使う）。 */
    @Transactional(readOnly = true)
    public long countUnread(long userId) {
        return notificationRepository.countUnread(userId);
    }

    /** 自分宛てのお知らせを1件既読にする（お知らせを押して先へ進むときに呼ぶ）。既読でも成功にする。 */
    @Transactional
    public void markRead(long userId, long id) {
        if (!notificationRepository.markRead(userId, id, OffsetDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "お知らせが見つかりません");
        }
    }
}
