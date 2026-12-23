package com.mobileapp.backend.budget;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.transfer.TransferService;

/**
 * 使いすぎの業務ロジック。
 *
 * 使用金額 = 今月送った送金の合計（transfers から毎回集計する）。
 * 毎月1日（日本時間）に0から数え直す。残高は変えず、上限を超えても送金は止めない。
 */
@Service
public class BudgetService {

    /** 設定できる上限の最大（円） */
    public static final long MAX_AMOUNT = 1_000_000;

    /** 「今月」を決めるタイムゾーン。サーバーの設定に左右されないよう固定する */
    private static final ZoneId ZONE = ZoneId.of("Asia/Tokyo");

    private final BudgetRepository repository;
    private final Clock clock;

    @Autowired
    public BudgetService(BudgetRepository repository) {
        this(repository, Clock.system(ZONE));
    }

    /** テスト用（日時を固定する）。 */
    BudgetService(BudgetRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock.withZone(ZONE);
    }

    /** 今月の使用金額と上限。 */
    @Transactional(readOnly = true)
    public BudgetResponse getCurrent(long userId) {
        return summarize(userId, 0);
    }

    /** amount 円を送金したあとの、今月の使用金額と上限（送金はしない。送金確認画面の警告用）。 */
    @Transactional(readOnly = true)
    public BudgetResponse previewTransfer(long userId, long amount) {
        if (amount < 1 || amount > TransferService.MAX_TRANSFER_AMOUNT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "金額は1円以上100,000円以下で指定してください");
        }
        return summarize(userId, amount);
    }

    /**
     * 何人かの今月の状態をまとめて返す（グループ画面で、メンバーのアイコンの色を変えるため）。
     *
     * 金額や上限は返さない。だれの状態を見てよいか（同じグループか、本人が見せてよいとしているか）は
     * 確かめないので、呼ぶ側で確かめてから、見てよい人の ID だけを渡す。
     */
    @Transactional(readOnly = true)
    public Map<Long, BudgetStatus> getStatuses(Collection<Long> userIds) {
        return userIds.stream().distinct()
                .collect(Collectors.toMap(userId -> userId, userId -> summarize(userId, 0).status()));
    }

    /** 月の上限を設定・変更して、変更後の状態を返す。 */
    @Transactional
    public BudgetResponse updateMonthlyLimit(long userId, long monthlyLimit) {
        repository.saveMonthlyLimit(userId, monthlyLimit);
        return summarize(userId, 0);
    }

    private BudgetResponse summarize(long userId, long additionalTransfer) {
        YearMonth month = YearMonth.now(clock);
        long sent = repository.sumSentTransfers(userId, startOf(month), startOf(month.plusMonths(1)));
        return BudgetResponse.of(month, repository.findMonthlyLimit(userId).orElse(null), sent + additionalTransfer);
    }

    /** その月の1日0時（日本時間）。 */
    private static OffsetDateTime startOf(YearMonth month) {
        return month.atDay(1).atStartOfDay(ZONE).toOffsetDateTime();
    }
}
