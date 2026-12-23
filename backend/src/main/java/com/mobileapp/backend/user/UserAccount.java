package com.mobileapp.backend.user;

/** users テーブルの1行（ログインの照合に使う。passwordHash と phoneNumber は外に出さない）。phoneNumber は未登録なら null。 */
public record UserAccount(long id, String userCode, String displayName, String passwordHash, String phoneNumber) {
}
