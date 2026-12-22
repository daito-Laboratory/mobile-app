package com.mobileapp.backend.user;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** ログイン中のユーザー自身の情報（設定画面・ログイン状態の確認）。ログインしていなければ 401。 */
@RestController
@RequestMapping("/api/users/me")
public class UserController {

    private final AuthService authService;
    private final CurrentUser currentUser;

    public UserController(AuthService authService, CurrentUser currentUser) {
        this.authService = authService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public UserResponse me() {
        return UserResponse.from(authService.me(currentUser.id()));
    }

    @PutMapping
    public UserResponse update(@Valid @RequestBody UpdateProfileRequest request) {
        return UserResponse.from(authService.updateDisplayName(currentUser.id(), request.displayName()));
    }
}
