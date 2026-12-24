package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** transfers テーブル（1回の送金 = 1行。履歴にも使う）。金額は円の整数。 */
@Entity
@Table(name = "transfers")
public class Transfer {

    /** 送金が完了した状態。失敗した送金はトランザクションごと取り消すので行は残らない。 */
    public static final String STATUS_COMPLETED = "COMPLETED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(name = "receiver_id", nullable = false)
    private Long receiverId;

    @Column(nullable = false)
    private long amount;

    @Column(name = "request_id", nullable = false, unique = true)
    private UUID requestId;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    /** 何のお金か（任意）。書かれていなければ null */
    @Column(length = 30)
    private String memo;

    protected Transfer() {
    }

    public Transfer(Long senderId, Long receiverId, long amount, UUID requestId, String memo) {
        this.senderId = senderId;
        this.receiverId = receiverId;
        this.amount = amount;
        this.requestId = requestId;
        this.memo = memo;
        this.status = STATUS_COMPLETED;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getSenderId() {
        return senderId;
    }

    public Long getReceiverId() {
        return receiverId;
    }

    public long getAmount() {
        return amount;
    }

    public UUID getRequestId() {
        return requestId;
    }

    public String getStatus() {
        return status;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public String getMemo() {
        return memo;
    }
}
