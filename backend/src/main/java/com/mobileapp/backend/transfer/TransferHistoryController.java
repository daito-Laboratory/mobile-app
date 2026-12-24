package com.mobileapp.backend.transfer;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

/** 履歴 API（担当: 小林）。仕様は docs/transfer.md の「履歴」を参照。 */
@RestController
@RequestMapping("/api/transfers")
public class TransferHistoryController {

    private final TransferHistoryService transferHistoryService;
    private final CurrentUser currentUser;

    public TransferHistoryController(TransferHistoryService transferHistoryService, CurrentUser currentUser) {
        this.transferHistoryService = transferHistoryService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザーの履歴（送った・受け取った送金と、まだ払われていない請求）を新しい順に返す。 */
    @GetMapping
    public List<TransferHistoryItem> history() {
        return transferHistoryService.getHistory(currentUser.id());
    }

    /** 取引したことがある相手（送金画面の「取引した相手」）。最近取引した順、最大50人。返事に電話番号は入れない。 */
    @GetMapping("/partners")
    public List<RecipientResponse> partners() {
        return transferHistoryService.getPartners(currentUser.id());
    }
}
