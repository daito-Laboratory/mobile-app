package com.mobileapp.backend.user;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** ユーザー API。仕様は docs/user.md を参照。 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final CurrentUser currentUser;

    public UserController(UserService userService, CurrentUser currentUser) {
        this.userService = userService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザーのプロフィールを返す。 */
    @GetMapping("/me")
    public UserResponse me() {
        return UserResponse.from(userService.getUser(currentUser.id()));
    }

    /** ログイン中ユーザーの表示名を変えて、変更後のプロフィールを返す。 */
    @PutMapping("/me/display-name")
    public UserResponse changeDisplayName(@Valid @RequestBody DisplayNameRequest request) {
        return UserResponse.from(userService.changeDisplayName(currentUser.id(), request.displayName()));
    }
}
