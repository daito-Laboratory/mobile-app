package com.mobileapp.backend.transfer;

import java.time.OffsetDateTime;

/**
 * 履歴の1行。履歴 API のレスポンスにもそのまま使う。
 * 例: {"type":"TRANSFER","id":1,"direction":"SENT","partnerName":"Bob","partnerUserCode":"bob","amount":1200,
 *      "createdAt":"2026-12-20T12:00:00+09:00","requestStatus":"PAID","eventName":"京都旅行"}
 * type は TRANSFER（送金）か REQUEST（まだ払われていない請求）。id は type ごとの番号なので、type と合わせて1つに決まる。
 * direction は SENT（自分が払う側）か RECEIVED（自分が受け取る側）。partnerUserCode は相手のアイコンを出すのに使う。
 * requestStatus は請求の支払い状況で PAID か UNPAID（請求と関係のない送金は null）。
 * eventName はグループの割り勘のイベント名（割り勘の請求でなければ null）。
 * createdAt は送金した日時。まだ払われていない請求では、請求した日時（お知らせができる前の古い請求は分からないので null）。
 */
public record TransferHistoryItem(
        String type,
        long id,
        String direction,
        String partnerName,
        String partnerUserCode,
        long amount,
        OffsetDateTime createdAt,
        String requestStatus,
        String eventName) {
}
