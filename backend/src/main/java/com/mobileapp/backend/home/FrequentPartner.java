package com.mobileapp.backend.home;

/**
 * よく取引する相手（1人分）。ホーム API のレスポンスにもそのまま使う。
 * 例: {"userCode":"bob","displayName":"Bob","transferCount":3}（内部の users.id は返さない）
 * transferCount は自分との送金の回数（送った + 受け取った）。
 */
public record FrequentPartner(String userCode, String displayName, long transferCount) {
}
