package com.mobileapp.backend.home;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

/** ホーム画面の業務ロジック。 */
@Service
public class HomeService {

    /** 「よく取引する相手」に出す最大人数 */
    public static final int FREQUENT_PARTNER_LIMIT = 5;

    private final UserService userService;
    private final HomeRepository homeRepository;

    public HomeService(UserService userService, HomeRepository homeRepository) {
        this.userService = userService;
        this.homeRepository = homeRepository;
    }

    /** ホーム画面に出す内容。user は自分、frequentPartners はよく取引する相手（多い順）。 */
    public record HomeData(UserProfile user, List<FrequentPartner> frequentPartners) {
    }

    @Transactional(readOnly = true)
    public HomeData getHome(long userId) {
        UserProfile user = userService.getUser(userId); // いなければ 404
        return new HomeData(user, homeRepository.findFrequentPartners(userId, FREQUENT_PARTNER_LIMIT));
    }
}
