package com.mobileapp.backend.notification;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** お知らせの業務ロジック（担当: 植木）。仕様は docs/notification.md を参照。 */
@Service
public class NotificationService {

    /** 一覧に出す最大件数（古いものは出さない） */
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

    /** 請求を支払ったとき、その請求のお知らせを既読にする（請求機能から呼ぶ）。 */
    @Transactional
    public void markPaymentRequestRead(long payerId, long paymentRequestId) {
        notificationRepository.markPaymentRequestRead(payerId, paymentRequestId, OffsetDateTime.now());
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

    /** 自分宛ての未読をすべて既読にする（お知らせ一覧を開いたときに呼ぶ）。 */
    @Transactional
    public void markAllRead(long userId) {
        notificationRepository.markAllRead(userId, OffsetDateTime.now());
    }
}
