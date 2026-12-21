package com.mobileapp.backend.transfer;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

/** transfers テーブルへのアクセス。 */
public interface TransferRepository extends JpaRepository<Transfer, Long> {

    /** 二重送金チェック用：同じリクエストIDの送金がすでにあるか。 */
    Optional<Transfer> findByRequestId(UUID requestId);
}
