package com.mobileapp.backend.user;

/**
 * ログイン中の本人の情報（設定画面用）。電話番号は本人にだけ返す（ほかの人の情報は UserProfile で、電話番号を含めない）。
 * phoneNumber は数字だけ。電話番号ができる前に登録した人は null。
 */
public record MyProfile(long id, String userCode, String displayName, String phoneNumber) {
}
