package com.mobileapp.backend.user;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * 他の機能（送金・ホームなど）から利用者を探すためのサービス。
 *
 * UserRepository を直接使わず、ここを通す。見つからないときのエラーを1か所にまとめるためと、
 * パスワードのハッシュ（UserAccount.passwordHash）を他の機能に渡さないため（UserProfile で返す）。
 * 新規登録・ログイン・プロフィール編集は AuthService。
 */
@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** users.id で探す。いなければ 404。 */
    public UserProfile getUser(long id) {
        return userRepository.findById(id)
                .map(UserService::toProfile)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーが見つかりません"));
    }

    /** 公開 ID（users.user_code）で探す。前後の空白は無視する。いなければ 404。 */
    public UserProfile getUserByCode(String userCode) {
        String code = userCode == null ? "" : userCode.strip();
        return userRepository.findByUserCode(code)
                .map(UserService::toProfile)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
    }

    private static UserProfile toProfile(UserAccount account) {
        return new UserProfile(account.id(), account.userCode(), account.displayName());
    }
}
