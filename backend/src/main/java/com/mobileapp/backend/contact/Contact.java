package com.mobileapp.backend.contact;

/**
 * 選べる相手（1人分）。API のレスポンスにもそのまま使う。
 * 例: {"userCode":"bob","displayName":"Bob"}（内部の users.id は返さない）
 */
public record Contact(String userCode, String displayName) {
}
