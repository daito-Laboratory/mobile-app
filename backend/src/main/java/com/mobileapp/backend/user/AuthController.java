package com.mobileapp.backend.user;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/** 新規登録・ログイン・ログアウト。ログイン状態は Cookie のセッションに持つ（common/CurrentUser）。 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** 新規登録。ユーザーIDは自動で発行して返す。そのままログイン済みになる。 */
    @PostMapping("/signup")
    public ResponseEntity<UserResponse> signup(@Valid @RequestBody SignupRequest request,
            HttpServletRequest httpRequest) {
        UserProfile profile = authService.signup(request.displayName(), request.phoneNumber(), request.password());
        CurrentUser.signIn(httpRequest, profile.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(profile));
    }

    /** ログイン。ユーザーIDか電話番号と、パスワードで照合する。違えば 401。 */
    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        UserProfile profile = authService.login(request.userCode(), request.password());
        CurrentUser.signIn(httpRequest, profile.id());
        return UserResponse.from(profile);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest httpRequest) {
        CurrentUser.signOut(httpRequest);
        return ResponseEntity.noContent().build();
    }
}
