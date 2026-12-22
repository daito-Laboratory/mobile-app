package com.mobileapp.backend.notification;

/** 未読数 API のレスポンス。例: {"count":3} */
public record UnreadCountResponse(long count) {
}
