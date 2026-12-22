package com.mobileapp.backend.user;

/** API の返事に使うユーザー情報。例: {"userCode":"k9bwjr4y","displayName":"たろう"}（内部の users.id は返さない） */
public record UserResponse(String userCode, String displayName) {

    static UserResponse from(UserProfile profile) {
        return new UserResponse(profile.userCode(), profile.displayName());
    }
}
