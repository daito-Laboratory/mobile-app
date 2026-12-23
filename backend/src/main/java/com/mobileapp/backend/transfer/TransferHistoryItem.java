package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;

/**
 * 履歴の1行。履歴 API のレスポンスにもそのまま使う。
 * 例: {"id":1,"direction":"SENT","partnerName":"Bob","partnerUserCode":"bob","amount":1200,"createdAt":"2026-12-20T12:00:00+09:00","groupName":"旅行メンバー"}
 * direction は SENT（送った）か RECEIVED（受け取った）。partnerUserCode は相手のアイコンを出すのに使う。
 * groupName はグループの割り勘の請求を払った送金だけに入る。それ以外と、グループが消えたあとは null。
 */
public record TransferHistoryItem(
        long id,
        String direction,
        String partnerName,
        String partnerUserCode,
        long amount,
        OffsetDateTime createdAt,
        String groupName) {
}
