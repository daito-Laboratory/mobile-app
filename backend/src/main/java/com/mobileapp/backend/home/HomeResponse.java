package com.mobileapp.backend.home;

import java.util.List;

import com.mobileapp.backend.user.UserResponse;

/**
 * ホーム API のレスポンス。
 * 例: {"user":{"userCode":"alice","displayName":"Alice"},
 *      "frequentPartners":[{"userCode":"bob","displayName":"Bob","transferCount":3}]}
 */
public record HomeResponse(UserResponse user, List<FrequentPartner> frequentPartners) {

    static HomeResponse from(HomeService.HomeData data) {
        return new HomeResponse(
                new UserResponse(data.user().userCode(), data.user().displayName()),
                data.frequentPartners());
    }
}
