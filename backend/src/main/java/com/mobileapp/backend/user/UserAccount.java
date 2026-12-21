package com.mobileapp.backend.user;

/** users テーブルの1行（ログインの照合に使う。passwordHash は外に出さない）。 */
public record UserAccount(long id, String userCode, String displayName, String passwordHash) {
}
