package com.mobileapp.backend.balance;

import java.time.OffsetDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * accounts テーブルへのアクセス。
 *
 * 残高の増減は「読んでから書く」のではなく UPDATE 文1回で行う。
 * 同時にリクエストが来ても、残高が食い違ったりマイナスになったりしない。
 * 戻り値は更新した行数（0 = 条件を満たさず更新しなかった）。
 */
public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByUserId(Long userId);

    /** 残高を増やす。増やした結果が maxBalance を超える場合は更新しない。 */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Account a
               SET a.balance = a.balance + :amount, a.updatedAt = :now
             WHERE a.userId = :userId
               AND a.balance + :amount <= :maxBalance
            """)
    int addBalance(@Param("userId") Long userId, @Param("amount") long amount,
            @Param("maxBalance") long maxBalance, @Param("now") OffsetDateTime now);

    /** 残高を減らす。残高が足りない場合は更新しない。 */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Account a
               SET a.balance = a.balance - :amount, a.updatedAt = :now
             WHERE a.userId = :userId
               AND a.balance >= :amount
            """)
    int subtractBalance(@Param("userId") Long userId, @Param("amount") long amount,
            @Param("now") OffsetDateTime now);
}
