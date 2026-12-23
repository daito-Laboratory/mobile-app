package com.mobileapp.backend.user;

/** GET・PUT /api/users/me の返事。例: {"userCode":"k9bwjr4y","displayName":"たろう","phoneNumber":"09012345678"} */
public record MeResponse(String userCode, String displayName, String phoneNumber) {

    static MeResponse from(MyProfile profile) {
        return new MeResponse(profile.userCode(), profile.displayName(), profile.phoneNumber());
    }
}
