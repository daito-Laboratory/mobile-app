package com.mobileapp.backend.user;

/** 画面に出してよいユーザー情報（パスワードのハッシュは含めない）。id は内部用で、API の返事には出さない。 */
public record UserProfile(long id, String userCode, String displayName) {
}
