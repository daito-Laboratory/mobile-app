package com.mobileapp.backend.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** users テーブルへのアクセス。 */
public interface UserRepository extends JpaRepository<User, Long> {

    /** 公開 ID（users.user_code）で探す。 */
    Optional<User> findByUserCode(String userCode);
}
