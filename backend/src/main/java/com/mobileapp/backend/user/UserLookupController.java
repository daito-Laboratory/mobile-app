package com.mobileapp.backend.user;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

/**
 * 送金・請求の相手を、ユーザーIDか電話番号で探す（完全一致だけ。途中までの入力では探さない）。
 * 返事は userCode と displayName だけで、電話番号は返さない。ログインしていなければ 401、いなければ 404。
 */
@RestController
@RequestMapping("/api/users")
public class UserLookupController {

    private final UserService userService;
    private final CurrentUser currentUser;

    public UserLookupController(UserService userService, CurrentUser currentUser) {
        this.userService = userService;
        this.currentUser = currentUser;
    }

    @GetMapping("/lookup")
    public UserResponse lookup(@RequestParam String query) {
        currentUser.id(); // ログインしている人だけが探せる
        return UserResponse.from(userService.getUserByCodeOrPhone(query));
    }
}
