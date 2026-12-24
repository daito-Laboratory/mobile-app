package com.mobileapp.backend.transfer;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 履歴の業務ロジック（担当: 小林）。 */
@Service
public class TransferHistoryService {

    /** 送金画面の「取引した相手」に出す最大人数 */
    static final int MAX_PARTNERS = 50;

    private final TransferHistoryRepository transferHistoryRepository;

    public TransferHistoryService(TransferHistoryRepository transferHistoryRepository) {
        this.transferHistoryRepository = transferHistoryRepository;
    }

    /** この利用者が送った・受け取った送金と、まだ払われていない請求を新しい順に返す。 */
    @Transactional(readOnly = true)
    public List<TransferHistoryItem> getHistory(long userId) {
        return transferHistoryRepository.findByUserId(userId);
    }

    /** 取引したことがある相手（送金画面の「取引した相手」）を、最近取引した順に返す。 */
    @Transactional(readOnly = true)
    public List<RecipientResponse> getPartners(long userId) {
        return transferHistoryRepository.findPartners(userId, MAX_PARTNERS);
    }
}
