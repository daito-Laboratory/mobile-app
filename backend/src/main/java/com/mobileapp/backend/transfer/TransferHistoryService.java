package com.mobileapp.backend.transfer;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 履歴の業務ロジック（担当: 小林）。 */
@Service
public class TransferHistoryService {

    private final TransferHistoryRepository transferHistoryRepository;

    public TransferHistoryService(TransferHistoryRepository transferHistoryRepository) {
        this.transferHistoryRepository = transferHistoryRepository;
    }

    /** この利用者が送った・受け取った送金を新しい順に返す。 */
    @Transactional(readOnly = true)
    public List<TransferHistoryItem> getHistory(long userId) {
        return transferHistoryRepository.findByUserId(userId);
    }
}
