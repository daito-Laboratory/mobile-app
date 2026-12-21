package com.mobileapp.backend.transfer;

import com.mobileapp.backend.transfer.UserLookup.Recipient;

/** 送金相手の表示用情報。例: {"userCode":"bob","displayName":"Bob"}（内部の users.id は返さない） */
public record RecipientResponse(String userCode, String displayName) {

    static RecipientResponse from(Recipient recipient) {
        return new RecipientResponse(recipient.userCode(), recipient.displayName());
    }
}
