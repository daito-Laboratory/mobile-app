package com.mobileapp.backend.user;

import org.springframework.test.util.ReflectionTestUtils;

/** テスト用のユーザーを作る（id は本来 DB が振るので、テストでは直接入れる）。 */
public final class TestUsers {

    private TestUsers() {
    }

    public static User user(long id, String userCode, String displayName) {
        User user = new User(userCode, displayName, "dummy-hash");
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
