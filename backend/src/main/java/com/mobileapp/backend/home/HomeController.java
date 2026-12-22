package com.mobileapp.backend.home;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

/** ホーム API。仕様は docs/home.md を参照。 */
@RestController
@RequestMapping("/api/home")
public class HomeController {

    private final HomeService homeService;
    private final CurrentUser currentUser;

    public HomeController(HomeService homeService, CurrentUser currentUser) {
        this.homeService = homeService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザーのホーム画面の内容を返す。 */
    @GetMapping
    public HomeResponse get() {
        return HomeResponse.from(homeService.getHome(currentUser.id()));
    }
}
