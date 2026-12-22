package com.mobileapp.backend.user;

/** ユーザー API のレスポンス。例: {"userCode":"alice","displayName":"Alice"}（内部の users.id は返さない） */
public record UserResponse(String userCode, String displayName) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getUserCode(), user.getDisplayName());
    }
}
