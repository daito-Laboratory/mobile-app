package com.mobileapp.backend.budget;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Collection;
import java.util.List;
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
 * 使用金額 = 送った送金（transfers から自動で集計）＋ 手で記録した買い物・その他。
 * 毎月1日（日本時間）に0から数え直す。残高は変えず、上限を超えても送金は止めない。
 */
@Service
public class BudgetService {

    /** 上限と、支出1件の金額の最大（円） */
    public static final long MAX_AMOUNT = 1_000_000;

    /** 「今月」「今日」を決めるタイムゾーン。サーバーの設定に左右されないよう固定する */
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

    /** 今月記録した支出（新しい順）。 */
    @Transactional(readOnly = true)
    public List<Expense> getExpenses(long userId) {
        YearMonth month = YearMonth.now(clock);
        return repository.findExpenses(userId, month.atDay(1), month.plusMonths(1).atDay(1));
    }

    /** 支出を記録する。今月の集計に入らない日付（先月以前・明日以降）は 400。 */
    @Transactional
    public Expense addExpense(long userId, ExpenseCategory category, long amount, LocalDate spentOn) {
        LocalDate today = LocalDate.now(clock);
        if (spentOn.isBefore(today.withDayOfMonth(1)) || spentOn.isAfter(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "使った日は、今月1日から今日までの日付にしてください");
        }
        return repository.insertExpense(userId, category, amount, spentOn);
    }

    /** 自分が記録した支出を消す。なければ（ほかの人の記録も）404。 */
    @Transactional
    public void deleteExpense(long userId, long expenseId) {
        if (!repository.deleteExpense(userId, expenseId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "記録が見つかりません");
        }
    }

    private BudgetResponse summarize(long userId, long additionalTransfer) {
        YearMonth month = YearMonth.now(clock);
        LocalDate from = month.atDay(1);
        LocalDate to = month.plusMonths(1).atDay(1);
        long sent = repository.sumSentTransfers(userId,
                from.atStartOfDay(ZONE).toOffsetDateTime(), to.atStartOfDay(ZONE).toOffsetDateTime());
        SpendingBreakdown breakdown = new SpendingBreakdown(
                repository.sumExpenses(userId, ExpenseCategory.SHOPPING, from, to),
                sent + additionalTransfer,
                repository.sumExpenses(userId, ExpenseCategory.OTHER, from, to));
        return BudgetResponse.of(month, repository.findMonthlyLimit(userId).orElse(null), breakdown);
    }
}
