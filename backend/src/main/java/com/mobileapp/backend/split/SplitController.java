package com.mobileapp.backend.split;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.mobileapp.backend.common.CurrentUser;

/** 割り勘（仕様：docs/split.md） */
@RestController
@RequestMapping("/api")
public class SplitController {
    private final CurrentUser currentUser;
    private final SplitService splits;

    public SplitController(CurrentUser currentUser, SplitService splits) {
        this.currentUser = currentUser;
        this.splits = splits;
    }

    public record CreateRequest(
            @NotBlank(message = "割り勘の名前を入力してください")
            @Size(max = 20, message = "割り勘の名前は20文字以内で入力してください") String title) {}

    public record ExpenseRequest(
            @NotBlank(message = "用途を入力してください")
            @Size(max = 20, message = "用途は20文字以内で入力してください") String purpose,
            @NotNull(message = "金額を入力してください")
            @Min(value = 1, message = "金額は1円以上で入力してください")
            @Max(value = 1_000_000, message = "金額は1,000,000円以内で入力してください") Long amount,
            @NotBlank(message = "立て替えた人を選んでください") String payerUserCode,
            @NotEmpty(message = "割る人を1人以上選んでください")
            List<@NotBlank(message = "割る人を選んでください") String> participantUserCodes) {}

    @GetMapping("/groups/{groupId}/splits")
    public List<SplitResponse.Summary> list(@PathVariable long groupId) {
        return splits.list(currentUser.id(), groupId);
    }

    @PostMapping("/groups/{groupId}/splits")
    @ResponseStatus(HttpStatus.CREATED)
    public SplitResponse.Created create(@PathVariable long groupId, @Valid @RequestBody CreateRequest request) {
        return splits.create(currentUser.id(), groupId, request.title());
    }

    @GetMapping("/splits/{id}")
    public SplitResponse.Detail detail(@PathVariable long id) {
        return splits.detail(currentUser.id(), id);
    }

    /** 割り勘を削除する。確定したあとなら、送った請求も取り消す */
    @DeleteMapping("/splits/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        splits.delete(currentUser.id(), id);
    }

    @PostMapping("/splits/{id}/expenses")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addExpense(@PathVariable long id, @Valid @RequestBody ExpenseRequest request) {
        splits.addExpense(currentUser.id(), id, request.purpose(), request.amount(),
                request.payerUserCode(), request.participantUserCodes());
    }

    @PutMapping("/splits/{id}/expenses/{expenseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateExpense(@PathVariable long id, @PathVariable long expenseId,
            @Valid @RequestBody ExpenseRequest request) {
        splits.updateExpense(currentUser.id(), id, expenseId, request.purpose(), request.amount(),
                request.payerUserCode(), request.participantUserCodes());
    }

    /** 画面に出ていた内容（金額と割る人）も受け取り、変わっていたら始めない */
    public record GameRequest(
            @NotNull(message = "競馬かルーレットを選んでください") SplitGameKind kind,
            @NotNull(message = "支払いの金額を指定してください") Long amount,
            @NotEmpty(message = "参加する人を指定してください")
            List<@NotBlank(message = "参加する人を指定してください") String> participantUserCodes) {}

    /** 勝負する：割る人の中から、全額おごる1人を決める。もう決まっていれば、その結果を返す */
    @PostMapping("/splits/{id}/expenses/{expenseId}/game")
    public SplitResponse.Game playGame(@PathVariable long id, @PathVariable long expenseId,
            @Valid @RequestBody GameRequest request) {
        return splits.playGame(currentUser.id(), id, expenseId, request.kind(), request.amount(),
                request.participantUserCodes());
    }

    /** 確定して、精算どおりに請求を送る */
    @PostMapping("/splits/{id}/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@PathVariable long id) {
        splits.confirm(currentUser.id(), id);
    }

    @DeleteMapping("/splits/{id}/expenses/{expenseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExpense(@PathVariable long id, @PathVariable long expenseId) {
        splits.deleteExpense(currentUser.id(), id, expenseId);
    }
}
