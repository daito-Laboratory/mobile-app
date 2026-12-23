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

    /** 本人の情報。電話番号も返す（本人にだけ）。 */
    @GetMapping
    public MeResponse me() {
        return MeResponse.from(authService.me(currentUser.id()));
    }

    @PutMapping
    public MeResponse update(@Valid @RequestBody UpdateProfileRequest request) {
        return MeResponse.from(authService.updateDisplayName(currentUser.id(), request.displayName()));
    }

    /** 電話番号の登録・変更。形が違えば 400、ほかの人が使っていれば 409。 */
    @PutMapping("/phone")
    public MeResponse updatePhone(@Valid @RequestBody UpdatePhoneRequest request) {
        return MeResponse.from(authService.updatePhoneNumber(currentUser.id(), request.phoneNumber()));
    }
}
